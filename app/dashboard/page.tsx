import type { Metadata } from "next"
import { getCurrentUser } from "@/lib/auth"
import { obtenerResumen } from "@/lib/consultas"
import { ResumenView } from "@/components/resumen/resumen-view"

export const metadata: Metadata = { title: "Resumen" }

export default async function DashboardPage() {
  const [user, resumen] = await Promise.all([getCurrentUser(), obtenerResumen()])
  return <ResumenView resumen={resumen} nombre={user?.nombre || (user?.email.split("@")[0] ?? "").replace(/[._-]+/g, " ")} />
}
