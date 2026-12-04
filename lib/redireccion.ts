import { NextResponse } from "next/server"

/**
 * Redirección con "Location" relativo. En Railway (detrás de un proxy) request.url trae el
 * host interno (localhost:8080), así que una URL absoluta construida con él sería incorrecta.
 */
export function redirigir(ruta: string, status = 307) {
  return new NextResponse(null, { status, headers: { Location: ruta } })
}
