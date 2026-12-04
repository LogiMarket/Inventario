import type React from "react"
import { redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/auth"
import { AppShell } from "@/components/app/app-shell"

export const dynamic = "force-dynamic"

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()
  // Cookie válida pero usuario desactivado/eliminado: limpiar la sesión para no entrar en un ciclo.
  if (!user) redirect("/api/salir")
  return <AppShell user={user}>{children}</AppShell>
}
