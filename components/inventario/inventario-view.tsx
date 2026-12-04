"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AnimatePresence, LayoutGroup, motion } from "motion/react"
import { toast } from "sonner"
import {
  ArrowDownUp,
  Armchair,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Download,
  Eye,
  FilterX,
  LayoutGrid,
  List,
  MoreHorizontal,
  Pencil,
  Plus,
  QrCode,
  Search,
  SearchX,
  Trash2,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { EmptyState, PageHeader } from "@/components/app/animated"
import { CategoriaIcon, EstadoBadge } from "@/components/app/badges"
import { ConfirmDialog } from "@/components/app/confirm-dialog"
import { useCurrentUser } from "@/components/app/app-shell"
import { ActivoFormDialog } from "./activo-form-dialog"
import { actualizarMasivo, eliminarActivo, eliminarMasivo } from "@/app/actions/inventario"
import { ESTADOS, TIPOS, estadoInfo, folio, formatoFecha, puedeEditar, type Activo, type Tipo } from "@/lib/catalogos"
import { cn } from "@/lib/utils"

const PAGE_SIZE = 20
type Orden = "reciente" | "folio" | "objeto" | "responsable" | "area" | "estado"

function useDebounced<T>(value: T, ms = 200) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

function exportarCsv(rows: Activo[], tipo: Tipo) {
  const cols: [string, (a: Activo) => unknown][] = [
    ["Folio", (a) => folio(a.id, a.tipo)],
    ["Tipo", (a) => TIPOS[a.tipo].label],
    ["Categoría", (a) => a.categoria],
    ["Activo", (a) => a.objeto],
    ["Marca", (a) => a.marca],
    ["Modelo", (a) => a.modelo],
    ["Serie / código", (a) => a.codigo_barras],
    ["Responsable", (a) => a.responsable],
    ["Área", (a) => a.area],
    ["Ubicación", (a) => a.ubicacion],
    ["Estado", (a) => estadoInfo(a.estado_equipo).label],
    ["Garantía", (a) => a.garantia],
    ["Vence garantía", (a) => (a.fecha_garantia ? formatoFecha(a.fecha_garantia) : "")],
    ["Fecha adquisición", (a) => (a.fecha_adquisicion ? formatoFecha(a.fecha_adquisicion) : "")],
    ["Costo", (a) => a.costo],
    ["Observaciones", (a) => a.observaciones],
    ["Registrado", (a) => new Date(a.created_at).toLocaleDateString("es-MX")],
  ]
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`
  const csv = [cols.map(([h]) => esc(h)).join(","), ...rows.map((r) => cols.map(([, f]) => esc(f(r))).join(","))].join("\n")
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `inventario-${tipo}-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
  toast.success(`Exportados ${rows.length} activos`)
}

export function InventarioView({
  tipo,
  activos,
  areas,
  responsables,
  conteos,
  areaInicial,
  abrirNuevo,
}: {
  tipo: Tipo
  activos: Activo[]
  areas: string[]
  responsables: string[]
  conteos: Record<string, number>
  areaInicial?: string
  abrirNuevo?: boolean
}) {
  const router = useRouter()
  const user = useCurrentUser()
  const editor = puedeEditar(user.rol)

  const [busqueda, setBusqueda] = useState("")
  const q = useDebounced(busqueda.trim().toLowerCase())
  const [area, setArea] = useState(areaInicial && areas.includes(areaInicial) ? areaInicial : "all")
  const [estado, setEstado] = useState("all")
  const [responsable, setResponsable] = useState("all")
  const [categoria, setCategoria] = useState<string | null>(null)
  const [orden, setOrden] = useState<Orden>("reciente")
  const [desc, setDesc] = useState(true)
  const [vista, setVista] = useState<"tabla" | "tarjetas">("tabla")
  const [page, setPage] = useState(1)
  const [seleccion, setSeleccion] = useState<Set<number>>(new Set())

  const [formOpen, setFormOpen] = useState(!!abrirNuevo && editor)
  const [editando, setEditando] = useState<Activo | null>(null)
  const [eliminando, setEliminando] = useState<Activo | null>(null)
  const [eliminarSel, setEliminarSel] = useState(false)
  const [moverArea, setMoverArea] = useState(false)
  const [areaDestino, setAreaDestino] = useState("")

  useEffect(() => {
    try {
      const v = localStorage.getItem("inventario-vista")
      if (v === "tabla" || v === "tarjetas") return setVista(v)
    } catch {}
    // Sin preferencia guardada: tarjetas en pantallas pequeñas
    if (window.matchMedia("(max-width: 767px)").matches) setVista("tarjetas")
  }, [])
  const cambiarVista = (v: "tabla" | "tarjetas") => {
    setVista(v)
    try {
      localStorage.setItem("inventario-vista", v)
    } catch {}
  }

  // Quitar ?nuevo=1 de la URL tras abrir el formulario
  useEffect(() => {
    if (abrirNuevo) router.replace(`/dashboard/inventario/${tipo}`, { scroll: false })
  }, [abrirNuevo, router, tipo])

  const categorias = useMemo(() => {
    const m = new Map<string, number>()
    for (const a of activos) m.set(a.categoria ?? "Otros", (m.get(a.categoria ?? "Otros") ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [activos])

  const filtrados = useMemo(() => {
    let r = activos
    if (categoria) r = r.filter((a) => (a.categoria ?? "Otros") === categoria)
    if (area !== "all") r = r.filter((a) => a.area === area)
    if (estado !== "all") r = r.filter((a) => (a.estado_equipo ?? "") === estado)
    if (responsable !== "all") r = r.filter((a) => a.responsable === responsable)
    if (q) {
      r = r.filter((a) =>
        [folio(a.id, a.tipo), a.objeto, a.marca, a.modelo, a.codigo_barras, a.responsable, a.area, a.ubicacion, a.observaciones]
          .some((v) => v?.toLowerCase().includes(q)),
      )
    }
    const key: Record<Orden, (a: Activo) => string | number> = {
      reciente: (a) => new Date(a.created_at).getTime() * 1e4 + a.id,
      folio: (a) => a.id,
      objeto: (a) => a.objeto?.toLowerCase() ?? "",
      responsable: (a) => a.responsable.toLowerCase(),
      area: (a) => a.area.toLowerCase(),
      estado: (a) => estadoInfo(a.estado_equipo).label,
    }
    const k = key[orden]
    return [...r].sort((a, b) => {
      const x = k(a)
      const y = k(b)
      const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "es")
      return desc ? -c : c
    })
  }, [activos, categoria, area, estado, responsable, q, orden, desc])

  useEffect(() => setPage(1), [categoria, area, estado, responsable, q, orden, desc])

  const totalPages = Math.max(1, Math.ceil(filtrados.length / PAGE_SIZE))
  const current = Math.min(page, totalPages)
  const visibles = filtrados.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  const hayFiltros = !!(categoria || area !== "all" || estado !== "all" || responsable !== "all" || q)

  const limpiar = () => {
    setCategoria(null)
    setArea("all")
    setEstado("all")
    setResponsable("all")
    setBusqueda("")
  }

  const ordenarPor = (o: Orden) => {
    if (orden === o) setDesc((d) => !d)
    else {
      setOrden(o)
      setDesc(false)
    }
  }

  const toggle = (id: number) =>
    setSeleccion((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  const todosVisibles = visibles.length > 0 && visibles.every((a) => seleccion.has(a.id))
  const toggleVisibles = () =>
    setSeleccion((s) => {
      const n = new Set(s)
      if (todosVisibles) visibles.forEach((a) => n.delete(a.id))
      else visibles.forEach((a) => n.add(a.id))
      return n
    })

  const masivo = async (cambios: Parameters<typeof actualizarMasivo>[1], mensaje: string) => {
    const r = await actualizarMasivo([...seleccion], cambios)
    if (!r.ok) return toast.error(r.error)
    toast.success(`${mensaje}: ${r.data.actualizados} activos`)
    setSeleccion(new Set())
    router.refresh()
  }

  const TipoIcon = tipo === "tecnologico" ? Cpu : Armchair

  return (
    <div className="space-y-5 pb-24">
      <PageHeader
        icon={TipoIcon}
        title={TIPOS[tipo].plural}
        description={TIPOS[tipo].descripcion}
        actions={
          <>
            <Button variant="outline" onClick={() => exportarCsv(filtrados, tipo)} disabled={!filtrados.length}>
              <Download /> Exportar
            </Button>
            {editor && (
              <Button
                onClick={() => {
                  setEditando(null)
                  setFormOpen(true)
                }}
                className="bg-gradient-to-r from-primary to-accent shadow-md shadow-primary/25"
              >
                <Plus /> Nuevo activo
              </Button>
            )}
          </>
        }
      />

      {/* Tecnológico / Físico */}
      <div className="inline-flex rounded-2xl bg-muted p-1">
        {(["tecnologico", "fisico"] as Tipo[]).map((t) => {
          const Icon = t === "tecnologico" ? Cpu : Armchair
          return (
            <Link
              key={t}
              href={`/dashboard/inventario/${t}`}
              className={cn(
                "relative flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors",
                t === tipo ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t === tipo && (
                <motion.span layoutId="tipo-tab" className="absolute inset-0 rounded-xl bg-background shadow-sm" transition={{ type: "spring", stiffness: 400, damping: 32 }} />
              )}
              <Icon className="relative size-4" />
              <span className="relative">{TIPOS[t].label}</span>
              <span className="relative rounded-full bg-muted-foreground/10 px-2 text-xs tabular-nums">{conteos[t] ?? 0}</span>
            </Link>
          )
        })}
      </div>

      {/* Categorías */}
      {categorias.length > 1 && (
        <LayoutGroup>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
            {[["__todas", activos.length] as [string, number], ...categorias].map(([c, n], i) => {
              const active = c === "__todas" ? categoria === null : categoria === c
              return (
                <motion.button
                  key={c}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.025 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setCategoria(c === "__todas" ? null : c)}
                  className={cn(
                    "relative flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                    active ? "border-transparent text-white" : "bg-card hover:border-primary/40",
                  )}
                >
                  {active && (
                    <motion.span layoutId="cat-pill" className="absolute inset-0 rounded-full bg-gradient-to-r from-primary to-accent" transition={{ type: "spring", stiffness: 400, damping: 32 }} />
                  )}
                  {c !== "__todas" && <CategoriaIcon categoria={c} className="relative size-3.5" />}
                  <span className="relative">{c === "__todas" ? "Todas" : c}</span>
                  <span className={cn("relative text-xs tabular-nums", active ? "text-white/80" : "text-muted-foreground")}>{n}</span>
                </motion.button>
              )
            })}
          </div>
        </LayoutGroup>
      )}

      {/* Filtros */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex flex-col gap-3 rounded-2xl border bg-card p-3 shadow-sm lg:flex-row lg:items-center"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por folio, nombre, serie, responsable…" className="h-10 pl-9" />
          <AnimatePresence>
            {busqueda && (
              <motion.button initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} onClick={() => setBusqueda("")} className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-md hover:bg-muted" aria-label="Limpiar búsqueda">
                <X className="size-3.5" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex">
          <Select value={area} onValueChange={setArea}>
            <SelectTrigger className="h-10 w-full lg:w-44"><SelectValue placeholder="Área" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las áreas</SelectItem>
              {areas.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={estado} onValueChange={setEstado}>
            <SelectTrigger className="h-10 w-full lg:w-40"><SelectValue placeholder="Estado" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los estados</SelectItem>
              {ESTADOS.map((e) => <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={responsable} onValueChange={setResponsable}>
            <SelectTrigger className="col-span-2 h-10 w-full sm:col-span-1 lg:w-48"><SelectValue placeholder="Responsable" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los responsables</SelectItem>
              {[...new Set(activos.map((a) => a.responsable))].sort().map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <AnimatePresence>
            {hayFiltros && (
              <motion.div initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: "auto" }} exit={{ opacity: 0, width: 0 }} className="overflow-hidden">
                <Button variant="ghost" size="sm" onClick={limpiar} className="whitespace-nowrap">
                  <FilterX /> Limpiar
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="flex rounded-lg border p-0.5">
            {(["tabla", "tarjetas"] as const).map((v) => (
              <button key={v} onClick={() => cambiarVista(v)} className={cn("relative grid size-8 place-items-center rounded-md", vista === v ? "text-primary-foreground" : "text-muted-foreground")} aria-label={v === "tabla" ? "Vista de tabla" : "Vista de tarjetas"}>
                {vista === v && <motion.span layoutId="vista" className="absolute inset-0 rounded-md bg-primary" transition={{ type: "spring", stiffness: 400, damping: 30 }} />}
                {v === "tabla" ? <List className="relative size-4" /> : <LayoutGrid className="relative size-4" />}
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <motion.span key={filtrados.length} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }}>
          {filtrados.length === activos.length ? `${activos.length} activos` : `${filtrados.length} de ${activos.length} activos`}
        </motion.span>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm"><ArrowDownUp /> Ordenar</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {([["reciente", "Más recientes"], ["folio", "Folio"], ["objeto", "Nombre"], ["responsable", "Responsable"], ["area", "Área"], ["estado", "Estado"]] as [Orden, string][]).map(([o, l]) => (
              <DropdownMenuItem key={o} onClick={() => ordenarPor(o)}>
                {l} {orden === o && <span className="ml-auto text-xs text-muted-foreground">{desc ? "↓" : "↑"}</span>}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Resultados */}
      {filtrados.length === 0 ? (
        <EmptyState
          icon={hayFiltros ? SearchX : TipoIcon}
          title={hayFiltros ? "Sin coincidencias" : "Aún no hay activos aquí"}
          description={hayFiltros ? "Prueba con otros filtros o limpia la búsqueda." : `Registra el primer activo ${TIPOS[tipo].label.toLowerCase()}.`}
          action={hayFiltros ? <Button variant="outline" onClick={limpiar}>Limpiar filtros</Button> : editor ? <Button onClick={() => setFormOpen(true)}><Plus /> Nuevo activo</Button> : undefined}
        />
      ) : vista === "tabla" ? (
        <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="w-10 px-4 py-3"><Checkbox checked={todosVisibles} onCheckedChange={toggleVisibles} aria-label="Seleccionar página" /></th>
                  {([["folio", "Folio"], ["objeto", "Activo"], ["responsable", "Responsable"], ["area", "Área"], ["estado", "Estado"]] as [Orden, string][]).map(([o, l]) => (
                    <th key={o} className="px-3 py-3 font-medium">
                      <button onClick={() => ordenarPor(o)} className="flex items-center gap-1 hover:text-foreground">
                        {l} {orden === o && <motion.span initial={{ rotate: 0 }} animate={{ rotate: desc ? 180 : 0 }}>↑</motion.span>}
                      </button>
                    </th>
                  ))}
                  <th className="hidden px-3 py-3 font-medium 2xl:table-cell">Serie</th>
                  <th className="hidden px-3 py-3 font-medium xl:table-cell">Garantía</th>
                  <th className="w-12 px-3 py-3" />
                </tr>
              </thead>
              <AnimatePresence mode="wait">
                <motion.tbody key={`${current}-${orden}-${desc}`} initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.02 } } }}>
                  {visibles.map((a) => {
                    const sel = seleccion.has(a.id)
                    return (
                      <motion.tr
                        key={a.id}
                        variants={{ hidden: { opacity: 0, x: -8 }, show: { opacity: 1, x: 0 } }}
                        onClick={() => router.push(`/dashboard/activo/${a.id}`)}
                        className={cn("group cursor-pointer border-b transition-colors last:border-0 hover:bg-muted/50", sel && "bg-primary/5 hover:bg-primary/10")}
                      >
                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          <Checkbox checked={sel} onCheckedChange={() => toggle(a.id)} aria-label={`Seleccionar ${folio(a.id, a.tipo)}`} />
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 font-mono text-xs text-muted-foreground">{folio(a.id, a.tipo)}</td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-3">
                            <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-transform group-hover:scale-110 group-hover:rotate-3">
                              <CategoriaIcon categoria={a.categoria} className="size-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="max-w-[260px] truncate font-medium">{a.objeto}</p>
                              <p className="max-w-[260px] truncate text-xs text-muted-foreground">{[a.marca, a.modelo].filter(Boolean).join(" · ") || a.categoria}</p>
                            </div>
                          </div>
                        </td>
                        <td className="max-w-[200px] truncate px-3 py-3">{a.responsable}</td>
                        <td className="px-3 py-3">
                          <span className="inline-flex max-w-[160px] truncate rounded-full bg-secondary px-2.5 py-0.5 text-xs">{a.area}</span>
                        </td>
                        <td className="px-3 py-3"><EstadoBadge estado={a.estado_equipo} /></td>
                        <td className="hidden max-w-[160px] truncate px-3 py-3 font-mono text-xs 2xl:table-cell">{a.codigo_barras}</td>
                        <td className="hidden whitespace-nowrap px-3 py-3 text-xs xl:table-cell">{a.fecha_garantia ? formatoFecha(a.fecha_garantia) : a.garantia || "—"}</td>
                        <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                          <RowMenu activo={a} editor={editor} onEdit={() => { setEditando(a); setFormOpen(true) }} onDelete={() => setEliminando(a)} />
                        </td>
                      </motion.tr>
                    )
                  })}
                </motion.tbody>
              </AnimatePresence>
            </table>
          </div>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div key={current} initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.03 } } }} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {visibles.map((a) => {
              const sel = seleccion.has(a.id)
              return (
                <motion.div
                  key={a.id}
                  variants={{ hidden: { opacity: 0, y: 16, scale: 0.97 }, show: { opacity: 1, y: 0, scale: 1 } }}
                  whileHover={{ y: -4 }}
                  className={cn("group relative overflow-hidden rounded-2xl border bg-card p-4 shadow-sm transition-shadow hover:shadow-lg", sel && "ring-2 ring-primary")}
                >
                  <div className="absolute -right-8 -top-8 size-24 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 blur-2xl transition-opacity group-hover:opacity-100 sm:opacity-0" />
                  <div className="relative flex items-start justify-between gap-2">
                    <div className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-primary to-accent text-white shadow-md">
                      <CategoriaIcon categoria={a.categoria} className="size-5" />
                    </div>
                    <div className="flex items-center gap-1">
                      <Checkbox checked={sel} onCheckedChange={() => toggle(a.id)} aria-label={`Seleccionar ${folio(a.id, a.tipo)}`} />
                      <RowMenu activo={a} editor={editor} onEdit={() => { setEditando(a); setFormOpen(true) }} onDelete={() => setEliminando(a)} />
                    </div>
                  </div>
                  <Link href={`/dashboard/activo/${a.id}`} className="relative mt-3 block space-y-1">
                    <p className="font-mono text-xs text-muted-foreground">{folio(a.id, a.tipo)}</p>
                    <p className="line-clamp-1 font-medium">{a.objeto}</p>
                    <p className="line-clamp-1 text-sm text-muted-foreground">{a.responsable}</p>
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <EstadoBadge estado={a.estado_equipo} />
                      <span className="truncate rounded-full bg-secondary px-2.5 py-0.5 text-xs">{a.area}</span>
                    </div>
                  </Link>
                </motion.div>
              )
            })}
          </motion.div>
        </AnimatePresence>
      )}

      {/* Paginación */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setPage(current - 1)} disabled={current === 1} aria-label="Anterior"><ChevronLeft /></Button>
          <span className="min-w-28 text-center text-sm tabular-nums text-muted-foreground">Página {current} de {totalPages}</span>
          <Button variant="outline" size="icon" onClick={() => setPage(current + 1)} disabled={current === totalPages} aria-label="Siguiente"><ChevronRight /></Button>
        </div>
      )}

      {/* Barra de selección */}
      <AnimatePresence>
        {seleccion.size > 0 && (
          <motion.div
            initial={{ y: 100, opacity: 0, x: "-50%" }}
            animate={{ y: 0, opacity: 1, x: "-50%" }}
            exit={{ y: 100, opacity: 0, x: "-50%" }}
            transition={{ type: "spring", stiffness: 300, damping: 28 }}
            className="fixed bottom-5 left-1/2 z-40 flex max-w-[calc(100vw-2rem)] items-center gap-1 rounded-2xl border bg-popover/95 p-2 shadow-2xl backdrop-blur-xl print:hidden"
          >
            <span className="flex items-center gap-2 px-3 text-sm font-medium">
              <motion.span key={seleccion.size} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className="grid min-w-6 place-items-center rounded-full bg-primary px-1.5 text-xs text-primary-foreground">
                {seleccion.size}
              </motion.span>
              <span className="hidden sm:inline">seleccionados</span>
            </span>
            <Button size="sm" variant="ghost" asChild>
              <Link href={`/dashboard/etiquetas?ids=${[...seleccion].join(",")}`}><QrCode /> <span className="hidden sm:inline">Etiquetas</span></Link>
            </Button>
            {editor && (
              <>
                <Button size="sm" variant="ghost" onClick={() => { setAreaDestino(""); setMoverArea(true) }}>Área</Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><Button size="sm" variant="ghost">Más</Button></DropdownMenuTrigger>
                  <DropdownMenuContent align="center" side="top">
                    <DropdownMenuSub>
                      <DropdownMenuSubTrigger>Cambiar estado</DropdownMenuSubTrigger>
                      <DropdownMenuSubContent>
                        {ESTADOS.map((e) => <DropdownMenuItem key={e.value} onClick={() => masivo({ estado_equipo: e.value }, `Estado: ${e.label}`)}>{e.label}</DropdownMenuItem>)}
                      </DropdownMenuSubContent>
                    </DropdownMenuSub>
                    <DropdownMenuItem onClick={() => masivo({ tipo: tipo === "tecnologico" ? "fisico" : "tecnologico" }, "Movidos")}>
                      {tipo === "tecnologico" ? <Armchair /> : <Cpu />} Mover a {tipo === "tecnologico" ? "físico" : "tecnológico"}
                    </DropdownMenuItem>
                    {user.rol === "admin" && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onClick={() => setEliminarSel(true)}><Trash2 /> Eliminar</DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            )}
            <Button size="icon" variant="ghost" className="size-8" onClick={() => setSeleccion(new Set())} aria-label="Quitar selección"><X /></Button>
          </motion.div>
        )}
      </AnimatePresence>

      <ActivoFormDialog
        open={formOpen}
        onOpenChange={(o) => { setFormOpen(o); if (!o) setEditando(null) }}
        activo={editando}
        tipoInicial={tipo}
        areaInicial={area !== "all" ? area : undefined}
        areas={areas}
        responsables={responsables}
        onSaved={() => router.refresh()}
      />

      <ConfirmDialog
        open={!!eliminando}
        onOpenChange={(o) => !o && setEliminando(null)}
        title="¿Eliminar este activo?"
        description={eliminando && (
          <div className="space-y-2">
            <p>Esta acción no se puede deshacer.</p>
            <div className="rounded-lg bg-muted p-3 text-foreground">
              <p className="font-medium">{eliminando.objeto}</p>
              <p className="text-sm text-muted-foreground">{folio(eliminando.id, eliminando.tipo)} · {eliminando.responsable}</p>
            </div>
          </div>
        )}
        onConfirm={async () => {
          if (!eliminando) return
          const r = await eliminarActivo(eliminando.id)
          if (!r.ok) { toast.error(r.error); return false }
          toast.success("Activo eliminado")
          router.refresh()
        }}
      />

      <ConfirmDialog
        open={eliminarSel}
        onOpenChange={setEliminarSel}
        title={`¿Eliminar ${seleccion.size} activos?`}
        description="Se eliminarán de forma permanente. Quedará registro en la bitácora."
        confirmLabel={`Eliminar ${seleccion.size}`}
        onConfirm={async () => {
          const r = await eliminarMasivo([...seleccion])
          if (!r.ok) { toast.error(r.error); return false }
          toast.success(`${r.data.eliminados} activos eliminados`)
          setSeleccion(new Set())
          router.refresh()
        }}
      />

      <Dialog open={moverArea} onOpenChange={setMoverArea}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cambiar área</DialogTitle>
            <DialogDescription>Mover {seleccion.size} activos a otra área.</DialogDescription>
          </DialogHeader>
          <Input list="areas-masivo" value={areaDestino} onChange={(e) => setAreaDestino(e.target.value)} placeholder="Escribe o elige un área" autoFocus />
          <datalist id="areas-masivo">{areas.map((a) => <option key={a} value={a} />)}</datalist>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setMoverArea(false)}>Cancelar</Button>
            <Button disabled={!areaDestino.trim()} onClick={async () => { setMoverArea(false); await masivo({ area: areaDestino.trim() }, `Movidos a ${areaDestino.trim()}`) }}>Mover</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function RowMenu({ activo, editor, onEdit, onDelete }: { activo: Activo; editor: boolean; onEdit: () => void; onDelete: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8 opacity-60 transition-opacity group-hover:opacity-100" aria-label="Acciones">
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel className="font-mono text-xs text-muted-foreground">{folio(activo.id, activo.tipo)}</DropdownMenuLabel>
        <DropdownMenuItem asChild><Link href={`/dashboard/activo/${activo.id}`}><Eye /> Ver ficha</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link href={`/dashboard/etiquetas?ids=${activo.id}`}><QrCode /> Etiqueta QR</Link></DropdownMenuItem>
        {editor && (
          <>
            <DropdownMenuItem onClick={onEdit}><Pencil /> Editar</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={onDelete}><Trash2 /> Eliminar</DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
