import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/auth"
import { listarUsuarios } from "@/app/actions/usuarios"
import { UsuariosView } from "@/components/usuarios/usuarios-view"

export const metadata: Metadata = { title: "Usuarios y roles" }

export default async function UsuariosPage() {
  const user = await getCurrentUser()
  if (user?.rol !== "admin") redirect("/dashboard")
  return <UsuariosView usuarios={await listarUsuarios()} />
}
