import "server-only"
import { cache } from "react"
import { cookies } from "next/headers"
import { pool } from "./db"
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession, verifySession, type SessionUser } from "./session"
import type { Rol } from "./catalogos"

export const ALLOWED_EMAIL_DOMAIN = "@logimarket.com.mx"

export interface CurrentUser {
  id: string
  email: string
  nombre: string | null
  rol: Rol
}

/**
 * Usuario de la sesión, leído de la base en cada petición: así un cambio de rol
 * o una desactivación surten efecto de inmediato aunque la cookie siga vigente.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const store = await cookies()
  const session = await verifySession(store.get(SESSION_COOKIE)?.value)
  if (!session) return null
  const { rows } = await pool.query<CurrentUser & { activo: boolean }>(
    "SELECT id, email, nombre, rol, activo FROM usuarios WHERE id = $1",
    [session.id],
  )
  const user = rows[0]
  if (!user || !user.activo) return null
  return { id: user.id, email: user.email, nombre: user.nombre, rol: user.rol }
})

export class AuthError extends Error {}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser()
  if (!user) throw new AuthError("No autenticado")
  return user
}

export async function requireRole(...roles: Rol[]): Promise<CurrentUser> {
  const user = await requireUser()
  if (!roles.includes(user.rol)) throw new AuthError("No tienes permiso para esta acción")
  return user
}

export async function setSessionCookie(user: SessionUser) {
  const store = await cookies()
  store.set(SESSION_COOKIE, await signSession(user), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  })
}

export async function clearSessionCookie() {
  const store = await cookies()
  store.delete(SESSION_COOKIE)
}
