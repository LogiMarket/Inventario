"use client"

import type React from "react"
import Image from "next/image"
import { motion } from "motion/react"
import { Laptop, Monitor, Smartphone, QrCode, Package, Printer, Router, Armchair } from "lucide-react"

const FLOATING = [
  { Icon: Laptop, x: "12%", y: "18%", d: 0 },
  { Icon: QrCode, x: "72%", y: "12%", d: 0.6 },
  { Icon: Monitor, x: "80%", y: "58%", d: 1.2 },
  { Icon: Smartphone, x: "18%", y: "70%", d: 1.8 },
  { Icon: Package, x: "46%", y: "82%", d: 0.9 },
  { Icon: Printer, x: "58%", y: "34%", d: 1.5 },
  { Icon: Router, x: "30%", y: "42%", d: 2.1 },
  { Icon: Armchair, x: "86%", y: "86%", d: 0.3 },
]

const FEATURES = [
  "Inventario tecnológico y físico separado",
  "Etiquetas QR para cada activo",
  "Áreas, roles y bitácora de cambios",
]

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      {/* Panel de marca */}
      <div className="relative hidden overflow-hidden bg-[#0b1630] text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div aria-hidden className="absolute inset-0">
          <div className="animate-aurora absolute -left-24 -top-24 size-[32rem] rounded-full bg-[#2e5c8a] opacity-60 blur-3xl" />
          <div
            className="animate-aurora absolute -bottom-32 right-[-8rem] size-[30rem] rounded-full bg-[#00bcd4] opacity-40 blur-3xl"
            style={{ animationDelay: "-6s" }}
          />
          <div
            className="animate-aurora absolute left-1/3 top-1/2 size-72 rounded-full bg-indigo-500 opacity-30 blur-3xl"
            style={{ animationDelay: "-12s" }}
          />
          <div className="bg-grid absolute inset-0 opacity-30 [--foreground:white]" />
          {FLOATING.map(({ Icon, x, y, d }, i) => (
            <motion.div
              key={i}
              className="absolute rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur-sm"
              style={{ left: x, top: y }}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: [0, 0.9, 0.9], scale: 1, y: [0, -14, 0], rotate: [0, i % 2 ? 6 : -6, 0] }}
              transition={{
                opacity: { duration: 1, delay: d },
                scale: { duration: 0.8, delay: d },
                y: { duration: 5 + (i % 3), repeat: Infinity, ease: "easeInOut", delay: d },
                rotate: { duration: 7 + (i % 4), repeat: Infinity, ease: "easeInOut", delay: d },
              }}
            >
              <Icon className="size-6 text-cyan-200" strokeWidth={1.6} />
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10 w-fit rounded-2xl bg-white/95 px-5 py-3 shadow-xl shadow-black/20"
        >
          <Image src="/logimarket-logo.png" alt="Logimarket" width={200} height={42} className="h-9 w-auto" priority />
        </motion.div>

        <div className="relative z-10 max-w-lg space-y-6">
          <motion.h1
            className="text-5xl font-semibold leading-[1.05] tracking-tight"
            initial="hidden"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.08, delayChildren: 0.2 } } }}
          >
            {["Cada", "activo,", "bajo", "control."].map((w, i) => (
              <motion.span
                key={i}
                className={`mr-3 inline-block ${i === 3 ? "bg-gradient-to-r from-cyan-300 to-sky-400 bg-clip-text text-transparent" : ""}`}
                variants={{ hidden: { opacity: 0, y: 24, filter: "blur(8px)" }, show: { opacity: 1, y: 0, filter: "blur(0px)" } }}
                transition={{ type: "spring", stiffness: 120, damping: 16 }}
              >
                {w}
              </motion.span>
            ))}
          </motion.h1>
          <motion.ul
            className="space-y-3 text-white/80"
            initial="hidden"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.12, delayChildren: 0.7 } } }}
          >
            {FEATURES.map((f) => (
              <motion.li
                key={f}
                className="flex items-center gap-3"
                variants={{ hidden: { opacity: 0, x: -16 }, show: { opacity: 1, x: 0 } }}
              >
                <span className="grid size-6 place-items-center rounded-full bg-cyan-400/20 text-cyan-200">✓</span>
                {f}
              </motion.li>
            ))}
          </motion.ul>
        </div>

        <p className="relative z-10 text-sm text-white/50">© {new Date().getFullYear()} Logimarket · Sistema de inventario</p>
      </div>

      {/* Formulario */}
      <div className="relative flex items-center justify-center overflow-hidden p-6 sm:p-10">
        <div aria-hidden className="absolute inset-0 lg:hidden">
          <div className="animate-aurora absolute -left-20 -top-20 size-72 rounded-full bg-primary/25 blur-3xl" />
          <div
            className="animate-aurora absolute -bottom-20 -right-20 size-72 rounded-full bg-accent/25 blur-3xl"
            style={{ animationDelay: "-8s" }}
          />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 110, damping: 18, delay: 0.1 }}
          className="relative z-10 w-full max-w-md"
        >
          <div className="mb-8 flex justify-center lg:hidden">
            <Image src="/logimarket-logo.png" alt="Logimarket" width={200} height={42} className="h-10 w-auto" priority />
          </div>
          {children}
        </motion.div>
      </div>
    </div>
  )
}
