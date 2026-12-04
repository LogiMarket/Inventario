"use client"

import type React from "react"
import { motion } from "motion/react"

// Transición al cambiar de página dentro del panel.
// Sin "filter": un filtro (aunque sea blur(0)) convierte este div en el contenedor de los
// elementos position:fixed (barra de selección, etc.) y los saca de la pantalla.
export default function DashboardTemplate({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 130, damping: 20 }}
    >
      {children}
    </motion.div>
  )
}
