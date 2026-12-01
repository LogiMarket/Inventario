"use server"

import bcrypt from "bcryptjs"
import { pool } from "@/lib/db"
import { ALLOWED_EMAIL_DOMAIN, clearSessionCookie, setSessionCookie } from "@/lib/auth"

type Result = { ok: true } | { ok: false; error: string }

function normalizeEmail(email: string) {
  return String(email || "").trim().toLowerCase()
}

export async function login(emailInput: string, password: string): Promise<Result> {
  const email = normalizeEmail(emailInput)
  if (!email.endsWith(ALLOWED_EMAIL_DOMAIN)) {
    return { ok: false, error: `Solo usuarios de Logimarket (${ALLOWED_EMAIL_DOMAIN}) pueden acceder al sistema` }
  }

  const { rows } = await pool.query<{ id: string; email: string; password_hash: string }>(
    "SELECT id, email, password_hash FROM usuarios WHERE email = $1",
    [email],
  )
  const user = rows[0]
  const valid = user?.password_hash ? await bcrypt.compare(String(password || ""), user.password_hash) : false
  if (!user || !valid) {
    return { ok: false, error: "Correo o contraseña incorrectos" }
  }

  await setSessionCookie({ id: user.id, email: user.email })
  return { ok: true }
}

export async function register(emailInput: string, password: string): Promise<Result> {
  const email = normalizeEmail(emailInput)
  if (!email.endsWith(ALLOWED_EMAIL_DOMAIN)) {
    return { ok: false, error: `Solo usuarios de Logimarket (${ALLOWED_EMAIL_DOMAIN}) pueden registrarse` }
  }
  if (String(password || "").length < 6) {
    return { ok: false, error: "La contraseña debe tener al menos 6 caracteres" }
  }

  const hash = await bcrypt.hash(password, 10)
  const { rows } = await pool.query<{ id: string; email: string }>(
    `INSERT INTO usuarios (email, password_hash) VALUES ($1, $2)
     ON CONFLICT (email) DO NOTHING
     RETURNING id, email`,
    [email, hash],
  )
  if (!rows[0]) {
    return { ok: false, error: "Ya existe una cuenta con ese correo" }
  }

  await setSessionCookie(rows[0])
  return { ok: true }
}

export async function logout(): Promise<void> {
  await clearSessionCookie()
}
