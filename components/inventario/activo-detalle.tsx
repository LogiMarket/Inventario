"use client"

import type React from "react"
import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion } from "motion/react"
import { toast } from "sonner"
import { formatDistanceToNow } from "date-fns"
import { es } from "date-fns/locale"
import {
  ArrowLeft,
  Building2,
  Calendar,
  Copy,
  DollarSign,
  Download,
  History,
  MapPin,
  Pencil,
  Printer,
  ShieldCheck,
  Tag,
  Trash2,
  User,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Stagger, StaggerItem } from "@/components/app/animated"
import { CategoriaIcon, EstadoBadge } from "@/components/app/badges"
import { ConfirmDialog } from "@/components/app/confirm-dialog"
import { useCurrentUser } from "@/components/app/app-shell"
import { ActivoFormDialog } from "./activo-form-dialog"
import { Documentos } from "./documentos"
import { eliminarActivo, type EventoBitacora } from "@/app/actions/inventario"
import { ESPECIFICACIONES, TIPOS, estadoInfo, folio, formatoFecha, formatoMoneda, isTipo, puedeEditar, type Activo } from "@/lib/catalogos"
import { cn } from "@/lib/utils"

const ETIQUETAS_CAMPO: Record<string, string> = {
  tipo: "Tipo",
  categoria: "Categoría",
  responsable: "Responsable",
  area: "Área",
  objeto: "Nombre",
  marca: "Marca",
  modelo: "Modelo",
  codigo_barras: "Serie",
  ubicacion: "Ubicación",
  estado_equipo: "Estado",
  garantia: "Garantía",
  fecha_garantia: "Vence garantía",
  fecha_adquisicion: "Adquisición",
  costo: "Costo",
  observaciones: "Observaciones",
  especificaciones: "Especificaciones",
}

/** Valor legible de un campo en el historial (etiquetas en lugar de valores internos). */
function valorLegible(campo: string, v: unknown): string {
  if (v === null || v === undefined || v === "") return "—"
  if (typeof v === "object") return "…"
  if (campo === "estado_equipo") return estadoInfo(String(v)).label
  if (campo === "tipo" && isTipo(v)) return TIPOS[v].label
  if (campo === "fecha_garantia" || campo === "fecha_adquisicion") return formatoFecha(String(v))
  if (campo === "costo") return formatoMoneda(String(v))
  return String(v)
}

function Dato({ icon: Icon, label, value, mono }: { icon: React.ElementType; label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-start gap-3 rounded-xl p-3 transition-colors hover:bg-muted/60">
      <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-4" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={cn("break-words font-medium", mono && "font-mono text-sm")}>{value || "—"}</p>
      </div>
    </div>
  )
}

function descargarPng(svg: string, nombre: string) {
  const img = new Image()
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }))
  img.onload = () => {
    const size = 1024
    const canvas = document.createElement("canvas")
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext("2d")!
    ctx.fillStyle = "#fff"
    ctx.fillRect(0, 0, size, size)
    ctx.drawImage(img, 48, 48, size - 96, size - 96)
    URL.revokeObjectURL(url)
    const a = document.createElement("a")
    a.href = canvas.toDataURL("image/png")
    a.download = `${nombre}.png`
    a.click()
  }
  img.src = url
}

export function ActivoDetalle({
  activo,
  historial,
  qrSvg,
  qrUrl,
  areas,
  responsables,
}: {
  activo: Activo
  historial: EventoBitacora[]
  qrSvg: string
  qrUrl: string
  areas: string[]
  responsables: string[]
}) {
  const router = useRouter()
  const user = useCurrentUser()
  const editor = puedeEditar(user.rol)
  const [editOpen, setEditOpen] = useState(false)
  const [delOpen, setDelOpen] = useState(false)
  const f = folio(activo.id, activo.tipo)
  const specs = ESPECIFICACIONES[activo.tipo]
    .map((s) => ({ ...s, value: activo.especificaciones?.[s.key] }))
    .filter((s) => s.value)
  const garantiaVigente = activo.fecha_garantia ? activo.fecha_garantia.slice(0, 10) >= new Date().toISOString().slice(0, 10) : null

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}>
        <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground">
          <Link href={`/dashboard/inventario/${activo.tipo}`}>
            <ArrowLeft /> {TIPOS[activo.tipo].plural}
          </Link>
        </Button>
      </motion.div>

      {/* Encabezado */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl border bg-card p-6 shadow-sm"
      >
        <div aria-hidden className="absolute -right-20 -top-20 size-64 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center">
          <motion.div
            initial={{ scale: 0.5, rotate: -15, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 14 }}
            className="grid size-20 shrink-0 place-items-center rounded-3xl bg-gradient-to-br from-primary to-accent text-white shadow-xl shadow-primary/30"
          >
            <CategoriaIcon categoria={activo.categoria} className="size-9" />
          </motion.div>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(f)
                  toast.success(`Folio ${f} copiado`)
                }}
                className="group flex items-center gap-1.5 rounded-lg bg-muted px-2 py-0.5 font-mono text-sm transition hover:bg-primary hover:text-primary-foreground"
              >
                {f} <Copy className="size-3 opacity-50 group-hover:opacity-100" />
              </button>
              <EstadoBadge estado={activo.estado_equipo} />
              <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs">{TIPOS[activo.tipo].label}</span>
              {activo.categoria && <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs">{activo.categoria}</span>}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{activo.objeto}</h1>
            <p className="text-muted-foreground">{[activo.marca, activo.modelo].filter(Boolean).join(" · ") || "Sin marca ni modelo registrados"}</p>
          </div>
          {editor && (
            <div className="flex gap-2">
              <Button onClick={() => setEditOpen(true)}>
                <Pencil /> Editar
              </Button>
              <Button variant="outline" size="icon" onClick={() => setDelOpen(true)} className="text-destructive hover:bg-destructive hover:text-white" aria-label="Eliminar">
                <Trash2 />
              </Button>
            </div>
          )}
        </div>
      </motion.section>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Stagger className="space-y-6" delay={0.1}>
          <StaggerItem className="rounded-2xl border bg-card p-3 shadow-sm">
            <div className="grid sm:grid-cols-2">
              <Dato icon={User} label="Responsable" value={activo.responsable} />
              <Dato icon={Building2} label="Área" value={<Link href={`/dashboard/inventario/${activo.tipo}?area=${encodeURIComponent(activo.area)}`} className="hover:text-primary hover:underline">{activo.area}</Link>} />
              <Dato icon={MapPin} label="Ubicación" value={activo.ubicacion} />
              <Dato icon={Tag} label="No. de serie / código" value={activo.codigo_barras} mono />
              <Dato icon={Calendar} label="Fecha de adquisición" value={activo.fecha_adquisicion ? formatoFecha(activo.fecha_adquisicion) : null} />
              <Dato icon={DollarSign} label="Costo" value={activo.costo ? formatoMoneda(activo.costo) : null} />
              <Dato
                icon={ShieldCheck}
                label="Garantía"
                value={
                  <span className="flex flex-wrap items-center gap-2">
                    {activo.garantia || (activo.fecha_garantia ? "" : "—")}
                    {activo.fecha_garantia && (
                      <span className={cn("rounded-full px-2 py-0.5 text-xs", garantiaVigente ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-rose-500/15 text-rose-700 dark:text-rose-300")}>
                        {garantiaVigente ? "Vigente hasta" : "Venció el"} {formatoFecha(activo.fecha_garantia)}
                      </span>
                    )}
                  </span>
                }
              />
              <Dato icon={History} label="Registrado" value={`${new Date(activo.created_at).toLocaleDateString("es-MX", { dateStyle: "long" })}`} />
            </div>
          </StaggerItem>

          {(specs.length > 0 || activo.observaciones) && (
            <StaggerItem className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm">
              {specs.length > 0 && (
                <div>
                  <h2 className="mb-3 font-semibold">{activo.tipo === "tecnologico" ? "Especificaciones técnicas" : "Características"}</h2>
                  <dl className="grid gap-3 sm:grid-cols-2">
                    {specs.map((s) => (
                      <div key={s.key} className="rounded-xl bg-muted/50 px-3 py-2">
                        <dt className="text-xs text-muted-foreground">{s.label}</dt>
                        <dd className="font-medium">{s.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
              {activo.observaciones && (
                <div>
                  <h2 className="mb-2 font-semibold">Observaciones</h2>
                  <p className="whitespace-pre-wrap text-sm text-muted-foreground">{activo.observaciones}</p>
                </div>
              )}
            </StaggerItem>
          )}

          <StaggerItem>
            <Documentos activoId={activo.id} codigo={activo.codigo_barras ?? ""} editor={editor} />
          </StaggerItem>

          <StaggerItem className="rounded-2xl border bg-card p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 font-semibold">
              <History className="size-4 text-primary" /> Historial
            </h2>
            {historial.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin cambios registrados desde que se activó la bitácora.</p>
            ) : (
              <ol className="relative space-y-5 border-l pl-6">
                {historial.map((e, i) => {
                  const cambios =
                    e.accion === "editar" && e.detalle && typeof e.detalle === "object" && !("ids" in (e.detalle as object))
                      ? Object.entries(e.detalle as Record<string, { antes: unknown; despues: unknown }>)
                      : []
                  return (
                    <motion.li key={e.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.05 }} className="relative">
                      <span className={cn("absolute -left-[31px] top-1 size-3.5 rounded-full ring-4 ring-card", e.accion === "crear" ? "bg-emerald-500" : e.accion === "eliminar" ? "bg-rose-500" : "bg-sky-500")} />
                      <p className="text-sm">{e.descripcion}</p>
                      {cambios.length > 0 && (
                        <ul className="mt-1.5 space-y-0.5 text-xs text-muted-foreground">
                          {cambios.slice(0, 6).map(([k, v]) => (
                            <li key={k}>
                              <span className="font-medium text-foreground/80">{ETIQUETAS_CAMPO[k] ?? k}:</span>{" "}
                              <span className="line-through opacity-70">{valorLegible(k, v.antes)}</span> →{" "}
                              <span>{valorLegible(k, v.despues)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      <p className="mt-1 text-xs text-muted-foreground">
                        {e.usuario_email?.split("@")[0] ?? "sistema"} · {formatDistanceToNow(new Date(e.created_at), { addSuffix: true, locale: es })}
                      </p>
                    </motion.li>
                  )
                })}
              </ol>
            )}
          </StaggerItem>
        </Stagger>

        {/* QR */}
        <motion.aside
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 120 }}
          className="h-fit space-y-4 rounded-2xl border bg-card p-5 shadow-sm lg:sticky lg:top-20"
        >
          <h2 className="font-semibold">Etiqueta QR</h2>
          <div className="relative mx-auto w-fit overflow-hidden rounded-2xl border bg-white p-4">
            <div className="size-48 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: qrSvg }} />
            <div className="animate-scan pointer-events-none absolute inset-x-3 h-0.5 rounded-full bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_12px_2px] shadow-cyan-400/60" />
          </div>
          <p className="text-center font-mono text-sm">{f}</p>
          <p className="break-all text-center text-xs text-muted-foreground">{qrUrl}</p>
          <div className="grid gap-2">
            <Button asChild>
              <Link href={`/dashboard/etiquetas?ids=${activo.id}`}>
                <Printer /> Imprimir etiqueta
              </Link>
            </Button>
            <Button variant="outline" onClick={() => descargarPng(qrSvg, `qr-${f}`)}>
              <Download /> Descargar PNG
            </Button>
          </div>
        </motion.aside>
      </div>

      <ActivoFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        activo={activo}
        areas={areas}
        responsables={responsables}
        onSaved={() => router.refresh()}
      />
      <ConfirmDialog
        open={delOpen}
        onOpenChange={setDelOpen}
        title="¿Eliminar este activo?"
        description={`${f} · ${activo.objeto}. Esta acción no se puede deshacer.`}
        onConfirm={async () => {
          const r = await eliminarActivo(activo.id)
          if (!r.ok) {
            toast.error(r.error)
            return false
          }
          toast.success("Activo eliminado")
          router.replace(`/dashboard/inventario/${activo.tipo}`)
          router.refresh()
        }}
      />
    </div>
  )
}
