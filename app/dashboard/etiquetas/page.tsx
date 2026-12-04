import type { Metadata } from "next"
import { listarActivosLigero } from "@/app/actions/inventario"
import { baseUrl } from "@/lib/qr"
import { EtiquetasView } from "@/components/etiquetas/etiquetas-view"

export const metadata: Metadata = { title: "Etiquetas QR" }

export default async function EtiquetasPage({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const { ids } = await searchParams
  const [activos, base] = await Promise.all([listarActivosLigero(), baseUrl()])
  const iniciales = (ids ?? "")
    .split(",")
    .map((s) => Number(s))
    .filter((n) => Number.isInteger(n) && n > 0)
  return <EtiquetasView activos={activos} base={base} iniciales={iniciales} />
}
