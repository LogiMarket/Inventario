import { NextResponse, type NextRequest } from "next/server"
import { readFile, unlink } from "node:fs/promises"
import { getCurrentUser } from "@/lib/auth"
import { contentTypeFor, resolveDocPath } from "@/lib/storage"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Ctx = { params: Promise<{ name: string }> }

// GET /api/documentos/<nombre>?download=1
export async function GET(request: NextRequest, { params }: Ctx) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "No autenticado" }, { status: 401 })

  const { name } = await params
  const fullPath = resolveDocPath(name)
  if (!fullPath) return NextResponse.json({ error: "Nombre inválido" }, { status: 400 })

  let data: Buffer
  try {
    data = await readFile(fullPath)
  } catch {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 })
  }

  const { type, inline } = contentTypeFor(name)
  const asAttachment = request.nextUrl.searchParams.has("download") || !inline
  const encoded = encodeURIComponent(name)

  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": type,
      "Content-Length": String(data.length),
      "Content-Disposition": `${asAttachment ? "attachment" : "inline"}; filename*=UTF-8''${encoded}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  })
}

export async function DELETE(_request: NextRequest, { params }: Ctx) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "No autenticado" }, { status: 401 })

  const { name } = await params
  const fullPath = resolveDocPath(name)
  if (!fullPath) return NextResponse.json({ error: "Nombre inválido" }, { status: 400 })

  try {
    await unlink(fullPath)
  } catch {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}
