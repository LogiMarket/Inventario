"use server"

import { pool } from "@/lib/db"
import { requireUser } from "@/lib/auth"

export interface InventarioInput {
  responsable: string
  area: string
  objeto: string
  modelo: string
  codigo_barras: string
  estado_equipo: string | null
  garantia: string | null
  fecha_garantia: string | null
  observaciones: string | null
}

type Result = { ok: true } | { ok: false; error: string }

const FIELDS = [
  "responsable",
  "area",
  "objeto",
  "modelo",
  "codigo_barras",
  "estado_equipo",
  "garantia",
  "fecha_garantia",
  "observaciones",
] as const

function values(input: InventarioInput) {
  return FIELDS.map((f) => {
    const v = input[f]
    return v === "" || v === undefined ? null : v
  })
}

function toError(err: unknown, fallback: string): Result {
  console.error(err)
  const e = err as { code?: string; message?: string }
  if (e?.code === "23505") return { ok: false, error: "Ya existe un registro con ese valor único (p. ej. código de barras)" }
  return { ok: false, error: fallback }
}

export async function listInventario() {
  await requireUser()
  const { rows } = await pool.query("SELECT * FROM inventario ORDER BY created_at DESC")
  return rows
}

export async function createInventario(input: InventarioInput): Promise<Result> {
  await requireUser()
  try {
    const cols = FIELDS.join(", ")
    const params = FIELDS.map((_, i) => `$${i + 1}`).join(", ")
    await pool.query(`INSERT INTO inventario (${cols}) VALUES (${params})`, values(input))
    return { ok: true }
  } catch (err) {
    return toError(err, "Error al guardar el registro")
  }
}

export async function updateInventario(id: number, input: InventarioInput): Promise<Result> {
  await requireUser()
  try {
    const sets = FIELDS.map((f, i) => `${f} = $${i + 1}`).join(", ")
    await pool.query(`UPDATE inventario SET ${sets} WHERE id = $${FIELDS.length + 1}`, [...values(input), id])
    return { ok: true }
  } catch (err) {
    return toError(err, "Error al guardar el registro")
  }
}

export async function deleteInventario(id: number): Promise<Result> {
  await requireUser()
  try {
    await pool.query("DELETE FROM inventario WHERE id = $1", [id])
    return { ok: true }
  } catch (err) {
    return toError(err, "Error al eliminar el registro")
  }
}
