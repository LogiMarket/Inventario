import "server-only"
import path from "node:path"

// Directorio raíz de documentos. En Railway se monta un volumen en /data.
export const STORAGE_ROOT = path.resolve(process.env.STORAGE_DIR || "./.storage")
// Equivalente al bucket "documentos" de Supabase; se conserva la carpeta "inventario/".
export const DOCS_DIR = path.join(STORAGE_ROOT, "documentos", "inventario")

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024

/** Resuelve un nombre de archivo dentro de DOCS_DIR, rechazando cualquier intento de path traversal. */
export function resolveDocPath(fileName: string): string | null {
  if (!fileName || fileName.includes("/") || fileName.includes("\\") || fileName.includes("\0")) return null
  const full = path.resolve(DOCS_DIR, fileName)
  if (path.dirname(full) !== DOCS_DIR) return null
  return full
}

export function sanitizeSegment(value: string): string {
  return value.replace(/[\/\\\0]/g, "_")
}

const INLINE_TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".txt": "text/plain; charset=utf-8",
}

/** Solo se muestran en el navegador tipos seguros; todo lo demás (html, svg, etc.) se fuerza a descarga. */
export function contentTypeFor(fileName: string): { type: string; inline: boolean } {
  const ext = path.extname(fileName).toLowerCase()
  const type = INLINE_TYPES[ext]
  return type ? { type, inline: true } : { type: "application/octet-stream", inline: false }
}
