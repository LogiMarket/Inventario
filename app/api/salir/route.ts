import { SESSION_COOKIE } from "@/lib/session"
import { redirigir } from "@/lib/redireccion"

// Borra la cookie de sesión y manda al login. Se usa cuando la cookie es válida pero el
// usuario ya no puede entrar (desactivado o eliminado); sin esto, proxy y panel se
// redirigirían entre sí indefinidamente.
export function GET() {
  const res = redirigir("/login?motivo=sesion")
  res.cookies.delete(SESSION_COOKIE)
  return res
}
