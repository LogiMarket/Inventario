"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { toast } from "sonner"
import { Armchair, Cpu, Loader2, Save } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { actualizarActivo, crearActivo, type ActivoInput } from "@/app/actions/inventario"
import { CATEGORIAS, ESPECIFICACIONES, ESTADOS, TIPOS, folio, type Activo, type Tipo } from "@/lib/catalogos"
import { cn } from "@/lib/utils"

type FormState = Omit<ActivoInput, "especificaciones" | "costo"> & {
  costo: string
  especificaciones: Record<string, string>
}

function vacio(tipo: Tipo, area?: string): FormState {
  return {
    tipo,
    categoria: "",
    responsable: "",
    area: area ?? "",
    objeto: "",
    marca: "",
    modelo: "",
    codigo_barras: "",
    ubicacion: "",
    estado_equipo: "activo",
    garantia: "",
    fecha_garantia: "",
    fecha_adquisicion: "",
    costo: "",
    observaciones: "",
    especificaciones: {},
  }
}

function desdeActivo(a: Activo): FormState {
  return {
    tipo: a.tipo,
    categoria: a.categoria ?? "",
    responsable: a.responsable ?? "",
    area: a.area ?? "",
    objeto: a.objeto ?? "",
    marca: a.marca ?? "",
    modelo: a.modelo ?? "",
    codigo_barras: a.codigo_barras ?? "",
    ubicacion: a.ubicacion ?? "",
    estado_equipo: a.estado_equipo ?? "",
    garantia: a.garantia ?? "",
    fecha_garantia: a.fecha_garantia?.slice(0, 10) ?? "",
    fecha_adquisicion: a.fecha_adquisicion?.slice(0, 10) ?? "",
    costo: a.costo ?? "",
    observaciones: a.observaciones ?? "",
    especificaciones: { ...(a.especificaciones ?? {}) },
  }
}

function Section({ title, children, delay = 0 }: { title: string; children: React.ReactNode; delay?: number }) {
  return (
    <motion.fieldset
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, type: "spring", stiffness: 160, damping: 20 }}
      className="space-y-3"
    >
      <legend className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</legend>
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
    </motion.fieldset>
  )
}

function Field({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label className="text-sm">{label}</Label>
      {children}
    </div>
  )
}

export function ActivoFormDialog({
  open,
  onOpenChange,
  activo,
  tipoInicial = "tecnologico",
  areaInicial,
  areas,
  responsables,
  onSaved,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  activo?: Activo | null
  tipoInicial?: Tipo
  areaInicial?: string
  areas: string[]
  responsables: string[]
  onSaved?: (id: number) => void
}) {
  const [form, setForm] = useState<FormState>(() => (activo ? desdeActivo(activo) : vacio(tipoInicial, areaInicial)))
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) setForm(activo ? desdeActivo(activo) : vacio(tipoInicial, areaInicial))
  }, [open, activo, tipoInicial, areaInicial])

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }))
  const setSpec = (k: string, v: string) => setForm((f) => ({ ...f, especificaciones: { ...f.especificaciones, [k]: v } }))
  const tipo = form.tipo as Tipo

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    const payload: ActivoInput = { ...form, costo: form.costo }
    const result = activo ? await actualizarActivo(activo.id, payload) : await crearActivo(payload)
    setSaving(false)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    const id = activo ? activo.id : (result.data as { id: number }).id
    toast.success(activo ? "Cambios guardados" : `Activo ${folio(id, tipo)} creado`, {
      description: form.objeto ?? undefined,
    })
    onOpenChange(false)
    onSaved?.(id)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="border-b bg-gradient-to-r from-primary/10 via-transparent to-accent/10 px-6 py-5">
          <DialogTitle className="text-xl">{activo ? `Editar ${folio(activo.id, activo.tipo)}` : "Nuevo activo"}</DialogTitle>
          <DialogDescription>{activo ? "Actualiza la información del activo." : "Registra un activo en el inventario."}</DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="flex max-h-[calc(92dvh-88px)] flex-col">
          <div className="space-y-6 overflow-y-auto px-6 py-5">
            {/* Tipo */}
            <div className="grid grid-cols-2 gap-2 rounded-2xl bg-muted p-1.5">
              {(["tecnologico", "fisico"] as Tipo[]).map((t) => {
                const Icon = t === "tecnologico" ? Cpu : Armchair
                const active = tipo === t
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      set("tipo", t)
                      if (!CATEGORIAS[t].includes(form.categoria ?? "")) set("categoria", "")
                    }}
                    className={cn(
                      "relative flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                      active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="tipo-form"
                        className="absolute inset-0 rounded-xl bg-background shadow-sm"
                        transition={{ type: "spring", stiffness: 400, damping: 30 }}
                      />
                    )}
                    <Icon className="relative size-4" />
                    <span className="relative">{TIPOS[t].label}</span>
                  </button>
                )
              })}
            </div>

            <Section title="Identificación">
              <Field label="Nombre del activo *" className="sm:col-span-2">
                <Input value={form.objeto ?? ""} onChange={(e) => set("objeto", e.target.value)} placeholder={tipo === "tecnologico" ? "Laptop Lenovo ThinkPad" : "Escritorio ejecutivo"} required autoFocus />
              </Field>
              <Field label="Categoría">
                <Select value={form.categoria || undefined} onValueChange={(v) => set("categoria", v)}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Selecciona" /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIAS[tipo].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Estado">
                <Select value={form.estado_equipo || undefined} onValueChange={(v) => set("estado_equipo", v)}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Selecciona" /></SelectTrigger>
                  <SelectContent>
                    {ESTADOS.map((e) => <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Marca">
                <Input value={form.marca ?? ""} onChange={(e) => set("marca", e.target.value)} placeholder="Lenovo" />
              </Field>
              <Field label="Modelo">
                <Input value={form.modelo ?? ""} onChange={(e) => set("modelo", e.target.value)} placeholder="ThinkPad E14" />
              </Field>
              <Field label="No. de serie / código de barras" className="sm:col-span-2">
                <Input value={form.codigo_barras ?? ""} onChange={(e) => set("codigo_barras", e.target.value)} className="font-mono" placeholder="PF3TNHV0" />
              </Field>
            </Section>

            <Section title="Asignación" delay={0.05}>
              <Field label="Área *">
                <Input list="lista-areas" value={form.area} onChange={(e) => set("area", e.target.value)} placeholder="Escribe o elige un área" required />
                <datalist id="lista-areas">{areas.map((a) => <option key={a} value={a} />)}</datalist>
              </Field>
              <Field label="Responsable *">
                <Input list="lista-responsables" value={form.responsable} onChange={(e) => set("responsable", e.target.value)} placeholder="Nombre de la persona" required />
                <datalist id="lista-responsables">{responsables.map((r) => <option key={r} value={r} />)}</datalist>
              </Field>
              <Field label="Ubicación" className="sm:col-span-2">
                <Input value={form.ubicacion ?? ""} onChange={(e) => set("ubicacion", e.target.value)} placeholder="Oficina CDMX · Piso 2 · Escritorio 14" />
              </Field>
            </Section>

            <Section title="Compra y garantía" delay={0.1}>
              <Field label="Fecha de adquisición">
                <Input type="date" value={form.fecha_adquisicion ?? ""} onChange={(e) => set("fecha_adquisicion", e.target.value)} />
              </Field>
              <Field label="Costo (MXN)">
                <Input type="number" min="0" step="0.01" value={form.costo} onChange={(e) => set("costo", e.target.value)} placeholder="0.00" />
              </Field>
              <Field label="Garantía">
                <Input value={form.garantia ?? ""} onChange={(e) => set("garantia", e.target.value)} placeholder="12 meses" />
              </Field>
              <Field label="Vence la garantía">
                <Input type="date" value={form.fecha_garantia ?? ""} onChange={(e) => set("fecha_garantia", e.target.value)} />
              </Field>
            </Section>

            <AnimatePresence mode="wait">
              <motion.div
                key={tipo}
                initial={{ opacity: 0, x: tipo === "fisico" ? 24 : -24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: tipo === "fisico" ? -24 : 24 }}
                transition={{ duration: 0.2 }}
              >
                <Section title={tipo === "tecnologico" ? "Especificaciones técnicas" : "Características"}>
                  {ESPECIFICACIONES[tipo].map((s) => (
                    <Field key={s.key} label={s.label}>
                      <Input value={form.especificaciones[s.key] ?? ""} onChange={(e) => setSpec(s.key, e.target.value)} placeholder={s.placeholder} />
                    </Field>
                  ))}
                </Section>
              </motion.div>
            </AnimatePresence>

            <Section title="Notas" delay={0.15}>
              <Field label="Observaciones" className="sm:col-span-2">
                <Textarea rows={3} value={form.observaciones ?? ""} onChange={(e) => set("observaciones", e.target.value)} placeholder="Accesorios incluidos, estado físico, etiqueta interna…" />
              </Field>
            </Section>
          </div>

          <DialogFooter className="border-t bg-muted/30 px-6 py-4">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving} className="min-w-32">
              {saving ? <Loader2 className="animate-spin" /> : <Save />}
              {activo ? "Guardar cambios" : "Crear activo"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
