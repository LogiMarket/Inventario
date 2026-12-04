import "server-only"
import type { PoolClient } from "pg"
import { pool } from "./db"
import type { CurrentUser } from "./auth"

export async function registrar(
  user: Pick<CurrentUser, "id" | "email"> | null,
  accion: string,
  entidad: string,
  entidadId: string | number | null,
  descripcion: string,
  detalle?: unknown,
  client?: PoolClient,
) {
  try {
    await (client ?? pool).query(
      `INSERT INTO auditoria (usuario_id, usuario_email, accion, entidad, entidad_id, descripcion, detalle)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        user?.id ?? null,
        user?.email ?? null,
        accion,
        entidad,
        entidadId == null ? null : String(entidadId),
        descripcion,
        detalle == null ? null : JSON.stringify(detalle),
      ],
    )
  } catch (err) {
    // La bitácora nunca debe impedir la operación principal.
    console.error("auditoria:", err)
  }
}

/** Diferencias entre dos versiones de un registro, para guardar en la bitácora. */
export function diferencias(antes: Record<string, unknown>, despues: Record<string, unknown>) {
  const cambios: Record<string, { antes: unknown; despues: unknown }> = {}
  for (const key of Object.keys(despues)) {
    const a = JSON.stringify(antes[key] ?? null)
    const d = JSON.stringify(despues[key] ?? null)
    if (a !== d) cambios[key] = { antes: antes[key] ?? null, despues: despues[key] ?? null }
  }
  return cambios
}
