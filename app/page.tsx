import { redirect } from "next/navigation"

// El proxy ya redirige "/"; esto es solo un respaldo.
export default function HomePage() {
  redirect("/dashboard")
}
