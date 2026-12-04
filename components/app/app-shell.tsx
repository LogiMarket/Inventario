"use client"

import type React from "react"
import { createContext, useContext, useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { AnimatePresence, motion } from "motion/react"
import { useTheme } from "next-themes"
import {
  Activity,
  Building2,
  ChevronsUpDown,
  Cpu,
  LayoutDashboard,
  LogOut,
  Moon,
  Armchair,
  QrCode,
  Search,
  Sun,
  UserCog,
  Users,
} from "lucide-react"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { logout } from "@/app/actions/auth"
import type { CurrentUser } from "@/lib/auth"
import { ROLES } from "@/lib/catalogos"
import { Iniciales } from "./badges"
import { CommandSearch } from "./command-search"
import { cn } from "@/lib/utils"

const UserContext = createContext<CurrentUser | null>(null)
export function useCurrentUser() {
  const u = useContext(UserContext)
  if (!u) throw new Error("useCurrentUser fuera de AppShell")
  return u
}

const NAV = [
  {
    label: "General",
    items: [{ href: "/dashboard", label: "Resumen", icon: LayoutDashboard, exact: true }],
  },
  {
    label: "Inventario",
    items: [
      { href: "/dashboard/inventario/tecnologico", label: "Tecnológico", icon: Cpu },
      { href: "/dashboard/inventario/fisico", label: "Físico", icon: Armchair },
      { href: "/dashboard/areas", label: "Áreas", icon: Building2 },
      { href: "/dashboard/etiquetas", label: "Etiquetas QR", icon: QrCode },
    ],
  },
  {
    label: "Administración",
    admin: true,
    items: [
      { href: "/dashboard/usuarios", label: "Usuarios y roles", icon: Users },
      { href: "/dashboard/actividad", label: "Bitácora", icon: Activity },
    ],
  },
]

function NavLinks({ user }: { user: CurrentUser }) {
  const pathname = usePathname()
  const { setOpenMobile } = useSidebar()
  return (
    <>
      {NAV.filter((g) => !g.admin || user.rol === "admin").map((group, gi) => (
        <SidebarGroup key={group.label}>
          <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {group.items.map((item, i) => {
                const active = "exact" in item && item.exact ? pathname === item.href : pathname.startsWith(item.href)
                return (
                  <SidebarMenuItem key={item.href}>
                    <motion.div
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.05 * (gi * 4 + i), type: "spring", stiffness: 200, damping: 22 }}
                      className="relative"
                    >
                      {active && (
                        <motion.span
                          layoutId="nav-activo"
                          className="absolute inset-0 rounded-md bg-gradient-to-r from-primary/15 to-accent/10 ring-1 ring-primary/20"
                          transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        />
                      )}
                      <SidebarMenuButton
                        asChild
                        tooltip={item.label}
                        className={cn("relative bg-transparent hover:bg-sidebar-accent/60", active && "font-medium text-primary")}
                      >
                        <Link href={item.href} onClick={() => setOpenMobile(false)}>
                          <item.icon className={cn("transition-transform", active && "scale-110")} />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </motion.div>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </>
  )
}

function UserMenu({ user }: { user: CurrentUser }) {
  const router = useRouter()
  const salir = async () => {
    await logout()
    router.replace("/login")
    router.refresh()
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent">
          <Iniciales nombre={user.nombre} email={user.email} className="size-8" />
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-medium">{user.nombre || user.email.split("@")[0]}</span>
            <span className="truncate text-xs text-muted-foreground">{ROLES[user.rol].label}</span>
          </div>
          <ChevronsUpDown className="ml-auto size-4" />
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <p className="font-medium">{user.nombre || "Sin nombre"}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/dashboard/perfil">
            <UserCog /> Mi perfil
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={salir} variant="destructive">
          <LogOut /> Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const dark = mounted && resolvedTheme === "dark"
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Cambiar tema"
      onClick={() => setTheme(dark ? "light" : "dark")}
      className="relative overflow-hidden"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={dark ? "moon" : "sun"}
          initial={{ y: -20, rotate: -90, opacity: 0 }}
          animate={{ y: 0, rotate: 0, opacity: 1 }}
          exit={{ y: 20, rotate: 90, opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {dark ? <Moon className="size-4" /> : <Sun className="size-4" />}
        </motion.span>
      </AnimatePresence>
    </Button>
  )
}

export function AppShell({ user, children }: { user: CurrentUser; children: React.ReactNode }) {
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setSearchOpen((o) => !o)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  return (
    <UserContext.Provider value={user}>
      <SidebarProvider>
        <Sidebar collapsible="icon" variant="inset" className="print:hidden">
          <SidebarHeader>
            <Link href="/dashboard" className="flex items-center gap-2 px-1 py-1.5">
              <motion.div whileHover={{ rotate: 12, scale: 1.08 }} className="shrink-0">
                <Image src="/logimarket-inventario.svg" alt="" width={32} height={32} className="size-8 dark:invert" />
              </motion.div>
              <div className="grid leading-tight group-data-[collapsible=icon]:hidden">
                <span className="font-semibold">Logimarket</span>
                <span className="text-xs text-muted-foreground">Inventario</span>
              </div>
            </Link>
          </SidebarHeader>
          <SidebarContent>
            <NavLinks user={user} />
          </SidebarContent>
          <SidebarFooter>
            <SidebarMenu>
              <SidebarMenuItem>
                <UserMenu user={user} />
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>
        <SidebarInset className="min-w-0">
          <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background/75 px-4 backdrop-blur-xl print:hidden md:rounded-t-xl">
            <SidebarTrigger className="-ml-1" />
            <button
              onClick={() => setSearchOpen(true)}
              className="group ml-1 flex h-9 w-full max-w-sm items-center gap-2 rounded-lg border bg-muted/40 px-3 text-sm text-muted-foreground transition hover:border-primary/40 hover:bg-muted"
            >
              <Search className="size-4 transition-transform group-hover:scale-110" />
              <span className="truncate">Buscar activo, serie, responsable…</span>
              <Kbd className="ml-auto hidden sm:inline-flex">⌘K</Kbd>
            </button>
            <div className="ml-auto flex items-center gap-1">
              <ThemeToggle />
            </div>
          </header>
          <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6 lg:p-8 print:max-w-none print:p-0">{children}</main>
        </SidebarInset>
        <CommandSearch open={searchOpen} onOpenChange={setSearchOpen} />
      </SidebarProvider>
    </UserContext.Provider>
  )
}
