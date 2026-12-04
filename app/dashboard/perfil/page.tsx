"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "motion/react"
import { toast } from "sonner"
import { KeyRound, Loader2, Palette, Save, UserCog } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PageHeader, Stagger, StaggerItem } from "@/components/app/animated"
import { Iniciales } from "@/components/app/badges"
import { useCurrentUser } from "@/components/app/app-shell"
import { ThemeCards } from "@/components/app/theme-selector"
import { actualizarPerfil, cambiarPassword } from "@/app/actions/auth"
import { ROLES } from "@/lib/catalogos"

export default function PerfilPage() {
  const user = useCurrentUser()
  const router = useRouter()
  const [nombre, setNombre] = useState(user.nombre ?? "")
  const [actual, setActual] = useState("")
  const [nueva, setNueva] = useState("")
  const [confirmar, setConfirmar] = useState("")
  const [savingNombre, setSavingNombre] = useState(false)
  const [savingPw, setSavingPw] = useState(false)

  const guardarNombre = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingNombre(true)
    const r = await actualizarPerfil({ nombre })
    setSavingNombre(false)
    if (!r.ok) return toast.error(r.error)
    toast.success("Perfil actualizado")
    router.refresh()
  }

  const guardarPw = async (e: React.FormEvent) => {
    e.preventDefault()
    if (nueva !== confirmar) return toast.error("Las contraseñas nuevas no coinciden")
    setSavingPw(true)
    const r = await cambiarPassword(actual, nueva)
    setSavingPw(false)
    if (!r.ok) return toast.error(r.error)
    toast.success("Contraseña actualizada")
    setActual("")
    setNueva("")
    setConfirmar("")
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader icon={UserCog} title="Mi perfil" />

      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-accent p-6 text-white shadow-xl"
      >
        <div className="animate-aurora absolute -right-10 -top-10 size-48 rounded-full bg-white/20 blur-2xl" />
        <div className="relative flex items-center gap-4">
          <Iniciales nombre={user.nombre} email={user.email} className="size-16 bg-none bg-white/20 text-xl ring-4 ring-white/30" />
          <div>
            <p className="text-xl font-semibold">{user.nombre || user.email.split("@")[0]}</p>
            <p className="text-white/80">{user.email}</p>
            <span className="mt-2 inline-flex items-center rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium text-white ring-1 ring-white/30">{ROLES[user.rol].label}</span>
          </div>
        </div>
        <p className="relative mt-4 text-sm text-white/80">{ROLES[user.rol].descripcion}.</p>
      </motion.div>

      <Stagger className="grid gap-6 md:grid-cols-2" delay={0.1}>
        <StaggerItem>
          <form onSubmit={guardarNombre} className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm">
            <h2 className="font-semibold">Datos personales</h2>
            <div className="space-y-1.5">
              <Label>Nombre</Label>
              <Input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Tu nombre completo" />
            </div>
            <div className="space-y-1.5">
              <Label>Correo</Label>
              <Input value={user.email} disabled />
            </div>
            <Button type="submit" disabled={savingNombre}>
              {savingNombre ? <Loader2 className="animate-spin" /> : <Save />} Guardar
            </Button>
          </form>
        </StaggerItem>
        <StaggerItem>
          <form onSubmit={guardarPw} className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm">
            <h2 className="flex items-center gap-2 font-semibold"><KeyRound className="size-4 text-primary" /> Cambiar contraseña</h2>
            <div className="space-y-1.5">
              <Label>Contraseña actual</Label>
              <Input type="password" autoComplete="current-password" value={actual} onChange={(e) => setActual(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Nueva contraseña</Label>
              <Input type="password" autoComplete="new-password" minLength={8} value={nueva} onChange={(e) => setNueva(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Confirmar nueva contraseña</Label>
              <Input type="password" autoComplete="new-password" value={confirmar} onChange={(e) => setConfirmar(e.target.value)} required />
            </div>
            <Button type="submit" disabled={savingPw}>
              {savingPw ? <Loader2 className="animate-spin" /> : <KeyRound />} Actualizar contraseña
            </Button>
          </form>
        </StaggerItem>
        <StaggerItem className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm md:col-span-2">
          <div>
            <h2 className="flex items-center gap-2 font-semibold"><Palette className="size-4 text-primary" /> Apariencia</h2>
            <p className="text-sm text-muted-foreground">Elige el tema. “Sistema” cambia solo según la configuración de tu equipo.</p>
          </div>
          <ThemeCards />
        </StaggerItem>
      </Stagger>
    </div>
  )
}
