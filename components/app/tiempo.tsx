"use client"

import { useEffect, useState } from "react"
import { formatDistanceToNow } from "date-fns"
import { es } from "date-fns/locale"

/**
 * true solo en el navegador, después de hidratar. El servidor (UTC en Railway) y el navegador
 * (hora de México) formatean distinto las fechas relativas o "hoy/ayer"; esos textos se
 * muestran solo en el cliente para que no choquen al hidratar.
 */
export function useMontado() {
  const [montado, setMontado] = useState(false)
  useEffect(() => setMontado(true), [])
  return montado
}

/** "hace 5 minutos", calculado en el navegador. */
export function Relativo({ fecha }: { fecha: string }) {
  const montado = useMontado()
  if (!montado) return null
  return <>{formatDistanceToNow(new Date(fecha), { addSuffix: true, locale: es })}</>
}

/** Fecha local (p. ej. "3 de diciembre de 2026"), calculada en el navegador. */
export function FechaLocal({ fecha, opciones }: { fecha: string; opciones?: Intl.DateTimeFormatOptions }) {
  const montado = useMontado()
  if (!montado) return null
  return <>{new Date(fecha).toLocaleDateString("es-MX", opciones)}</>
}
