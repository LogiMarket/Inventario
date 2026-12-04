import type React from "react"
import {
  Armchair,
  Cable,
  Camera,
  Car,
  HardDrive,
  Headphones,
  Keyboard,
  Laptop,
  Monitor,
  Network,
  Package,
  Phone,
  Printer,
  ScanBarcode,
  ShieldCheck,
  Smartphone,
  Tablet,
  Wrench,
  Zap,
  Coffee,
  Palette,
} from "lucide-react"
import { estadoInfo, ROLES, type Rol } from "@/lib/catalogos"
import { cn } from "@/lib/utils"

const ICONOS: Record<string, React.ElementType> = {
  Computadoras: Laptop,
  "Monitores y pantallas": Monitor,
  Celulares: Smartphone,
  Tablets: Tablet,
  Periféricos: Keyboard,
  "Cargadores y cables": Cable,
  Redes: Network,
  "Impresión y etiquetado": Printer,
  Audio: Headphones,
  Energía: Zap,
  Escáneres: ScanBarcode,
  Almacenamiento: HardDrive,
  Telefonía: Phone,
  "Seguridad y acceso": Camera,
  "Mobiliario y equipo": Armchair,
  Herramientas: Wrench,
  Electrodomésticos: Coffee,
  Vehículos: Car,
  Decoración: Palette,
}

export function CategoriaIcon({ categoria, className }: { categoria: string | null; className?: string }) {
  const Icon = (categoria && ICONOS[categoria]) || Package
  return <Icon className={className} />
}

export function EstadoBadge({ estado, className }: { estado: string | null; className?: string }) {
  const info = estadoInfo(estado)
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        info.className,
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {info.label}
    </span>
  )
}

const ROL_STYLE: Record<Rol, string> = {
  admin: "bg-violet-500/15 text-violet-700 dark:text-violet-300 ring-violet-500/30",
  editor: "bg-sky-500/15 text-sky-700 dark:text-sky-300 ring-sky-500/30",
  lector: "bg-slate-500/15 text-slate-700 dark:text-slate-300 ring-slate-500/30",
}

export function RolBadge({ rol }: { rol: Rol }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        ROL_STYLE[rol],
      )}
    >
      {rol === "admin" && <ShieldCheck className="size-3" />}
      {ROLES[rol].label}
    </span>
  )
}

export function Iniciales({ nombre, email, className }: { nombre?: string | null; email: string; className?: string }) {
  const base = (nombre || email.split("@")[0]).replace(/[._-]+/g, " ").trim()
  const partes = base.split(/\s+/)
  const ini = ((partes[0]?.[0] ?? "") + (partes[1]?.[0] ?? "")).toUpperCase() || "?"
  return (
    <span
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-xs font-semibold text-white",
        className,
      )}
    >
      {ini}
    </span>
  )
}

