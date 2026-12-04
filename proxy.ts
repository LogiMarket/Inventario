import { NextResponse, type NextRequest } from "next/server"
import { SESSION_COOKIE, verifySession } from "@/lib/session"

export async function proxy(request: NextRequest) {
  const user = await verifySession(request.cookies.get(SESSION_COOKIE)?.value)
  const { pathname, search } = request.nextUrl

  if (pathname === "/") {
    return NextResponse.redirect(new URL(user ? "/dashboard" : "/login", request.url))
  }

  // Proteger el panel; se recuerda la página pedida (p. ej. al escanear un QR) para volver tras el login.
  if (pathname.startsWith("/dashboard") && !user) {
    const url = new URL("/login", request.url)
    url.searchParams.set("next", pathname + search)
    return NextResponse.redirect(url)
  }

  // Redirigir usuarios autenticados desde login/registro
  if ((pathname === "/login" || pathname === "/registro") && user) {
    return NextResponse.redirect(new URL("/dashboard", request.url))
  }

  return NextResponse.next()
}

export const config = {
  // /api se excluye: cada ruta valida la sesión por sí misma (y así las subidas grandes no pasan por el proxy).
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
}
