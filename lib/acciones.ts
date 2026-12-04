import "server-only"
import { ZodError } from "zod"
import { AuthError } from "./auth"

export type Result<T = undefined> = { ok: true; data: T } | { ok: false; error: string }

/** Ejecuta una acción y convierte los errores conocidos en mensajes para el usuario. */
export async function ejecutar<T>(fn: () => Promise<T>, fallback = "Ocurrió un error inesperado"): Promise<Result<T>> {
  try {
    return { ok: true, data: await fn() }
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.message }
    if (err instanceof ZodError) return { ok: false, error: err.issues[0]?.message ?? "Datos inválidos" }
    if (err instanceof UserError) return { ok: false, error: err.message }
    const e = err as { code?: string; constraint?: string }
    if (e?.code === "23505") return { ok: false, error: "Ya existe un registro con ese valor" }
    if (e?.code === "23503") return { ok: false, error: "El registro está relacionado con otros datos" }
    console.error(err)
    return { ok: false, error: fallback }
  }
}

/** Error con mensaje seguro para mostrar al usuario. */
export class UserError extends Error {}
