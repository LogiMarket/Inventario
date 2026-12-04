"use client"

import type React from "react"

import Link from "next/link"
import { motion } from "motion/react"
import { formatDistanceToNow } from "date-fns"
import { es } from "date-fns/locale"
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Armchair,
  Boxes,
  Building2,
  CheckCircle2,
  Cpu,
  Plus,
  QrCode,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react"
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { AnimatedNumber, HoverCard, Stagger, StaggerItem } from "@/components/app/animated"
import { CategoriaIcon, EstadoBadge } from "@/components/app/badges"
import { useCurrentUser } from "@/components/app/app-shell"
import { Button } from "@/components/ui/button"
import { estadoInfo, folio, formatoFecha, puedeEditar } from "@/lib/catalogos"
import type { Resumen } from "@/lib/consultas"
import { cn } from "@/lib/utils"

const COLORES_ESTADO: Record<string, string> = {
  activo: "#10b981",
  en_reparacion: "#f59e0b",
  regresa_al_almacen: "#0ea5e9",
  dado_de_baja: "#f43f5e",
}

function saludo() {
  const h = new Date().getHours()
  return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches"
}

function Kpi({
  label,
  value,
  icon: Icon,
  tone,
  href,
  hint,
}: {
  label: string
  value: number
  icon: React.ElementType
  tone: string
  href?: string
  hint?: string
}) {
  const body = (
    <HoverCard className="group relative h-full overflow-hidden rounded-2xl border bg-card p-5 shadow-sm transition-shadow hover:shadow-lg">
      <div className={cn("absolute -right-6 -top-6 size-24 rounded-full opacity-15 blur-xl transition-opacity group-hover:opacity-30", tone)} />
      <div className="flex items-start justify-between">
        <div className={cn("grid size-10 place-items-center rounded-xl text-white shadow-md", tone)}>
          <Icon className="size-5" />
        </div>
        {href && (
          <ArrowUpRight className="size-4 text-muted-foreground opacity-0 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100" />
        )}
      </div>
      <p className="mt-4 text-3xl font-semibold tracking-tight">
        <AnimatedNumber value={value} />
      </p>
      <p className="text-sm text-muted-foreground">{label}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground/80">{hint}</p>}
    </HoverCard>
  )
  return (
    <StaggerItem className="h-full">
      {href ? (
        <Link href={href} className="block h-full">
          {body}
        </Link>
      ) : (
        body
      )}
    </StaggerItem>
  )
}

function Panel({ title, icon: Icon, action, children, className }: {
  title: string
  icon: React.ElementType
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <StaggerItem className={cn("rounded-2xl border bg-card p-5 shadow-sm", className)}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold">
          <Icon className="size-4 text-primary" /> {title}
        </h2>
        {action}
      </div>
      {children}
    </StaggerItem>
  )
}

export function ResumenView({ resumen, nombre }: { resumen: Resumen; nombre: string }) {
  const user = useCurrentUser()
  const conteo = (estado: string) => resumen.porEstado.find((e) => e.estado === estado)?.total ?? 0
  const estadosData = resumen.porEstado.map((e) => ({
    name: estadoInfo(e.estado).label,
    value: e.total,
    fill: COLORES_ESTADO[e.estado ?? ""] ?? "#94a3b8",
  }))
  const pctTec = resumen.total ? Math.round((resumen.tecnologico / resumen.total) * 100) : 0

  return (
    <div className="space-y-6">
      {/* Bienvenida */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b1630] via-[#163a63] to-[#0e7490] p-6 text-white shadow-xl sm:p-8"
      >
        <div aria-hidden className="absolute inset-0">
          <div className="animate-aurora absolute -right-10 -top-16 size-72 rounded-full bg-cyan-400/30 blur-3xl" />
          <div className="animate-aurora absolute -bottom-24 left-1/3 size-72 rounded-full bg-indigo-500/30 blur-3xl" style={{ animationDelay: "-9s" }} />
        </div>
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="flex items-center gap-2 text-sm text-cyan-100/80">
              <Sparkles className="size-4" /> {saludo()}
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15, type: "spring", stiffness: 120 }}
              className="mt-1 text-3xl font-semibold capitalize tracking-tight sm:text-4xl"
            >
              {nombre}
            </motion.h1>
            <p className="mt-2 max-w-xl text-white/75">
              Hay <strong className="text-white">{resumen.total.toLocaleString("es-MX")}</strong> activos registrados en{" "}
              <strong className="text-white">{resumen.areas}</strong> áreas. {pctTec}% es equipo tecnológico.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {puedeEditar(user.rol) && (
              <Button asChild className="bg-white text-[#0b1630] hover:bg-white/90">
                <Link href="/dashboard/inventario/tecnologico?nuevo=1">
                  <Plus /> Nuevo activo
                </Link>
              </Button>
            )}
            <Button asChild variant="outline" className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white">
              <Link href="/dashboard/etiquetas">
                <QrCode /> Imprimir etiquetas
              </Link>
            </Button>
          </div>
        </div>
        {/* Barra tecnológico vs físico */}
        <div className="relative mt-6">
          <div className="flex h-2.5 overflow-hidden rounded-full bg-white/15">
            <motion.div
              className="h-full bg-gradient-to-r from-cyan-300 to-sky-400"
              initial={{ width: 0 }}
              animate={{ width: `${pctTec}%` }}
              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
            />
            <motion.div
              className="h-full bg-amber-300"
              initial={{ width: 0 }}
              animate={{ width: `${100 - pctTec}%` }}
              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.5 }}
            />
          </div>
          <div className="mt-2 flex justify-between text-xs text-white/70">
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-cyan-300" /> Tecnológico {resumen.tecnologico}</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-amber-300" /> Físico {resumen.fisico}</span>
          </div>
        </div>
      </motion.section>

      {/* KPIs */}
      <Stagger className="grid grid-cols-2 gap-4 lg:grid-cols-4" delay={0.15}>
        <Kpi label="Equipo tecnológico" value={resumen.tecnologico} icon={Cpu} tone="bg-gradient-to-br from-sky-500 to-cyan-500" href="/dashboard/inventario/tecnologico" />
        <Kpi label="Activo físico" value={resumen.fisico} icon={Armchair} tone="bg-gradient-to-br from-amber-500 to-orange-500" href="/dashboard/inventario/fisico" />
        <Kpi label="En uso" value={conteo("activo")} icon={CheckCircle2} tone="bg-gradient-to-br from-emerald-500 to-teal-500" />
        <Kpi label="Áreas" value={resumen.areas} icon={Building2} tone="bg-gradient-to-br from-violet-500 to-indigo-500" href="/dashboard/areas" />
        <Kpi label="En reparación" value={conteo("en_reparacion")} icon={Wrench} tone="bg-gradient-to-br from-amber-400 to-yellow-500" />
        <Kpi label="En almacén" value={conteo("regresa_al_almacen")} icon={Boxes} tone="bg-gradient-to-br from-sky-400 to-blue-500" />
        <Kpi label="Dados de baja" value={conteo("dado_de_baja")} icon={AlertTriangle} tone="bg-gradient-to-br from-rose-500 to-pink-500" />
        <Kpi label="Garantías vigentes" value={resumen.garantiasVigentes} icon={ShieldCheck} tone="bg-gradient-to-br from-teal-500 to-emerald-600" hint={`${resumen.porVencer.length} vencen en 60 días`} />
      </Stagger>

      <Stagger className="grid gap-4 lg:grid-cols-3" delay={0.35}>
        <Panel title="Activos por área" icon={Building2} className="lg:col-span-2" action={<Link href="/dashboard/areas" className="text-sm text-primary hover:underline">Ver áreas</Link>}>
          <div className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={resumen.porArea} layout="vertical" margin={{ left: 8, right: 16 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="area" width={130} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
                <Tooltip
                  cursor={{ fill: "var(--muted)", opacity: 0.5 }}
                  contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)" }}
                />
                <Bar dataKey="tecnologico" name="Tecnológico" stackId="a" fill="#0ea5e9" radius={[0, 0, 0, 0]} animationDuration={1200} />
                <Bar dataKey="fisico" name="Físico" stackId="a" fill="#f59e0b" radius={[0, 6, 6, 0]} animationDuration={1200} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Estado de los activos" icon={Activity}>
          <div className="relative h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={estadosData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={92} paddingAngle={3} strokeWidth={0} animationDuration={1200}>
                  {estadosData.map((d) => (
                    <Cell key={d.name} fill={d.fill} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)" }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
              <div>
                <p className="text-2xl font-semibold"><AnimatedNumber value={resumen.total} /></p>
                <p className="text-xs text-muted-foreground">activos</p>
              </div>
            </div>
          </div>
          <ul className="mt-3 space-y-1.5">
            {estadosData.map((d) => (
              <li key={d.name} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: d.fill }} /> {d.name}</span>
                <span className="tabular-nums text-muted-foreground">{d.value}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Por categoría" icon={Boxes} className="lg:col-span-2">
          <div className="grid gap-2 sm:grid-cols-2">
            {resumen.porCategoria.slice(0, 10).map((c, i) => {
              const max = resumen.porCategoria[0]?.total || 1
              return (
                <div key={c.categoria} className="flex items-center gap-3">
                  <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                    <CategoriaIcon categoria={c.categoria} className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between text-sm">
                      <span className="truncate">{c.categoria}</span>
                      <span className="tabular-nums text-muted-foreground">{c.total}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
                        initial={{ width: 0 }}
                        animate={{ width: `${(c.total / max) * 100}%` }}
                        transition={{ duration: 0.9, delay: 0.4 + i * 0.05, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </Panel>

        <Panel title="Garantías por vencer" icon={ShieldCheck}>
          {resumen.porVencer.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Ninguna garantía vence en los próximos 60 días.</p>
          ) : (
            <ul className="space-y-2">
              {resumen.porVencer.map((a) => (
                <li key={a.id}>
                  <Link href={`/dashboard/activo/${a.id}`} className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-muted">
                    <CategoriaIcon categoria={a.categoria} className="size-4 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{a.objeto}</p>
                      <p className="truncate text-xs text-muted-foreground">{a.responsable}</p>
                    </div>
                    <span className="text-xs text-amber-600 dark:text-amber-400">{formatoFecha(a.fecha_garantia)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Agregados recientemente" icon={Plus} className="lg:col-span-2">
          <ul className="divide-y">
            {resumen.recientes.map((a) => (
              <li key={a.id}>
                <Link href={`/dashboard/activo/${a.id}`} className="group flex items-center gap-3 py-2.5">
                  <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted transition group-hover:bg-primary group-hover:text-white">
                    <CategoriaIcon categoria={a.categoria} className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{a.objeto}</p>
                    <p className="truncate text-xs text-muted-foreground">{a.responsable} · {a.area}</p>
                  </div>
                  <EstadoBadge estado={a.estado_equipo} className="hidden sm:inline-flex" />
                  <span className="hidden font-mono text-xs text-muted-foreground md:inline">{folio(a.id, a.tipo)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel
          title="Actividad reciente"
          icon={Activity}
          action={user.rol === "admin" ? <Link href="/dashboard/actividad" className="text-sm text-primary hover:underline">Bitácora</Link> : undefined}
        >
          {resumen.actividad.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Aún no hay movimientos registrados.</p>
          ) : (
            <ol className="relative space-y-4 border-l pl-5">
              {resumen.actividad.map((e) => (
                <li key={e.id} className="relative">
                  <span className={cn(
                    "absolute -left-[26px] top-1 size-3 rounded-full ring-4 ring-card",
                    e.accion === "crear" ? "bg-emerald-500" : e.accion === "eliminar" ? "bg-rose-500" : "bg-sky-500",
                  )} />
                  <p className="text-sm leading-snug">{e.descripcion}</p>
                  <p className="text-xs text-muted-foreground">
                    {e.usuario_email?.split("@")[0]} · {formatDistanceToNow(new Date(e.created_at), { addSuffix: true, locale: es })}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </Stagger>
    </div>
  )
}
