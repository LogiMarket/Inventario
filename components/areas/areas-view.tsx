"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AnimatePresence, motion } from "motion/react"
import { toast } from "sonner"
import { ArrowRight, Building2, Combine, Cpu, Armchair, MoreVertical, Pencil, Plus, Search, Trash2, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { AnimatedNumber, EmptyState, PageHeader } from "@/components/app/animated"
import { ConfirmDialog } from "@/components/app/confirm-dialog"
import { useCurrentUser } from "@/components/app/app-shell"
import { crearArea, editarArea, eliminarArea, fusionarAreas, type AreaResumen } from "@/app/actions/areas"

const GRADIENTES = [
  "from-sky-500 to-cyan-400",
  "from-violet-500 to-fuchsia-400",
  "from-emerald-500 to-teal-400",
  "from-amber-500 to-orange-400",
  "from-rose-500 to-pink-400",
  "from-indigo-500 to-blue-400",
]

export function AreasView({ areas }: { areas: AreaResumen[] }) {
  const router = useRouter()
  const user = useCurrentUser()
  const admin = user.rol === "admin"
  const [q, setQ] = useState("")
  const [form, setForm] = useState<{ id?: number; nombre: string; descripcion: string } | null>(null)
  const [borrar, setBorrar] = useState<AreaResumen | null>(null)
  const [fusion, setFusion] = useState<{ origen: string; destino: string } | null>(null)
  const [saving, setSaving] = useState(false)

  const filtradas = useMemo(
    () => areas.filter((a) => a.nombre.toLowerCase().includes(q.trim().toLowerCase())),
    [areas, q],
  )
  const max = Math.max(1, ...areas.map((a) => a.total))

  const guardar = async () => {
    if (!form) return
    setSaving(true)
    const r = form.id ? await editarArea(form.id, form.nombre, form.descripcion) : await crearArea(form.nombre, form.descripcion)
    setSaving(false)
    if (!r.ok) return toast.error(r.error)
    toast.success(form.id ? "Área actualizada" : "Área creada")
    setForm(null)
    router.refresh()
  }

  const fusionar = async () => {
    if (!fusion) return
    setSaving(true)
    const r = await fusionarAreas(Number(fusion.origen), Number(fusion.destino))
    setSaving(false)
    if (!r.ok) return toast.error(r.error)
    toast.success(`Áreas fusionadas · ${r.data.movidos} activos movidos`)
    setFusion(null)
    router.refresh()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Building2}
        title="Áreas"
        description={`${areas.length} áreas · ${areas.reduce((s, a) => s + a.total, 0)} activos asignados`}
        actions={
          admin && (
            <>
              <Button variant="outline" onClick={() => setFusion({ origen: "", destino: "" })}>
                <Combine /> Fusionar
              </Button>
              <Button onClick={() => setForm({ nombre: "", descripcion: "" })} className="bg-gradient-to-r from-primary to-accent">
                <Plus /> Nueva área
              </Button>
            </>
          )
        }
      />

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar área…" className="pl-9" />
      </div>

      {filtradas.length === 0 ? (
        <EmptyState icon={Building2} title="Sin áreas" description={q ? "Ninguna área coincide con la búsqueda." : "Crea la primera área."} />
      ) : (
        <motion.div layout className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence>
            {filtradas.map((a, i) => {
              const grad = GRADIENTES[a.id % GRADIENTES.length]
              const pctTec = a.total ? (a.tecnologico / a.total) * 100 : 0
              return (
                <motion.div
                  key={a.id}
                  layout
                  initial={{ opacity: 0, y: 20, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: Math.min(i * 0.03, 0.4), type: "spring", stiffness: 160, damping: 20 }}
                  whileHover={{ y: -5 }}
                  className="group relative overflow-hidden rounded-2xl border bg-card shadow-sm transition-shadow hover:shadow-xl"
                >
                  <div className={`h-1.5 bg-gradient-to-r ${grad}`} />
                  <div className={`absolute -right-12 -top-12 size-32 rounded-full bg-gradient-to-br ${grad} opacity-10 blur-2xl transition-opacity group-hover:opacity-25`} />
                  <div className="relative p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-3">
                        <motion.div whileHover={{ rotate: 10, scale: 1.1 }} className={`grid size-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${grad} text-white shadow-md`}>
                          <Building2 className="size-5" />
                        </motion.div>
                        <div className="min-w-0">
                          <h3 className="truncate font-semibold" title={a.nombre}>{a.nombre}</h3>
                          <p className="truncate text-xs text-muted-foreground">{a.descripcion || `${a.responsables} responsables`}</p>
                        </div>
                      </div>
                      {admin && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="size-8 shrink-0" aria-label="Opciones"><MoreVertical /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setForm({ id: a.id, nombre: a.nombre, descripcion: a.descripcion ?? "" })}><Pencil /> Editar</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setFusion({ origen: String(a.id), destino: "" })}><Combine /> Fusionar con…</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onClick={() => setBorrar(a)}><Trash2 /> Eliminar</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>

                    <div className="mt-5 flex items-end justify-between">
                      <div>
                        <p className="text-3xl font-semibold tracking-tight"><AnimatedNumber value={a.total} /></p>
                        <p className="text-xs text-muted-foreground">activos · {a.activos} en uso</p>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground"><Users className="size-3.5" /> {a.responsables}</div>
                    </div>

                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                      <motion.div className={`h-full rounded-full bg-gradient-to-r ${grad}`} initial={{ width: 0 }} animate={{ width: `${(a.total / max) * 100}%` }} transition={{ duration: 1, delay: 0.2 + i * 0.03, ease: [0.16, 1, 0.3, 1] }} />
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                      <Link href={`/dashboard/inventario/tecnologico?area=${encodeURIComponent(a.nombre)}`} className="flex items-center justify-between rounded-xl bg-sky-500/10 px-3 py-2 text-sky-700 transition hover:bg-sky-500/20 dark:text-sky-300">
                        <span className="flex items-center gap-1.5"><Cpu className="size-4" /> Tecnológico</span>
                        <span className="font-semibold tabular-nums">{a.tecnologico}</span>
                      </Link>
                      <Link href={`/dashboard/inventario/fisico?area=${encodeURIComponent(a.nombre)}`} className="flex items-center justify-between rounded-xl bg-amber-500/10 px-3 py-2 text-amber-700 transition hover:bg-amber-500/20 dark:text-amber-300">
                        <span className="flex items-center gap-1.5"><Armchair className="size-4" /> Físico</span>
                        <span className="font-semibold tabular-nums">{a.fisico}</span>
                      </Link>
                    </div>
                    {a.total > 0 && (
                      <p className="mt-3 text-xs text-muted-foreground">{Math.round(pctTec)}% tecnológico</p>
                    )}
                  </div>
                  <Link
                    href={`/dashboard/inventario/${a.fisico > a.tecnologico ? "fisico" : "tecnologico"}?area=${encodeURIComponent(a.nombre)}`}
                    className="flex items-center justify-between border-t px-5 py-3 text-sm text-muted-foreground transition hover:bg-muted/50 hover:text-primary"
                  >
                    Ver activos <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </motion.div>
      )}

      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{form?.id ? "Editar área" : "Nueva área"}</DialogTitle>
            <DialogDescription>{form?.id ? "Al renombrarla se actualizan todos sus activos." : "Las áreas organizan los activos por departamento o sede."}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Nombre</Label>
              <Input value={form?.nombre ?? ""} onChange={(e) => setForm((f) => f && { ...f, nombre: e.target.value })} autoFocus />
            </div>
            <div className="space-y-1.5">
              <Label>Descripción</Label>
              <Textarea rows={2} value={form?.descripcion ?? ""} onChange={(e) => setForm((f) => f && { ...f, descripcion: e.target.value })} placeholder="Opcional: sede, piso, responsable del área…" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setForm(null)}>Cancelar</Button>
            <Button onClick={guardar} disabled={saving || !form?.nombre.trim()}>Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!fusion} onOpenChange={(o) => !o && setFusion(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Fusionar áreas</DialogTitle>
            <DialogDescription>Todos los activos del área de origen pasan al área destino y el origen se elimina. Útil para unir duplicados como “Almacén” y “Almacen”.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Área de origen (se elimina)</Label>
              <Select value={fusion?.origen || undefined} onValueChange={(v) => setFusion((f) => f && { ...f, origen: v })}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Elige el área" /></SelectTrigger>
                <SelectContent>{areas.map((a) => <SelectItem key={a.id} value={String(a.id)}>{a.nombre} ({a.total})</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <motion.div animate={{ y: [0, 4, 0] }} transition={{ repeat: Infinity, duration: 1.6 }} className="flex justify-center text-muted-foreground">↓</motion.div>
            <div className="space-y-1.5">
              <Label>Área destino (se conserva)</Label>
              <Select value={fusion?.destino || undefined} onValueChange={(v) => setFusion((f) => f && { ...f, destino: v })}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Elige el área" /></SelectTrigger>
                <SelectContent>{areas.filter((a) => String(a.id) !== fusion?.origen).map((a) => <SelectItem key={a.id} value={String(a.id)}>{a.nombre} ({a.total})</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setFusion(null)}>Cancelar</Button>
            <Button onClick={fusionar} disabled={saving || !fusion?.origen || !fusion?.destino}><Combine /> Fusionar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!borrar}
        onOpenChange={(o) => !o && setBorrar(null)}
        title={`¿Eliminar el área ${borrar?.nombre}?`}
        description={borrar && borrar.total > 0 ? `Tiene ${borrar.total} activos: primero fusiónala con otra área.` : "El área no tiene activos asignados."}
        onConfirm={async () => {
          if (!borrar) return
          const r = await eliminarArea(borrar.id)
          if (!r.ok) {
            toast.error(r.error)
            return false
          }
          toast.success("Área eliminada")
          router.refresh()
        }}
      />
    </div>
  )
}
