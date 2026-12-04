import type { Metadata } from "next"
import { listarAreas } from "@/app/actions/areas"
import { AreasView } from "@/components/areas/areas-view"

export const metadata: Metadata = { title: "Áreas" }

export default async function AreasPage() {
  return <AreasView areas={await listarAreas()} />
}
