"use client"

import type React from "react"
import { useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { motion } from "motion/react"
import { ArrowRight, Lock, Mail, QrCode } from "lucide-react"
import { login } from "@/app/actions/auth"
import { AuthField, AuthMessage, AuthSubmit } from "./fields"

function destinoSeguro(next: string | null) {
  // Solo rutas internas del panel: evita redirecciones abiertas.
  return next && next.startsWith("/dashboard") && !next.startsWith("//") ? next : "/dashboard"
}

export function LoginForm() {
  const router = useRouter()
  const params = useSearchParams()
  const next = params.get("next")
  const motivo = params.get("motivo")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    const result = await login(email, password)
    setLoading(false)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setDone(true)
    router.replace(destinoSeguro(next))
    router.refresh()
  }

  return (
    <div className="rounded-3xl border bg-card/80 p-8 shadow-2xl shadow-primary/5 backdrop-blur-xl sm:p-10">
      <div className="mb-8 space-y-2">
        <motion.div
          initial={{ scale: 0, rotate: -30 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 14, delay: 0.3 }}
          className="mb-5 grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-primary to-accent text-white shadow-lg shadow-primary/30"
        >
          <Lock className="size-5" />
        </motion.div>
        <h2 className="text-3xl font-semibold tracking-tight">Bienvenido de vuelta</h2>
        <p className="text-muted-foreground">Ingresa con tu correo de Logimarket para continuar.</p>
        {motivo === "sesion" && (
          <motion.p
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-lg bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-300"
          >
            Tu sesión terminó. Si tu cuenta fue desactivada, contacta a un administrador.
          </motion.p>
        )}
        {next?.startsWith("/dashboard/activo/") && (
          <motion.p
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 rounded-lg bg-accent/10 px-3 py-2 text-sm text-accent-foreground/90 dark:text-accent"
          >
            <QrCode className="size-4 text-accent" /> Inicia sesión para ver el activo escaneado.
          </motion.p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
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
        <AuthField
          label="Contraseña"
          icon={Lock}
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          disabled={loading || done}
        />
        <AuthMessage error={error} />
        <AuthSubmit loading={loading} done={done}>
          Iniciar sesión <ArrowRight className="size-4" />
        </AuthSubmit>
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        ¿No tienes cuenta?{" "}
        <Link href="/registro" className="font-medium text-primary underline-offset-4 hover:underline">
          Regístrate
        </Link>
      </p>
    </div>
  )
}
