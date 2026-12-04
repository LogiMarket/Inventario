import { NextResponse, type NextRequest } from "next/server"
import { SESSION_COOKIE } from "@/lib/session"

// Borra la cookie de sesión y manda al login. Se usa cuando la cookie es válida pero el
// usuario ya no puede entrar (desactivado o eliminado); sin esto, proxy y panel se
// redirigirían entre sí indefinidamente.
export function GET(request: NextRequest) {
  const url = new URL("/login", request.url)
  url.searchParams.set("motivo", "sesion")
  const res = NextResponse.redirect(url)
  res.cookies.delete(SESSION_COOKIE)
  return res
}
