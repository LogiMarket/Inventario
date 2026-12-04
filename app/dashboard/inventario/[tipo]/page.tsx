import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { pool } from "@/lib/db"
import { listarActivos } from "@/app/actions/inventario"
import { InventarioView } from "@/components/inventario/inventario-view"
import { isTipo, TIPOS } from "@/lib/catalogos"

export async function generateMetadata({ params }: { params: Promise<{ tipo: string }> }): Promise<Metadata> {
  const { tipo } = await params
  return { title: isTipo(tipo) ? TIPOS[tipo].plural : "Inventario" }
}

export default async function InventarioPage({
  params,
  searchParams,
}: {
  params: Promise<{ tipo: string }>
  searchParams: Promise<{ area?: string; nuevo?: string }>
}) {
  const { tipo } = await params
  if (!isTipo(tipo)) notFound()
  const sp = await searchParams

  const [activos, areas, responsables, conteos] = await Promise.all([
    listarActivos(tipo),
    pool.query<{ nombre: string }>("SELECT nombre FROM areas ORDER BY nombre"),
    pool.query<{ responsable: string }>("SELECT DISTINCT responsable FROM inventario ORDER BY 1"),
    pool.query<{ tipo: string; n: number }>("SELECT tipo, count(*)::int AS n FROM inventario GROUP BY tipo"),
  ])

  return (
    <InventarioView
      key={tipo}
      tipo={tipo}
      activos={activos}
      areas={areas.rows.map((r) => r.nombre)}
      responsables={responsables.rows.map((r) => r.responsable)}
      conteos={Object.fromEntries(conteos.rows.map((r) => [r.tipo, r.n]))}
      areaInicial={sp.area}
      abrirNuevo={sp.nuevo === "1"}
    />
  )
}
