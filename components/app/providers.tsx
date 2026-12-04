"use client"

import type React from "react"
import { MotionConfig } from "motion/react"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {/* Respeta "reducir movimiento" del sistema operativo */}
      <MotionConfig reducedMotion="user">
        {children}
        <Toaster richColors position="top-right" closeButton />
      </MotionConfig>
    </ThemeProvider>
  )
}
