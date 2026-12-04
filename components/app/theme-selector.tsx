"use client"

import { AnimatePresence, motion } from "motion/react"
import { useTheme } from "next-themes"
import { Check, Monitor, Moon, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useMontado } from "./tiempo"
import { cn } from "@/lib/utils"

export const TEMAS = [
  { value: "light", label: "Claro", icon: Sun, descripcion: "Fondo blanco" },
  { value: "dark", label: "Oscuro", icon: Moon, descripcion: "Descansa la vista" },
  { value: "system", label: "Sistema", icon: Monitor, descripcion: "Igual que tu equipo" },
] as const

type Tema = (typeof TEMAS)[number]["value"]

/** Menú de la barra superior: Claro / Oscuro / Sistema. */
export function ThemeMenu() {
  const { theme, resolvedTheme, setTheme } = useTheme()
  const montado = useMontado()
  const actual = (montado ? theme : "system") as Tema
  // El ícono muestra la elección; con "Sistema" se ve el monitor.
  const Icon = TEMAS.find((t) => t.value === actual)?.icon ?? Monitor

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Apariencia" className="relative overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={actual}
              initial={{ y: -20, rotate: -90, opacity: 0 }}
              animate={{ y: 0, rotate: 0, opacity: 1 }}
              exit={{ y: 20, rotate: 90, opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <Icon className="size-4" />
            </motion.span>
          </AnimatePresence>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel className="text-xs text-muted-foreground">Apariencia</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={actual} onValueChange={setTheme}>
          {TEMAS.map((t) => (
            <DropdownMenuRadioItem key={t.value} value={t.value} className="gap-2">
              <t.icon className="size-4" />
              {t.label}
              {t.value === "system" && montado && (
                <span className="ml-auto text-xs text-muted-foreground">{resolvedTheme === "dark" ? "oscuro" : "claro"}</span>
              )}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Miniatura de la interfaz en claro u oscuro. */
function Preview({ modo }: { modo: "light" | "dark" | "system" }) {
  const panel = (oscuro: boolean) => (
    <div className={cn("flex h-full w-full gap-1.5 p-2", oscuro ? "bg-[#0b1220]" : "bg-slate-50")}>
      <div className={cn("w-1/4 space-y-1 rounded-md p-1", oscuro ? "bg-white/5" : "bg-white")}>
        <div className="h-1.5 w-3/4 rounded-full bg-sky-500/70" />
        <div className={cn("h-1.5 w-full rounded-full", oscuro ? "bg-white/15" : "bg-slate-200")} />
        <div className={cn("h-1.5 w-2/3 rounded-full", oscuro ? "bg-white/15" : "bg-slate-200")} />
      </div>
      <div className="flex-1 space-y-1.5">
        <div className="h-5 rounded-md bg-gradient-to-r from-[#163a63] to-[#0e7490]" />
        <div className="grid grid-cols-2 gap-1.5">
          <div className={cn("h-6 rounded-md", oscuro ? "bg-white/10" : "bg-white shadow-sm")} />
          <div className={cn("h-6 rounded-md", oscuro ? "bg-white/10" : "bg-white shadow-sm")} />
        </div>
      </div>
    </div>
  )
  if (modo === "system") {
    return (
      <div className="relative h-full w-full">
        <div className="absolute inset-0">{panel(false)}</div>
        <div className="absolute inset-0 [clip-path:polygon(100%_0,100%_100%,0_100%)]">{panel(true)}</div>
      </div>
    )
  }
  return panel(modo === "dark")
}

/** Selector con tarjetas para la página de perfil. */
export function ThemeCards() {
  const { theme, setTheme } = useTheme()
  const montado = useMontado()
  const actual = montado ? theme : undefined

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {TEMAS.map((t) => {
        const activo = actual === t.value
        return (
          <motion.button
            key={t.value}
            type="button"
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setTheme(t.value)}
            aria-pressed={activo}
            className={cn(
              "relative overflow-hidden rounded-2xl border bg-card text-left transition-colors",
              activo ? "border-primary" : "hover:border-primary/40",
            )}
          >
            {activo && (
              <motion.span
                layoutId="tema-activo"
                className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-primary"
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
              />
            )}
            <div className="h-24 overflow-hidden border-b">
              <Preview modo={t.value} />
            </div>
            <div className="flex items-center gap-3 p-3">
              <div className={cn("grid size-8 place-items-center rounded-lg", activo ? "bg-primary text-primary-foreground" : "bg-muted")}>
                <t.icon className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{t.label}</p>
                <p className="truncate text-xs text-muted-foreground">{t.descripcion}</p>
              </div>
              <AnimatePresence>
                {activo && (
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
                    <Check className="size-3" />
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </motion.button>
        )
      })}
    </div>
  )
}
