import type { NextRequest } from "next/server"
import { redirigir } from "@/lib/redireccion"

// URL corta que va codificada en las etiquetas QR: /a/<id> → ficha del activo.
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return redirigir(/^\d+$/.test(id) ? `/dashboard/activo/${id}` : "/dashboard")
}
