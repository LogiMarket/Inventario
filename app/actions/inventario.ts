"use server"

import { z } from "zod"
import { revalidatePath } from "next/cache"
import { pool } from "@/lib/db"
import { requireRole, requireUser } from "@/lib/auth"
import { diferencias, registrar } from "@/lib/auditoria"
import { ejecutar, UserError, type Result } from "@/lib/acciones"
import { ESTADOS, folio, type Activo, type Tipo } from "@/lib/catalogos"

const texto = (max = 255) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .nullish()
    .transform((v) => (v ? v : null))
const fecha = z
  .string()
  .nullish()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), "Fecha inválida")

const activoSchema = z.object({
  tipo: z.enum(["tecnologico", "fisico"]),
  categoria: texto(80),
  responsable: z.string().trim().min(1, "El responsable es obligatorio").max(160),
  area: z.string().trim().min(1, "El área es obligatoria").max(120),
  objeto: z.string().trim().min(1, "El nombre del activo es obligatorio").max(200),
  marca: texto(120),
  modelo: texto(160),
  codigo_barras: texto(160),
  ubicacion: texto(160),
  estado_equipo: z
    .string()
    .nullish()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || ESTADOS.some((e) => e.value === v), "Estado inválido"),
  garantia: texto(120),
  fecha_garantia: fecha,
  fecha_adquisicion: fecha,
  costo: z
    .union([z.string(), z.number()])
    .nullish()
    .transform((v) => (v === "" || v == null ? null : Number(v)))
    .refine((v) => v === null || (Number.isFinite(v) && v >= 0), "Costo inválido"),
  observaciones: texto(4000),
  especificaciones: z
    .record(z.string(), z.string().max(200))
    .default({})
    .transform((o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v.trim() !== "").map(([k, v]) => [k, v.trim()]))),
})

export type ActivoInput = z.input<typeof activoSchema>

const CAMPOS = [
  "tipo",
  "categoria",
  "responsable",
  "area",
  "objeto",
  "marca",
  "modelo",
  "codigo_barras",
  "ubicacion",
  "estado_equipo",
  "garantia",
  "fecha_garantia",
  "fecha_adquisicion",
  "costo",
  "observaciones",
  "especificaciones",
] as const

function revalidar() {
  revalidatePath("/dashboard", "layout")
}

async function asegurarArea(area: string) {
  // Las áreas nuevas escritas en el formulario se dan de alta automáticamente.
  await pool.query("INSERT INTO areas (nombre) VALUES ($1) ON CONFLICT DO NOTHING", [area])
}

export async function listarActivos(tipo?: Tipo): Promise<Activo[]> {
  await requireUser()
  const { rows } = await pool.query<Activo>(
    `SELECT * FROM inventario ${tipo ? "WHERE tipo = $1" : ""} ORDER BY created_at DESC, id DESC`,
    tipo ? [tipo] : [],
  )
  return rows
}

export async function obtenerActivo(id: number): Promise<Activo | null> {
  await requireUser()
  const { rows } = await pool.query<Activo>("SELECT * FROM inventario WHERE id = $1", [id])
  return rows[0] ?? null
}

export async function crearActivo(input: ActivoInput): Promise<Result<{ id: number }>> {
  return ejecutar(async () => {
    const user = await requireRole("admin", "editor")
    const data = activoSchema.parse(input)
    await asegurarArea(data.area)
    const values = CAMPOS.map((c) => (c === "especificaciones" ? JSON.stringify(data[c]) : data[c]))
    const { rows } = await pool.query<{ id: number }>(
      `INSERT INTO inventario (${CAMPOS.join(", ")}) VALUES (${CAMPOS.map((_, i) => `$${i + 1}`).join(", ")}) RETURNING id`,
      values,
    )
    const id = rows[0].id
    await registrar(user, "crear", "activo", id, `Alta de ${folio(id, data.tipo)} · ${data.objeto}`, data)
    revalidar()
    return { id }
  }, "Error al guardar el activo")
}

export async function actualizarActivo(id: number, input: ActivoInput): Promise<Result> {
  return ejecutar(async () => {
    const user = await requireRole("admin", "editor")
    const data = activoSchema.parse(input)
    const antes = await pool.query("SELECT * FROM inventario WHERE id = $1", [id])
    if (!antes.rows[0]) throw new UserError("El activo ya no existe")
    await asegurarArea(data.area)
    const sets = CAMPOS.map((c, i) => `${c} = $${i + 1}`).join(", ")
    const values = CAMPOS.map((c) => (c === "especificaciones" ? JSON.stringify(data[c]) : data[c]))
    await pool.query(`UPDATE inventario SET ${sets}, updated_at = now() WHERE id = $${CAMPOS.length + 1}`, [...values, id])
    const cambios = diferencias(antes.rows[0], { ...data, costo: data.costo == null ? null : data.costo.toFixed(2) })
    if (Object.keys(cambios).length) {
      await registrar(user, "editar", "activo", id, `Editó ${folio(id, data.tipo)} · ${data.objeto}`, cambios)
    }
    revalidar()
    return undefined
  }, "Error al guardar el activo")
}

export async function eliminarActivo(id: number): Promise<Result> {
  return ejecutar(async () => {
    const user = await requireRole("admin", "editor")
    const { rows } = await pool.query("DELETE FROM inventario WHERE id = $1 RETURNING *", [id])
    if (rows[0]) {
      await registrar(user, "eliminar", "activo", id, `Eliminó ${folio(id, rows[0].tipo)} · ${rows[0].objeto}`, rows[0])
    }
    revalidar()
    return undefined
  }, "Error al eliminar el activo")
}

const masivoSchema = z
  .object({
    area: z.string().trim().min(1).max(120).optional(),
    estado_equipo: z
      .string()
      .refine((v) => ESTADOS.some((e) => e.value === v), "Estado inválido")
      .optional(),
    tipo: z.enum(["tecnologico", "fisico"]).optional(),
    responsable: z.string().trim().min(1).max(160).optional(),
  })
  .refine((o) => Object.keys(o).length > 0, "No hay cambios que aplicar")

export async function actualizarMasivo(
  ids: number[],
  cambios: z.input<typeof masivoSchema>,
): Promise<Result<{ actualizados: number }>> {
  return ejecutar(async () => {
    const user = await requireRole("admin", "editor")
    const data = masivoSchema.parse(cambios)
    const lista = z.array(z.number().int().positive()).min(1, "Selecciona al menos un activo").max(1000).parse(ids)
    if (data.area) await asegurarArea(data.area)
    const keys = Object.keys(data) as (keyof typeof data)[]
    const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(", ")
    const res = await pool.query(
      `UPDATE inventario SET ${sets}, updated_at = now() WHERE id = ANY($${keys.length + 1}::bigint[])`,
      [...keys.map((k) => data[k]), lista],
    )
    await registrar(user, "editar", "activo", null, `Edición masiva de ${res.rowCount} activos`, { ids: lista, cambios: data })
    revalidar()
    return { actualizados: res.rowCount ?? 0 }
  }, "Error al actualizar los activos")
}

export async function eliminarMasivo(ids: number[]): Promise<Result<{ eliminados: number }>> {
  return ejecutar(async () => {
    const user = await requireRole("admin")
    const lista = z.array(z.number().int().positive()).min(1).max(1000).parse(ids)
    const res = await pool.query("DELETE FROM inventario WHERE id = ANY($1::bigint[]) RETURNING id, tipo, objeto", [lista])
    await registrar(user, "eliminar", "activo", null, `Eliminación masiva de ${res.rowCount} activos`, res.rows)
    revalidar()
    return { eliminados: res.rowCount ?? 0 }
  }, "Error al eliminar los activos")
}

export interface EventoBitacora {
  id: number
  usuario_email: string | null
  accion: string
  entidad: string
  entidad_id: string | null
  descripcion: string | null
  detalle: unknown
  created_at: string
}

export async function historialActivo(id: number): Promise<EventoBitacora[]> {
  await requireUser()
  const { rows } = await pool.query<EventoBitacora>(
    `SELECT id, usuario_email, accion, entidad, entidad_id, descripcion, detalle, created_at FROM auditoria
     WHERE (entidad IN ('activo', 'documento') AND entidad_id = $1)
        OR (entidad = 'activo' AND entidad_id IS NULL AND detalle->'ids' @> to_jsonb($2::bigint))
     ORDER BY created_at DESC LIMIT 100`,
    [String(id), id],
  )
  return rows
}

export interface ActivoLigero {
  id: number
  tipo: Tipo
  objeto: string | null
  responsable: string
  area: string
  codigo_barras: string | null
  categoria: string | null
}

/** Lista compacta para la búsqueda global y el selector de etiquetas. */
export async function listarActivosLigero(): Promise<ActivoLigero[]> {
  await requireUser()
  const { rows } = await pool.query<ActivoLigero>(
    "SELECT id, tipo, objeto, responsable, area, codigo_barras, categoria FROM inventario ORDER BY id DESC",
  )
  return rows
}
