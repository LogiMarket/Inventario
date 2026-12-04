"use client"

import { useEffect, useMemo, useState } from "react"
import Image from "next/image"
import { AnimatePresence, motion } from "motion/react"
import QRCode from "qrcode"
import { CheckSquare, Printer, QrCode, Search, Square, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { EmptyState, PageHeader } from "@/components/app/animated"
import { CategoriaIcon } from "@/components/app/badges"
import type { ActivoLigero } from "@/app/actions/inventario"
import { TIPOS, folio } from "@/lib/catalogos"
import { cn } from "@/lib/utils"

type Tamano = "chica" | "mediana" | "grande"
const TAMANOS: Record<Tamano, { label: string; w: number; h: number; qr: number }> = {
  chica: { label: "Chica · 40 × 25 mm", w: 40, h: 25, qr: 19 },
  mediana: { label: "Mediana · 60 × 35 mm", w: 60, h: 35, qr: 27 },
  grande: { label: "Grande · 80 × 50 mm", w: 80, h: 50, qr: 38 },
}

function Etiqueta({ a, svg, tamano }: { a: ActivoLigero; svg?: string; tamano: Tamano }) {
  const t = TAMANOS[tamano]
  return (
    <div
      className="flex shrink-0 items-center gap-[2mm] overflow-hidden rounded-[1.5mm] border border-dashed border-slate-300 bg-white p-[2mm] text-slate-900 [break-inside:avoid]"
      style={{ width: `${t.w}mm`, height: `${t.h}mm` }}
    >
      <div className="shrink-0 [&_svg]:size-full" style={{ width: `${t.qr}mm`, height: `${t.qr}mm` }} dangerouslySetInnerHTML={{ __html: svg ?? "" }} />
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-[0.8mm] leading-tight">
        {tamano === "grande" && (
          <Image src="/logimarket-logo.png" alt="Logimarket" width={120} height={25} className="mb-[1mm] h-[5mm] w-auto self-start" />
        )}
        <p className={cn("font-mono font-bold", tamano === "chica" ? "text-[7pt]" : "text-[9pt]")}>{folio(a.id, a.tipo)}</p>
        {tamano !== "chica" && <p className="line-clamp-2 text-[7pt] font-medium">{a.objeto}</p>}
        {tamano === "grande" && <p className="truncate text-[6.5pt] text-slate-600">{a.responsable}</p>}
        <p className={cn("truncate text-slate-600", tamano === "chica" ? "text-[5.5pt]" : "text-[6.5pt]")}>{a.area}</p>
      </div>
    </div>
  )
}

export function EtiquetasView({ activos, base, iniciales }: { activos: ActivoLigero[]; base: string; iniciales: number[] }) {
  const porId = useMemo(() => new Map(activos.map((a) => [a.id, a])), [activos])
  const [sel, setSel] = useState<number[]>(() => iniciales.filter((id) => porId.has(id)))
  const [q, setQ] = useState("")
  const [area, setArea] = useState("all")
  const [tipo, setTipo] = useState("all")
  const [tamano, setTamano] = useState<Tamano>("mediana")
  const [qrs, setQrs] = useState<Record<number, string>>({})

  useEffect(() => {
    try {
      const t = localStorage.getItem("etiqueta-tamano")
      if (t === "chica" || t === "mediana" || t === "grande") setTamano(t)
    } catch {}
  }, [])

  // Generar los QR que falten
  useEffect(() => {
    const faltan = sel.filter((id) => !qrs[id])
    if (!faltan.length) return
    let cancel = false
    Promise.all(
      faltan.map(async (id) => [id, await QRCode.toString(`${base}/a/${id}`, { type: "svg", errorCorrectionLevel: "M", margin: 0 })] as const),
    ).then((pares) => {
      if (!cancel) setQrs((m) => ({ ...m, ...Object.fromEntries(pares) }))
    })
    return () => {
      cancel = true
    }
  }, [sel, qrs, base])

  const areas = useMemo(() => [...new Set(activos.map((a) => a.area))].sort(), [activos])
  const filtrados = useMemo(() => {
    const t = q.trim().toLowerCase()
    return activos.filter(
      (a) =>
        (area === "all" || a.area === area) &&
        (tipo === "all" || a.tipo === tipo) &&
        (!t || [folio(a.id, a.tipo), a.objeto, a.responsable, a.codigo_barras, a.area].some((v) => v?.toLowerCase().includes(t))),
    )
  }, [activos, q, area, tipo])

  const selSet = new Set(sel)
  const toggle = (id: number) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const todos = filtrados.length > 0 && filtrados.every((a) => selSet.has(a.id))
  const toggleTodos = () =>
    setSel((s) => (todos ? s.filter((id) => !filtrados.some((a) => a.id === id)) : [...new Set([...s, ...filtrados.map((a) => a.id)])]))

  const seleccionados = sel.map((id) => porId.get(id)).filter(Boolean) as ActivoLigero[]

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <PageHeader
          icon={QrCode}
          title="Etiquetas QR"
          description="Selecciona activos, elige el tamaño e imprime. Al escanear la etiqueta se abre la ficha del activo."
          actions={
            <Button onClick={() => window.print()} disabled={!seleccionados.length} className="bg-gradient-to-r from-primary to-accent">
              <Printer /> Imprimir {seleccionados.length > 0 && `(${seleccionados.length})`}
            </Button>
          }
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[380px_1fr] print:block">
        {/* Selector */}
        <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} className="flex h-fit flex-col rounded-2xl border bg-card shadow-sm print:hidden lg:sticky lg:top-20 lg:max-h-[calc(100dvh-7rem)]">
          <div className="space-y-2 border-b p-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar activo…" className="pl-9" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Select value={tipo} onValueChange={setTipo}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los tipos</SelectItem>
                  <SelectItem value="tecnologico">{TIPOS.tecnologico.label}</SelectItem>
                  <SelectItem value="fisico">{TIPOS.fisico.label}</SelectItem>
                </SelectContent>
              </Select>
              <Select value={area} onValueChange={setArea}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Área" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las áreas</SelectItem>
                  {areas.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between text-sm">
              <button onClick={toggleTodos} className="flex items-center gap-2 text-primary hover:underline">
                {todos ? <CheckSquare className="size-4" /> : <Square className="size-4" />}
                {todos ? "Quitar" : "Seleccionar"} {filtrados.length}
              </button>
              {sel.length > 0 && (
                <button onClick={() => setSel([])} className="flex items-center gap-1 text-muted-foreground hover:text-destructive">
                  <Trash2 className="size-3.5" /> Vaciar
                </button>
              )}
            </div>
          </div>
          <ul className="max-h-[50vh] overflow-y-auto p-1.5 lg:max-h-none lg:flex-1">
            {filtrados.slice(0, 300).map((a) => (
              <li key={a.id}>
                <label className={cn("flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-muted", selSet.has(a.id) && "bg-primary/5")}>
                  <Checkbox checked={selSet.has(a.id)} onCheckedChange={() => toggle(a.id)} />
                  <CategoriaIcon categoria={a.categoria} className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{a.objeto}</span>
                    <span className="block truncate text-xs text-muted-foreground">{folio(a.id, a.tipo)} · {a.responsable}</span>
                  </span>
                </label>
              </li>
            ))}
            {filtrados.length > 300 && <li className="p-3 text-center text-xs text-muted-foreground">Mostrando 300 de {filtrados.length}. Usa los filtros o “Seleccionar” para incluirlos todos.</li>}
          </ul>
        </motion.div>

        {/* Vista previa */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <div className="inline-flex rounded-xl bg-muted p-1">
              {(Object.keys(TAMANOS) as Tamano[]).map((t) => (
                <button
                  key={t}
                  onClick={() => {
                    setTamano(t)
                    try { localStorage.setItem("etiqueta-tamano", t) } catch {}
                  }}
                  className={cn("relative rounded-lg px-3 py-1.5 text-sm capitalize", tamano === t ? "text-foreground" : "text-muted-foreground")}
                >
                  {tamano === t && <motion.span layoutId="tamano" className="absolute inset-0 rounded-lg bg-background shadow-sm" transition={{ type: "spring", stiffness: 400, damping: 30 }} />}
                  <span className="relative">{t}</span>
                </button>
              ))}
            </div>
            <span className="text-sm text-muted-foreground">{TAMANOS[tamano].label}</span>
          </div>

          {seleccionados.length === 0 ? (
            <div className="print:hidden">
              <EmptyState icon={QrCode} title="Sin etiquetas" description="Selecciona activos en la lista de la izquierda para generar sus etiquetas QR." />
            </div>
          ) : (
            <div className="rounded-2xl border bg-slate-100 p-4 dark:bg-slate-900 print:border-0 print:bg-white print:p-0">
              <div className="flex flex-wrap gap-[2mm]">
                <AnimatePresence initial={false}>
                  {seleccionados.map((a) => (
                    <motion.div key={a.id} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={{ type: "spring", stiffness: 260, damping: 22 }}>
                      <Etiqueta a={a} svg={qrs[a.id]} tamano={tamano} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
