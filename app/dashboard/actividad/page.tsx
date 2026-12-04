import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/auth"
import { pool } from "@/lib/db"
import { BitacoraView, type Evento } from "@/components/bitacora/bitacora-view"

export const metadata: Metadata = { title: "Bitácora" }

export default async function ActividadPage() {
  const user = await getCurrentUser()
  if (user?.rol !== "admin") redirect("/dashboard")
  const { rows } = await pool.query<Evento>(
    `SELECT id, usuario_email, accion, entidad, entidad_id, descripcion, created_at
     FROM auditoria ORDER BY created_at DESC LIMIT 500`,
  )
  return <BitacoraView eventos={rows} />
}
