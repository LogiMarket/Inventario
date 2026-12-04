"use server"

import bcrypt from "bcryptjs"
import { randomInt } from "node:crypto"
import { z } from "zod"
import { revalidatePath } from "next/cache"
import { pool } from "@/lib/db"
import { ALLOWED_EMAIL_DOMAIN, requireRole } from "@/lib/auth"
import { registrar } from "@/lib/auditoria"
import { ejecutar, UserError, type Result } from "@/lib/acciones"
import { ROLES, type Usuario } from "@/lib/catalogos"

const rolSchema = z.enum(["admin", "editor", "lector"])

export async function listarUsuarios(): Promise<Usuario[]> {
  await requireRole("admin")
  const { rows } = await pool.query<Usuario>(
    "SELECT id, email, nombre, rol, activo, created_at, ultimo_acceso FROM usuarios ORDER BY activo DESC, rol, email",
  )
  return rows
}

function generarPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"
  return Array.from({ length: 12 }, () => chars[randomInt(chars.length)]).join("")
}

const crearSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Correo inválido")
    .refine((e) => e.endsWith(ALLOWED_EMAIL_DOMAIN), `El correo debe ser ${ALLOWED_EMAIL_DOMAIN}`),
  nombre: z.string().trim().max(120).optional(),
  rol: rolSchema,
  password: z.string().optional(),
})

/** Crea un usuario. Si no se da contraseña se genera una temporal y se devuelve para entregarla. */
export async function crearUsuario(input: z.input<typeof crearSchema>): Promise<Result<{ password: string }>> {
  return ejecutar(async () => {
    const admin = await requireRole("admin")
    const data = crearSchema.parse(input)
    const password = data.password?.trim() || generarPassword()
    if (password.length < 8) throw new UserError("La contraseña debe tener al menos 8 caracteres")
    const { rows } = await pool.query<{ id: string }>(
      `INSERT INTO usuarios (email, password_hash, nombre, rol) VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING RETURNING id`,
      [data.email, await bcrypt.hash(password, 10), data.nombre || null, data.rol],
    )
    if (!rows[0]) throw new UserError("Ya existe un usuario con ese correo")
    await registrar(admin, "crear", "usuario", rows[0].id, `Creó a ${data.email} como ${ROLES[data.rol].label}`)
    revalidatePath("/dashboard/usuarios")
    return { password }
  })
}

const editarSchema = z.object({
  nombre: z.string().trim().max(120).optional(),
  rol: rolSchema.optional(),
  activo: z.boolean().optional(),
})

export async function editarUsuario(id: string, input: z.input<typeof editarSchema>): Promise<Result> {
  return ejecutar(async () => {
    const admin = await requireRole("admin")
    const data = editarSchema.parse(input)
    const client = await pool.connect()
    try {
      await client.query("BEGIN")
      const { rows } = await client.query<{ email: string; rol: string; activo: boolean }>(
        "SELECT email, rol, activo FROM usuarios WHERE id = $1 FOR UPDATE",
        [id],
      )
      const actual = rows[0]
      if (!actual) throw new UserError("El usuario ya no existe")
      if (id === admin.id && (data.rol && data.rol !== "admin")) {
        throw new UserError("No puedes quitarte el rol de administrador a ti mismo")
      }
      if (id === admin.id && data.activo === false) throw new UserError("No puedes desactivar tu propia cuenta")

      await client.query(
        `UPDATE usuarios SET nombre = COALESCE($1, nombre), rol = COALESCE($2, rol), activo = COALESCE($3, activo) WHERE id = $4`,
        [data.nombre ?? null, data.rol ?? null, data.activo ?? null, id],
      )
      const { rows: admins } = await client.query<{ n: number }>(
        "SELECT count(*)::int AS n FROM usuarios WHERE rol = 'admin' AND activo",
      )
      if (admins[0].n === 0) throw new UserError("Debe quedar al menos un administrador activo")

      const partes: string[] = []
      if (data.rol && data.rol !== actual.rol) partes.push(`rol ${ROLES[actual.rol as "admin"].label} → ${ROLES[data.rol].label}`)
      if (data.activo !== undefined && data.activo !== actual.activo) partes.push(data.activo ? "reactivado" : "desactivado")
      if (data.nombre !== undefined) partes.push("nombre actualizado")
      await registrar(admin, "editar", "usuario", id, `Editó a ${actual.email}: ${partes.join(", ") || "sin cambios"}`, null, client)
      await client.query("COMMIT")
    } catch (err) {
      await client.query("ROLLBACK")
      throw err
    } finally {
      client.release()
    }
    revalidatePath("/dashboard/usuarios")
    return undefined
  })
}

export async function restablecerPassword(id: string): Promise<Result<{ password: string }>> {
  return ejecutar(async () => {
    const admin = await requireRole("admin")
    const password = generarPassword()
    const { rows } = await pool.query<{ email: string }>(
      "UPDATE usuarios SET password_hash = $1 WHERE id = $2 RETURNING email",
      [await bcrypt.hash(password, 10), id],
    )
    if (!rows[0]) throw new UserError("El usuario ya no existe")
    await registrar(admin, "editar", "usuario", id, `Restableció la contraseña de ${rows[0].email}`)
    return { password }
  })
}
