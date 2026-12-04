"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Armchair, Building2, Cpu, LayoutDashboard, Loader2, QrCode } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"

import { listarActivosLigero, type ActivoLigero } from "@/app/actions/inventario"
import { folio } from "@/lib/catalogos"
import { CategoriaIcon } from "./badges"

// Coincidencia por palabras (todas deben aparecer), en lugar de la búsqueda difusa por letras.
const quitarAcentos = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
function filtrar(value: string, search: string) {
  const v = quitarAcentos(value)
  return quitarAcentos(search).split(/\s+/).filter(Boolean).every((w) => v.includes(w)) ? 1 : 0
}

const ACCESOS = [
  { href: "/dashboard", label: "Resumen", icon: LayoutDashboard },
  { href: "/dashboard/inventario/tecnologico", label: "Inventario tecnológico", icon: Cpu },
  { href: "/dashboard/inventario/fisico", label: "Inventario físico", icon: Armchair },
  { href: "/dashboard/areas", label: "Áreas", icon: Building2 },
  { href: "/dashboard/etiquetas", label: "Etiquetas QR", icon: QrCode },
]

export function CommandSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter()
  const [activos, setActivos] = useState<ActivoLigero[] | null>(null)

  useEffect(() => {
    if (open) listarActivosLigero().then(setActivos).catch(() => setActivos([]))
  }, [open])

  const ir = (href: string) => {
    onOpenChange(false)
    router.push(href)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden p-0 sm:max-w-xl" showCloseButton={false}>
        <DialogTitle className="sr-only">Buscar</DialogTitle>
        <DialogDescription className="sr-only">Busca activos por folio, nombre, serie, responsable o área</DialogDescription>
        <Command filter={filtrar} className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-item]]:px-2 [&_[cmdk-item]]:py-2.5 [&_[cmdk-item][data-selected=true]_*]:!text-accent-foreground">
      <CommandInput placeholder="Folio, nombre, serie, responsable o área…" />
      <CommandList className="max-h-[60vh]">
        <CommandEmpty>Sin resultados.</CommandEmpty>
        <CommandGroup heading="Ir a">
          {ACCESOS.map((a) => (
            <CommandItem key={a.href} value={`ir ${a.label}`} onSelect={() => ir(a.href)}>
              <a.icon /> {a.label}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Activos">
          {activos === null ? (
            <div className="flex items-center gap-2 px-2 py-4 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Cargando activos…
            </div>
          ) : (
            activos.map((a) => (
              <CommandItem
                key={a.id}
                value={`${folio(a.id, a.tipo)} ${a.objeto ?? ""} ${a.codigo_barras ?? ""} ${a.responsable} ${a.area}`}
                onSelect={() => ir(`/dashboard/activo/${a.id}`)}
              >
                <CategoriaIcon categoria={a.categoria} className="text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="truncate">{a.objeto}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {a.responsable} · {a.area}
                  </p>
                </div>
                <span className="font-mono text-xs text-muted-foreground">{folio(a.id, a.tipo)}</span>
              </CommandItem>
            ))
          )}
        </CommandGroup>
      </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
