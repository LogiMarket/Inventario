"use server"

import bcrypt from "bcryptjs"
import { z } from "zod"
import { pool } from "@/lib/db"
import { ALLOWED_EMAIL_DOMAIN, clearSessionCookie, getCurrentUser, requireUser, setSessionCookie } from "@/lib/auth"
import { registrar } from "@/lib/auditoria"
import { ejecutar, UserError, type Result } from "@/lib/acciones"

function normalizeEmail(email: string) {
  return String(email || "").trim().toLowerCase()
}

export async function login(emailInput: string, password: string): Promise<Result> {
  return ejecutar(async () => {
    const email = normalizeEmail(emailInput)
    if (!email.endsWith(ALLOWED_EMAIL_DOMAIN)) {
      throw new UserError(`Solo usuarios de Logimarket (${ALLOWED_EMAIL_DOMAIN}) pueden acceder al sistema`)
    }
    const { rows } = await pool.query<{ id: string; email: string; password_hash: string; activo: boolean }>(
      "SELECT id, email, password_hash, activo FROM usuarios WHERE email = $1",
      [email],
    )
    const user = rows[0]
    const valid = user?.password_hash ? await bcrypt.compare(String(password || ""), user.password_hash) : false
    if (!user || !valid) throw new UserError("Correo o contraseña incorrectos")
    if (!user.activo) throw new UserError("Tu cuenta está desactivada. Contacta a un administrador.")

    await pool.query("UPDATE usuarios SET ultimo_acceso = now() WHERE id = $1", [user.id])
    await setSessionCookie({ id: user.id, email: user.email })
    return undefined
  })
}

export async function register(emailInput: string, password: string, nombre: string): Promise<Result> {
  return ejecutar(async () => {
    const email = normalizeEmail(emailInput)
    if (!email.endsWith(ALLOWED_EMAIL_DOMAIN)) {
      throw new UserError(`Solo usuarios de Logimarket (${ALLOWED_EMAIL_DOMAIN}) pueden registrarse`)
    }
    if (String(password || "").length < 8) throw new UserError("La contraseña debe tener al menos 8 caracteres")

    const hash = await bcrypt.hash(password, 10)
    // Las cuentas creadas por registro propio empiezan como "lector"; un administrador puede subirles el rol.
    const { rows } = await pool.query<{ id: string; email: string }>(
      `INSERT INTO usuarios (email, password_hash, nombre, rol, ultimo_acceso) VALUES ($1, $2, $3, 'lector', now())
       ON CONFLICT (email) DO NOTHING RETURNING id, email`,
      [email, hash, String(nombre || "").trim() || null],
    )
    if (!rows[0]) throw new UserError("Ya existe una cuenta con ese correo")

    await registrar(rows[0], "crear", "usuario", rows[0].id, `Registro de ${email} (lector)`)
    await setSessionCookie(rows[0])
    return undefined
  })
}

export async function logout(): Promise<void> {
  await clearSessionCookie()
}

const perfilSchema = z.object({
  nombre: z.string().trim().max(120, "El nombre es demasiado largo"),
})

export async function actualizarPerfil(input: { nombre: string }): Promise<Result> {
  return ejecutar(async () => {
    const user = await requireUser()
    const { nombre } = perfilSchema.parse(input)
    await pool.query("UPDATE usuarios SET nombre = $1 WHERE id = $2", [nombre || null, user.id])
    return undefined
  })
}

export async function cambiarPassword(actual: string, nueva: string): Promise<Result> {
  return ejecutar(async () => {
    const user = await requireUser()
    if (String(nueva || "").length < 8) throw new UserError("La nueva contraseña debe tener al menos 8 caracteres")
    const { rows } = await pool.query<{ password_hash: string }>("SELECT password_hash FROM usuarios WHERE id = $1", [
      user.id,
    ])
    if (!rows[0] || !(await bcrypt.compare(String(actual || ""), rows[0].password_hash))) {
      throw new UserError("La contraseña actual no es correcta")
    }
    await pool.query("UPDATE usuarios SET password_hash = $1 WHERE id = $2", [await bcrypt.hash(nueva, 10), user.id])
    await registrar(user, "editar", "usuario", user.id, "Cambió su contraseña")
    return undefined
  })
}

export async function sesionActual() {
  return getCurrentUser()
}
