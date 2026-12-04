"use client"

import type React from "react"

import { useMemo, useState } from "react"
import Link from "next/link"
import { motion } from "motion/react"
import { format, formatDistanceToNow, isToday, isYesterday } from "date-fns"
import { es } from "date-fns/locale"
import { Activity, Building2, FileText, Package, Pencil, Plus, Search, Trash2, User } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { EmptyState, PageHeader } from "@/components/app/animated"
import { useMontado } from "@/components/app/tiempo"
import { cn } from "@/lib/utils"

export interface Evento {
  id: number
  usuario_email: string | null
  accion: string
  entidad: string
  entidad_id: string | null
  descripcion: string | null
  created_at: string
}

const ENTIDADES: Record<string, { label: string; icon: React.ElementType }> = {
  activo: { label: "Activos", icon: Package },
  documento: { label: "Documentos", icon: FileText },
  area: { label: "Áreas", icon: Building2 },
  usuario: { label: "Usuarios", icon: User },
}
const ACCION: Record<string, { icon: React.ElementType; className: string }> = {
  crear: { icon: Plus, className: "bg-emerald-500 text-white" },
  editar: { icon: Pencil, className: "bg-sky-500 text-white" },
  eliminar: { icon: Trash2, className: "bg-rose-500 text-white" },
}

function dia(fecha: string) {
  const d = new Date(fecha)
  if (isToday(d)) return "Hoy"
  if (isYesterday(d)) return "Ayer"
  return format(d, "EEEE d 'de' MMMM yyyy", { locale: es })
}

export function BitacoraView({ eventos }: { eventos: Evento[] }) {
  // Agrupar por "Hoy/Ayer" y mostrar horas depende de la zona horaria del navegador.
  const montado = useMontado()
  const [q, setQ] = useState("")
  const [entidad, setEntidad] = useState("all")
  const [usuario, setUsuario] = useState("all")

  const usuarios = useMemo(() => [...new Set(eventos.map((e) => e.usuario_email).filter(Boolean))].sort() as string[], [eventos])
  const grupos = useMemo(() => {
    const t = q.trim().toLowerCase()
    const lista = eventos.filter(
      (e) =>
        (entidad === "all" || e.entidad === entidad) &&
        (usuario === "all" || e.usuario_email === usuario) &&
        (!t || e.descripcion?.toLowerCase().includes(t)),
    )
    const m = new Map<string, Evento[]>()
    for (const e of lista) {
      const k = dia(e.created_at)
      m.set(k, [...(m.get(k) ?? []), e])
    }
    return [...m.entries()]
  }, [eventos, q, entidad, usuario])

  return (
    <div className="space-y-6">
      <PageHeader icon={Activity} title="Bitácora" description="Quién hizo qué y cuándo. Se muestran los últimos 500 movimientos." />

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar en la bitácora…" className="pl-9" />
        </div>
        <Select value={entidad} onValueChange={setEntidad}>
          <SelectTrigger className="sm:w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todo</SelectItem>
            {Object.entries(ENTIDADES).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={usuario} onValueChange={setUsuario}>
          <SelectTrigger className="sm:w-64"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los usuarios</SelectItem>
            {usuarios.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {!montado ? null : grupos.length === 0 ? (
        <EmptyState icon={Activity} title="Sin movimientos" description="Aquí aparecerán las altas, cambios y bajas que se hagan en el sistema." />
      ) : (
        <div className="space-y-8">
          {grupos.map(([titulo, lista], gi) => (
            <motion.section key={titulo} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(gi * 0.06, 0.4) }}>
              <h2 className="sticky top-14 z-10 mb-3 w-fit rounded-full bg-background/80 px-3 py-1 text-sm font-medium capitalize backdrop-blur">{titulo}</h2>
              <ol className="relative ml-4 space-y-3 border-l pl-6">
                {lista.map((e, i) => {
                  const a = ACCION[e.accion] ?? ACCION.editar
                  const Ent = ENTIDADES[e.entidad]?.icon ?? Package
                  const link = (e.entidad === "activo" || e.entidad === "documento") && e.entidad_id ? `/dashboard/activo/${e.entidad_id}` : null
                  const contenido = (
                    <div className="flex items-start gap-3 rounded-xl border bg-card p-3 shadow-sm transition hover:shadow-md">
                      <Ent className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm">{e.descripcion}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {e.usuario_email ?? "sistema"} · {format(new Date(e.created_at), "HH:mm")} · {formatDistanceToNow(new Date(e.created_at), { addSuffix: true, locale: es })}
                        </p>
                      </div>
                    </div>
                  )
                  return (
                    <motion.li key={e.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(gi * 0.06 + i * 0.02, 0.6) }} className="relative">
                      <span className={cn("absolute -left-[37px] top-3 grid size-6 place-items-center rounded-full ring-4 ring-background", a.className)}>
                        <a.icon className="size-3" />
                      </span>
                      {link ? <Link href={link}>{contenido}</Link> : contenido}
                    </motion.li>
                  )
                })}
              </ol>
            </motion.section>
          ))}
        </div>
      )}
    </div>
  )
}
