"use client"

import { useState, useEffect } from "react"
import { FileText, Download, Eye, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useToast } from "@/hooks/use-toast"

interface Props {
  itemId: number
  codigoBarras: string
}

interface FileInfo {
  name: string
  path: string
  url: string
}

export default function DocumentViewAction({ itemId, codigoBarras }: Props) {
  const [files, setFiles] = useState<FileInfo[]>([])
  const [loading, setLoading] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const { toast } = useToast()

  const loadFiles = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ itemId: String(itemId), codigo: codigoBarras })
      const res = await fetch(`/api/documentos?${params}`)
      if (!res.ok) throw new Error("Error al listar documentos")
      const data: { files: { name: string }[] } = await res.json()

      setFiles(
        data.files.map((file) => ({
          name: file.name,
          path: file.name,
          url: `/api/documentos/${encodeURIComponent(file.name)}`,
        })),
      )
    } catch (err: any) {
      console.error("Error loading files:", err)
      setFiles([])
    } finally {
      setLoading(false)
    }
  }

  const handleView = (url: string) => {
    window.open(url, "_blank")
  }

  const handleDownload = async (path: string, name: string) => {
    const a = document.createElement("a")
    a.href = `/api/documentos/${encodeURIComponent(path)}?download=1`
    a.download = name
    a.click()
  }

  const handleDelete = async (path: string, name: string) => {
    setDeleting(path)
    try {
      const res = await fetch(`/api/documentos/${encodeURIComponent(path)}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Error al eliminar")
      setFiles(files.filter((f) => f.path !== path))
      toast({
        title: "Documento eliminado",
        description: `${name.split("-").slice(3).join("-")} ha sido eliminado.`,
      })
    } catch (err: any) {
      console.error("Error deleting file:", err)
      toast({
        title: "Error al eliminar",
        description: "No se pudo eliminar el documento.",
        variant: "destructive",
      })
    } finally {
      setDeleting(null)
    }
  }

  return (
    <DropdownMenu onOpenChange={(open) => open && loadFiles()}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Ver documentos">
          <FileText className="h-4 w-4" />
          <span className="sr-only">Ver documentos</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        {loading ? (
          <div className="px-2 py-6 text-center text-sm text-muted-foreground">Cargando...</div>
        ) : files.length === 0 ? (
          <div className="px-2 py-6 text-center text-sm text-muted-foreground">
            Sin documentos
          </div>
        ) : (
          files.map((file) => (
            <div key={file.path} className="flex items-center gap-2 px-2 py-1.5">
              <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <span className="text-xs flex-1 truncate" title={file.name}>
                {file.name.split("-").slice(3).join("-")}
              </span>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={() => handleView(file.url)}
                  title="Ver"
                >
                  <Eye className="h-3 w-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={() => handleDownload(file.path, file.name)}
                  title="Descargar"
                >
                  <Download className="h-3 w-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 hover:text-destructive"
                  onClick={() => handleDelete(file.path, file.name)}
                  disabled={deleting === file.path}
                  title="Eliminar"
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </div>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
