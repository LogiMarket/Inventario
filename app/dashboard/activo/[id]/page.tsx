import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { pool } from "@/lib/db"
import { historialActivo, obtenerActivo } from "@/app/actions/inventario"
import { baseUrl, qrSvg, urlActivo } from "@/lib/qr"
import { folio } from "@/lib/catalogos"
import { ActivoDetalle } from "@/components/inventario/activo-detalle"

function parseId(raw: string) {
  return /^\d+$/.test(raw) ? Number(raw) : null
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const id = parseId((await params).id)
  const activo = id ? await obtenerActivo(id).catch(() => null) : null
  return { title: activo ? `${folio(activo.id, activo.tipo)} · ${activo.objeto}` : "Activo" }
}

export default async function ActivoPage({ params }: { params: Promise<{ id: string }> }) {
  const id = parseId((await params).id)
  if (!id) notFound()
  const activo = await obtenerActivo(id)
  if (!activo) notFound()

  const base = await baseUrl()
  const url = urlActivo(base, activo.id)
  const [historial, svg, areas, responsables] = await Promise.all([
    historialActivo(activo.id),
    qrSvg(url),
    pool.query<{ nombre: string }>("SELECT nombre FROM areas ORDER BY nombre"),
    pool.query<{ responsable: string }>("SELECT DISTINCT responsable FROM inventario ORDER BY 1"),
  ])

  return (
    <ActivoDetalle
      activo={activo}
      historial={historial}
      qrSvg={svg}
      qrUrl={url}
      areas={areas.rows.map((r) => r.nombre)}
      responsables={responsables.rows.map((r) => r.responsable)}
    />
  )
}
