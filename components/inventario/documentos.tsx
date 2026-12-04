"use client"

import type React from "react"
import { useCallback, useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { toast } from "sonner"
import { Download, Eye, FileImage, FileText, Loader2, Paperclip, Trash2, UploadCloud } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/app/confirm-dialog"
import { cn } from "@/lib/utils"

interface Archivo {
  name: string
  size: number
  mtime: number
}

const nombreVisible = (name: string) => name.split("-").slice(3).join("-") || name
const tamano = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`)

export function Documentos({ activoId, codigo, editor }: { activoId: number; codigo: string; editor: boolean }) {
  const [archivos, setArchivos] = useState<Archivo[] | null>(null)
  const [subiendo, setSubiendo] = useState(0)
  const [arrastrando, setArrastrando] = useState(false)
  const [borrar, setBorrar] = useState<Archivo | null>(null)
  const input = useRef<HTMLInputElement>(null)

  const cargar = useCallback(async () => {
    const res = await fetch(`/api/documentos?itemId=${activoId}`)
    setArchivos(res.ok ? (await res.json()).files : [])
  }, [activoId])

  useEffect(() => {
    cargar()
  }, [cargar])

  const subir = async (files: FileList | File[]) => {
    const lista = [...files]
    if (!lista.length) return
    setSubiendo((n) => n + lista.length)
    for (const file of lista) {
      const body = new FormData()
      body.append("file", file)
      body.append("itemId", String(activoId))
      body.append("codigo", codigo)
      const res = await fetch("/api/documentos", { method: "POST", body })
      if (res.ok) toast.success(`${file.name} subido`)
      else toast.error(`${file.name}: ${(await res.json().catch(() => ({}))).error ?? "error al subir"}`)
      setSubiendo((n) => n - 1)
    }
    cargar()
  }

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setArrastrando(false)
    if (editor) subir(e.dataTransfer.files)
  }

  return (
    <div
      onDragOver={(e) => {
        if (!editor) return
        e.preventDefault()
        setArrastrando(true)
      }}
      onDragLeave={() => setArrastrando(false)}
      onDrop={onDrop}
      className={cn("relative rounded-2xl border bg-card p-5 shadow-sm transition-colors", arrastrando && "border-primary bg-primary/5")}
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold">
          <Paperclip className="size-4 text-primary" /> Documentos
          {archivos && <span className="rounded-full bg-muted px-2 text-xs font-normal tabular-nums">{archivos.length}</span>}
        </h2>
        {editor && (
          <>
            <input ref={input} type="file" multiple className="hidden" onChange={(e) => { if (e.target.files) subir(e.target.files); e.target.value = "" }} />
            <Button size="sm" variant="outline" onClick={() => input.current?.click()} disabled={subiendo > 0}>
              {subiendo > 0 ? <Loader2 className="animate-spin" /> : <UploadCloud />} Subir
            </Button>
          </>
        )}
      </div>

      <AnimatePresence>
        {arrastrando && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-2 z-10 grid place-items-center rounded-xl border-2 border-dashed border-primary bg-background/80 backdrop-blur-sm">
            <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 1.2 }} className="flex flex-col items-center gap-2 text-primary">
              <UploadCloud className="size-8" /> Suelta los archivos aquí
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {archivos === null ? (
        <div className="space-y-2">
          {[0, 1].map((i) => <div key={i} className="animate-shimmer h-14 rounded-xl bg-[linear-gradient(90deg,var(--muted)_0%,color-mix(in_oklch,var(--muted)_40%,transparent)_50%,var(--muted)_100%)]" />)}
        </div>
      ) : archivos.length === 0 ? (
        <button
          type="button"
          disabled={!editor}
          onClick={() => input.current?.click()}
          className="flex w-full flex-col items-center gap-2 rounded-xl border border-dashed py-8 text-sm text-muted-foreground transition enabled:hover:border-primary enabled:hover:text-primary"
        >
          <UploadCloud className="size-6" />
          {editor ? "Arrastra facturas, fotos o resguardos, o haz clic para subir" : "Sin documentos"}
        </button>
      ) : (
        <ul className="space-y-2">
          <AnimatePresence initial={false}>
            {archivos.map((a) => {
              const esImagen = /\.(png|jpe?g|gif|webp)$/i.test(a.name)
              const Icon = esImagen ? FileImage : FileText
              const url = `/api/documentos/${encodeURIComponent(a.name)}`
              return (
                <motion.li
                  key={a.name}
                  layout
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 40, height: 0 }}
                  className="group flex items-center gap-3 rounded-xl border p-2.5 transition-colors hover:bg-muted/50"
                >
                  <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium" title={nombreVisible(a.name)}>{nombreVisible(a.name)}</p>
                    <p className="text-xs text-muted-foreground">
                      {tamano(a.size)} · {new Date(a.mtime).toLocaleDateString("es-MX")}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <Button size="icon" variant="ghost" className="size-8" asChild title="Ver">
                      <a href={url} target="_blank" rel="noreferrer"><Eye /></a>
                    </Button>
                    <Button size="icon" variant="ghost" className="size-8" asChild title="Descargar">
                      <a href={`${url}?download=1`} download><Download /></a>
                    </Button>
                    {editor && (
                      <Button size="icon" variant="ghost" className="size-8 hover:text-destructive" onClick={() => setBorrar(a)} title="Eliminar">
                        <Trash2 />
                      </Button>
                    )}
                  </div>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ul>
      )}

      <ConfirmDialog
        open={!!borrar}
        onOpenChange={(o) => !o && setBorrar(null)}
        title="¿Eliminar documento?"
        description={borrar ? nombreVisible(borrar.name) : ""}
        onConfirm={async () => {
          if (!borrar) return
          const res = await fetch(`/api/documentos/${encodeURIComponent(borrar.name)}`, { method: "DELETE" })
          if (!res.ok) {
            toast.error("No se pudo eliminar")
            return false
          }
          toast.success("Documento eliminado")
          setArchivos((l) => l?.filter((x) => x.name !== borrar.name) ?? null)
        }}
      />
    </div>
  )
}
