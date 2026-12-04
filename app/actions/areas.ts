"use server"

import { z } from "zod"
import { revalidatePath } from "next/cache"
import { pool } from "@/lib/db"
import { requireRole, requireUser } from "@/lib/auth"
import { registrar } from "@/lib/auditoria"
import { ejecutar, UserError, type Result } from "@/lib/acciones"

export interface AreaResumen {
  id: number
  nombre: string
  descripcion: string | null
  total: number
  tecnologico: number
  fisico: number
  activos: number
  responsables: number
}

export async function listarAreas(): Promise<AreaResumen[]> {
  await requireUser()
  const { rows } = await pool.query<AreaResumen>(`
    SELECT a.id, a.nombre, a.descripcion,
      count(i.id)::int AS total,
      count(i.id) FILTER (WHERE i.tipo = 'tecnologico')::int AS tecnologico,
      count(i.id) FILTER (WHERE i.tipo = 'fisico')::int AS fisico,
      count(i.id) FILTER (WHERE i.estado_equipo = 'activo')::int AS activos,
      count(DISTINCT i.responsable)::int AS responsables
    FROM areas a LEFT JOIN inventario i ON i.area = a.nombre
    GROUP BY a.id ORDER BY count(i.id) DESC, a.nombre`)
  return rows
}

const nombreSchema = z.string().trim().min(1, "El nombre es obligatorio").max(120, "Máximo 120 caracteres")

function revalidar() {
  revalidatePath("/dashboard", "layout")
}

export async function crearArea(nombre: string, descripcion?: string): Promise<Result> {
  return ejecutar(async () => {
    const user = await requireRole("admin")
    const n = nombreSchema.parse(nombre)
    const res = await pool.query("INSERT INTO areas (nombre, descripcion) VALUES ($1, $2) ON CONFLICT DO NOTHING", [
      n,
      descripcion?.trim() || null,
    ])
    if (!res.rowCount) throw new UserError("Ya existe un área con ese nombre")
    await registrar(user, "crear", "area", n, `Creó el área ${n}`)
    revalidar()
    return undefined
  })
}

export async function editarArea(id: number, nombre: string, descripcion?: string): Promise<Result> {
  return ejecutar(async () => {
    const user = await requireRole("admin")
    const n = nombreSchema.parse(nombre)
    const antes = await pool.query<{ nombre: string }>("SELECT nombre FROM areas WHERE id = $1", [id])
    if (!antes.rows[0]) throw new UserError("El área ya no existe")
    // ON UPDATE CASCADE actualiza el área en todos sus activos.
    await pool.query("UPDATE areas SET nombre = $1, descripcion = $2 WHERE id = $3", [n, descripcion?.trim() || null, id])
    await registrar(user, "editar", "area", n, `Renombró el área ${antes.rows[0].nombre} → ${n}`)
    revalidar()
    return undefined
  })
}

export async function eliminarArea(id: number): Promise<Result> {
  return ejecutar(async () => {
    const user = await requireRole("admin")
    const { rows } = await pool.query<{ nombre: string; total: number }>(
      "SELECT a.nombre, (SELECT count(*)::int FROM inventario WHERE area = a.nombre) AS total FROM areas a WHERE a.id = $1",
      [id],
    )
    if (!rows[0]) return undefined
    if (rows[0].total > 0) {
      throw new UserError(`El área tiene ${rows[0].total} activos. Fusiónala con otra en lugar de eliminarla.`)
    }
    await pool.query("DELETE FROM areas WHERE id = $1", [id])
    await registrar(user, "eliminar", "area", rows[0].nombre, `Eliminó el área ${rows[0].nombre}`)
    revalidar()
    return undefined
  })
}

/** Mueve todos los activos de `origenId` al área `destinoId` y elimina el área de origen. */
export async function fusionarAreas(origenId: number, destinoId: number): Promise<Result<{ movidos: number }>> {
  return ejecutar(async () => {
    const user = await requireRole("admin")
    if (origenId === destinoId) throw new UserError("Elige dos áreas distintas")
    const client = await pool.connect()
    try {
      await client.query("BEGIN")
      const { rows } = await client.query<{ id: number; nombre: string }>(
        "SELECT id, nombre FROM areas WHERE id = ANY($1::int[]) FOR UPDATE",
        [[origenId, destinoId]],
      )
      const origen = rows.find((r) => r.id === origenId)
      const destino = rows.find((r) => r.id === destinoId)
      if (!origen || !destino) throw new UserError("Una de las áreas ya no existe")
      const res = await client.query("UPDATE inventario SET area = $1, updated_at = now() WHERE area = $2", [
        destino.nombre,
        origen.nombre,
      ])
      await client.query("DELETE FROM areas WHERE id = $1", [origen.id])
      await registrar(
        user,
        "editar",
        "area",
        destino.nombre,
        `Fusionó ${origen.nombre} en ${destino.nombre} (${res.rowCount} activos)`,
        null,
        client,
      )
      await client.query("COMMIT")
      revalidar()
      return { movidos: res.rowCount ?? 0 }
    } catch (err) {
      await client.query("ROLLBACK")
      throw err
    } finally {
      client.release()
    }
  })
}
