import type { Metadata } from "next"
import { AuthShell } from "@/components/auth/auth-shell"
import { RegistroForm } from "@/components/auth/registro-form"

export const metadata: Metadata = { title: "Crear cuenta" }

export default function RegistroPage() {
  return (
    <AuthShell>
      <RegistroForm />
    </AuthShell>
  )
}
