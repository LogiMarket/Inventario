import { NextResponse, type NextRequest } from "next/server"
import { mkdir, readdir, stat, writeFile } from "node:fs/promises"
import { getCurrentUser } from "@/lib/auth"
import { DOCS_DIR, MAX_UPLOAD_BYTES, resolveDocPath, sanitizeSegment } from "@/lib/storage"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// GET /api/documentos?itemId=1&codigo=ABC  -> lista de archivos del equipo
export async function GET(request: NextRequest) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "No autenticado" }, { status: 401 })

  const itemId = request.nextUrl.searchParams.get("itemId") ?? ""
  const codigo = request.nextUrl.searchParams.get("codigo") ?? ""
  const prefix = `${sanitizeSegment(itemId)}-${sanitizeSegment(codigo)}`

  let names: string[] = []
  try {
    names = await readdir(DOCS_DIR)
  } catch {
    return NextResponse.json({ files: [] })
  }

  const matches = await Promise.all(
    names
      .filter((n) => n.startsWith(prefix))
      .map(async (name) => ({ name, mtime: (await stat(`${DOCS_DIR}/${name}`)).mtimeMs })),
  )
  matches.sort((a, b) => b.mtime - a.mtime)

  return NextResponse.json({ files: matches.map((m) => ({ name: m.name })) })
}

// POST /api/documentos  (multipart: file, itemId, codigo)
export async function POST(request: NextRequest) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "No autenticado" }, { status: 401 })

  const form = await request.formData()
  const file = form.get("file")
  const itemId = String(form.get("itemId") ?? "")
  const codigo = String(form.get("codigo") ?? "")

  if (!(file instanceof File) || !itemId) {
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

  return NextResponse.json({ name })
}
