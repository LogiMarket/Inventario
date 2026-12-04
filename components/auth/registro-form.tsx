"use client"

import type React from "react"
import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion } from "motion/react"
import { ArrowRight, Lock, Mail, User, UserPlus } from "lucide-react"
import { register } from "@/app/actions/auth"
import { cn } from "@/lib/utils"
import { AuthField, AuthMessage, AuthSubmit } from "./fields"

function fuerza(pw: string) {
  let s = 0
  if (pw.length >= 8) s++
  if (pw.length >= 12) s++
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++
  if (/\d/.test(pw)) s++
  if (/[^A-Za-z0-9]/.test(pw)) s++
  return Math.min(s, 4)
}
const NIVELES = ["Muy débil", "Débil", "Aceptable", "Buena", "Excelente"]
const COLORES = ["bg-rose-500", "bg-orange-500", "bg-amber-500", "bg-lime-500", "bg-emerald-500"]

export function RegistroForm() {
  const router = useRouter()
  const [nombre, setNombre] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const nivel = useMemo(() => fuerza(password), [password])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    if (password !== confirm) {
      setError("Las contraseñas no coinciden")
      return
    }
    setLoading(true)
    const result = await register(email, password, nombre)
    setLoading(false)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setDone(true)
    setTimeout(() => {
      router.replace("/dashboard")
      router.refresh()
    }, 900)
  }

  return (
    <div className="rounded-3xl border bg-card/80 p-8 shadow-2xl shadow-primary/5 backdrop-blur-xl sm:p-10">
      <div className="mb-7 space-y-2">
        <motion.div
          initial={{ scale: 0, rotate: 30 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 14, delay: 0.3 }}
          className="mb-5 grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-accent to-primary text-white shadow-lg shadow-accent/30"
        >
          <UserPlus className="size-5" />
        </motion.div>
        <h2 className="text-3xl font-semibold tracking-tight">Crea tu cuenta</h2>
        <p className="text-muted-foreground">
          Empezarás con acceso de consulta; un administrador puede darte más permisos.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthField
          label="Nombre completo"
          icon={User}
          autoComplete="name"
          placeholder="Ana López"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          disabled={loading || done}
        />
        <AuthField
          label="Correo electrónico"
          icon={Mail}
          type="email"
          autoComplete="email"
          placeholder="nombre@logimarket.com.mx"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          disabled={loading || done}
        />
        <div className="space-y-2">
          <AuthField
            label="Contraseña"
            icon={Lock}
            type="password"
            autoComplete="new-password"
            placeholder="Mínimo 8 caracteres"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            disabled={loading || done}
          />
          {password && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-1">
              <div className="flex gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <motion.div
                      className={cn("h-full", COLORES[nivel])}
                      initial={false}
                      animate={{ width: i < nivel ? "100%" : "0%" }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">Seguridad: {NIVELES[nivel]}</p>
            </motion.div>
          )}
        </div>
        <AuthField
          label="Confirmar contraseña"
          icon={Lock}
          type="password"
          autoComplete="new-password"
          placeholder="Repite la contraseña"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
          disabled={loading || done}
        />
        <AuthMessage error={error} success={done ? "¡Cuenta creada! Entrando al sistema…" : undefined} />
        <AuthSubmit loading={loading} done={done}>
          Crear cuenta <ArrowRight className="size-4" />
        </AuthSubmit>
      </form>

      <p className="mt-7 text-center text-sm text-muted-foreground">
        ¿Ya tienes cuenta?{" "}
        <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
          Inicia sesión
        </Link>
      </p>
    </div>
  )
}
