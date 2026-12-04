import { NextResponse, type NextRequest } from "next/server"
import { mkdir, readdir, stat, writeFile } from "node:fs/promises"
import { getCurrentUser } from "@/lib/auth"
import { registrar } from "@/lib/auditoria"
import { puedeEditar } from "@/lib/catalogos"
import { DOCS_DIR, MAX_UPLOAD_BYTES, resolveDocPath, sanitizeSegment } from "@/lib/storage"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// GET /api/documentos?itemId=1  -> lista de archivos del activo
export async function GET(request: NextRequest) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "No autenticado" }, { status: 401 })

  // Se busca solo por id ("<id>-..."), para no perder documentos si cambia el código de barras.
  const itemId = request.nextUrl.searchParams.get("itemId") ?? ""
  if (!/^\d+$/.test(itemId)) return NextResponse.json({ files: [] })
  const prefix = `${itemId}-`

  let names: string[] = []
  try {
    names = await readdir(DOCS_DIR)
  } catch {
    return NextResponse.json({ files: [] })
  }

  const matches = await Promise.all(
    names
      .filter((n) => n.startsWith(prefix))
      .map(async (name) => {
        const st = await stat(`${DOCS_DIR}/${name}`)
        return { name, mtime: st.mtimeMs, size: st.size }
      }),
  )
  matches.sort((a, b) => b.mtime - a.mtime)

  return NextResponse.json({
    files: matches.map((m) => ({ name: m.name, size: m.size, mtime: m.mtime })),
  })
}

// POST /api/documentos  (multipart: file, itemId, codigo)
export async function POST(request: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 })
  if (!puedeEditar(user.rol)) return NextResponse.json({ error: "Tu rol no permite subir documentos" }, { status: 403 })

  const form = await request.formData()
  const file = form.get("file")
  const itemId = String(form.get("itemId") ?? "")
  const codigo = String(form.get("codigo") ?? "")

  if (!(file instanceof File) || !/^\d+$/.test(itemId)) {
    return NextResponse.json({ error: "Archivo o equipo inválido" }, { status: 400 })
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: "El archivo excede 50 MB" }, { status: 413 })
  }

  const name = `${sanitizeSegment(itemId)}-${sanitizeSegment(codigo)}-${Date.now()}-${sanitizeSegment(file.name)}`
  const target = resolveDocPath(name)
  if (!target) return NextResponse.json({ error: "Nombre de archivo inválido" }, { status: 400 })

  await mkdir(DOCS_DIR, { recursive: true })
  await writeFile(target, Buffer.from(await file.arrayBuffer()), { flag: "wx" })
  await registrar(user, "crear", "documento", itemId, `Subió el documento ${file.name}`, { archivo: name })

  return NextResponse.json({ name })
}
