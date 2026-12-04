import { NextResponse, type NextRequest } from "next/server"

// URL corta que va codificada en las etiquetas QR: /a/<id> → ficha del activo.
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const destino = /^\d+$/.test(id) ? `/dashboard/activo/${id}` : "/dashboard"
  return NextResponse.redirect(new URL(destino, request.url))
}
