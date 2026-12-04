import "server-only"
import QRCode from "qrcode"
import { headers } from "next/headers"

/** URL pública base: APP_URL si está configurada; si no, se deduce de la petición. */
export async function baseUrl() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "")
  const h = await headers()
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000"
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")
  return `${proto}://${host}`
}

export function urlActivo(base: string, id: number) {
  return `${base}/a/${id}`
}

/** SVG del QR (sin margen extra, nivel de corrección M: tolera etiquetas algo dañadas). */
export async function qrSvg(texto: string) {
  return QRCode.toString(texto, { type: "svg", errorCorrectionLevel: "M", margin: 0, color: { dark: "#0f172a", light: "#ffffff" } })
}
