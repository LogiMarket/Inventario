"use client"

import type React from "react"
import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string
  icon: React.ElementType
}

export function AuthField({ label, icon: Icon, type = "text", className, ...props }: FieldProps) {
  const [visible, setVisible] = useState(false)
  const isPassword = type === "password"
  return (
    <label className="group block space-y-1.5">
      <span className="text-sm font-medium text-foreground/80">{label}</span>
      <span className="relative flex items-center">
        <Icon className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
        <input
          type={isPassword && visible ? "text" : type}
          className={cn(
            "h-12 w-full rounded-xl border bg-background/70 pl-10 pr-11 text-[15px] shadow-xs outline-none backdrop-blur",
            "transition-all placeholder:text-muted-foreground/60",
            "focus:border-primary focus:ring-4 focus:ring-primary/15 disabled:opacity-60",
            className,
          )}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setVisible((v) => !v)}
            className="absolute right-2 grid size-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
            aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
          >
            {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        )}
      </span>
    </label>
  )
}

export function AuthMessage({ error, success }: { error?: string; success?: string }) {
  return (
    <AnimatePresence mode="wait">
      {error && (
        <motion.div
          key={error}
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto", x: [0, -8, 8, -5, 5, 0] }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.4 }}
          className="overflow-hidden"
        >
          <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            {error}
          </div>
        </motion.div>
      )}
      {success && (
        <motion.div
          key="ok"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-3 text-sm text-emerald-700 dark:text-emerald-300"
        >
          <CheckCircle2 className="size-4" />
          {success}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function AuthSubmit({ loading, done, children }: { loading: boolean; done?: boolean; children: React.ReactNode }) {
  return (
    <motion.button
      type="submit"
      disabled={loading || done}
      whileHover={{ scale: loading ? 1 : 1.015 }}
      whileTap={{ scale: 0.98 }}
      className={cn(
        "relative flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl font-medium text-white",
        "bg-gradient-to-r from-primary via-sky-600 to-accent shadow-lg shadow-primary/25",
        "transition-shadow hover:shadow-xl hover:shadow-primary/30 disabled:cursor-not-allowed",
      )}
    >
      <span className="animate-shimmer absolute inset-0 bg-[linear-gradient(110deg,transparent_35%,rgba(255,255,255,.25)_50%,transparent_65%)]" />
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={done ? "done" : loading ? "loading" : "idle"}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="relative flex items-center gap-2"
        >
          {done ? (
            <>
              <CheckCircle2 className="size-5" /> ¡Listo!
            </>
          ) : loading ? (
            <>
              <Loader2 className="size-5 animate-spin" /> Un momento…
            </>
          ) : (
            children
          )}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  )
}
