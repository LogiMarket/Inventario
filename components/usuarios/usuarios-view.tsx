"use client"

import type React from "react"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { AnimatePresence, motion } from "motion/react"
import { toast } from "sonner"
import { formatDistanceToNow } from "date-fns"
import { es } from "date-fns/locale"
import { Check, Copy, Eye, KeyRound, Pencil, Plus, Search, ShieldCheck, UserPlus, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { PageHeader, Stagger, StaggerItem } from "@/components/app/animated"
import { Iniciales, RolBadge } from "@/components/app/badges"
import { ConfirmDialog } from "@/components/app/confirm-dialog"
import { useCurrentUser } from "@/components/app/app-shell"
import { crearUsuario, editarUsuario, restablecerPassword } from "@/app/actions/usuarios"
import { ROLES, type Rol, type Usuario } from "@/lib/catalogos"
import { cn } from "@/lib/utils"

const ROL_ICON: Record<Rol, React.ElementType> = { admin: ShieldCheck, editor: Pencil, lector: Eye }

function PasswordGenerada({ email, password, onClose }: { email: string; password: string; onClose: () => void }) {
  const [copiado, setCopiado] = useState(false)
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1, rotate: [0, -10, 10, 0] }} transition={{ type: "spring" }} className="mb-2 grid size-12 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-600">
            <KeyRound className="size-6" />
          </motion.div>
          <DialogTitle>Contraseña temporal</DialogTitle>
          <DialogDescription>Entrégala a {email}. No se volverá a mostrar; podrá cambiarla en “Mi perfil”.</DialogDescription>
        </DialogHeader>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(password)
            setCopiado(true)
            toast.success("Contraseña copiada")
          }}
          className="group flex items-center justify-between rounded-xl border bg-muted px-4 py-3 font-mono text-lg tracking-wider transition hover:border-primary"
        >
          {password}
          <AnimatePresence mode="wait">
            {copiado ? (
              <motion.span key="ok" initial={{ scale: 0 }} animate={{ scale: 1 }}><Check className="size-5 text-emerald-600" /></motion.span>
            ) : (
              <motion.span key="copy" initial={{ scale: 0 }} animate={{ scale: 1 }}><Copy className="size-5 text-muted-foreground group-hover:text-primary" /></motion.span>
            )}
          </AnimatePresence>
        </button>
        <DialogFooter>
          <Button onClick={onClose}>Listo</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function UsuariosView({ usuarios }: { usuarios: Usuario[] }) {
  const router = useRouter()
  const yo = useCurrentUser()
  const [q, setQ] = useState("")
  const [filtroRol, setFiltroRol] = useState<"all" | Rol>("all")
  const [crear, setCrear] = useState<{ email: string; nombre: string; rol: Rol; password: string } | null>(null)
  const [editar, setEditar] = useState<Usuario | null>(null)
  const [nombreEdit, setNombreEdit] = useState("")
  const [reset, setReset] = useState<Usuario | null>(null)
  const [generada, setGenerada] = useState<{ email: string; password: string } | null>(null)
  const [saving, setSaving] = useState(false)

  const conteo = (r: Rol) => usuarios.filter((u) => u.rol === r && u.activo).length
  const filtrados = useMemo(
    () =>
      usuarios.filter(
        (u) =>
          (filtroRol === "all" || u.rol === filtroRol) &&
          [u.email, u.nombre].some((v) => v?.toLowerCase().includes(q.trim().toLowerCase())),
      ),
    [usuarios, q, filtroRol],
  )

  const cambiar = async (u: Usuario, cambios: Parameters<typeof editarUsuario>[1], ok: string) => {
    const r = await editarUsuario(u.id, cambios)
    if (!r.ok) return toast.error(r.error)
    toast.success(ok)
    router.refresh()
  }

  const guardarNuevo = async () => {
    if (!crear) return
    setSaving(true)
    const r = await crearUsuario(crear)
    setSaving(false)
    if (!r.ok) return toast.error(r.error)
    toast.success(`Usuario ${crear.email} creado`)
    setGenerada({ email: crear.email, password: r.data.password })
    setCrear(null)
    router.refresh()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Users}
        title="Usuarios y roles"
        description="Controla quién accede al sistema y qué puede hacer."
        actions={
          <Button onClick={() => setCrear({ email: "", nombre: "", rol: "editor", password: "" })} className="bg-gradient-to-r from-primary to-accent">
            <UserPlus /> Nuevo usuario
          </Button>
        }
      />

      {/* Roles */}
      <Stagger className="grid gap-4 sm:grid-cols-3">
        {(Object.keys(ROLES) as Rol[]).map((r) => {
          const Icon = ROL_ICON[r]
          const active = filtroRol === r
          return (
            <StaggerItem key={r}>
              <motion.button
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setFiltroRol(active ? "all" : r)}
                className={cn("w-full rounded-2xl border bg-card p-4 text-left shadow-sm transition-colors", active && "border-primary ring-2 ring-primary/20")}
              >
                <div className="flex items-center justify-between">
                  <div className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></div>
                  <span className="text-2xl font-semibold tabular-nums">{conteo(r)}</span>
                </div>
                <p className="mt-3 font-medium">{ROLES[r].label}</p>
                <p className="text-sm text-muted-foreground">{ROLES[r].descripcion}</p>
              </motion.button>
            </StaggerItem>
          )
        })}
      </Stagger>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar usuario…" className="pl-9" />
      </div>

      <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <ul className="divide-y">
          <AnimatePresence initial={false}>
            {filtrados.map((u, i) => {
              const soyYo = u.id === yo.id
              return (
                <motion.li
                  key={u.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className={cn("flex flex-col gap-3 p-4 transition-colors hover:bg-muted/40 md:flex-row md:items-center", !u.activo && "opacity-60")}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Iniciales nombre={u.nombre} email={u.email} className="size-10" />
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 truncate font-medium">
                        {u.nombre || u.email.split("@")[0]}
                        {soyYo && <span className="rounded-full bg-primary/10 px-2 text-xs text-primary">Tú</span>}
                      </p>
                      <p className="truncate text-sm text-muted-foreground">{u.email}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 md:justify-end">
                    <span className="hidden text-xs text-muted-foreground lg:inline">
                      {u.ultimo_acceso ? `Entró ${formatDistanceToNow(new Date(u.ultimo_acceso), { addSuffix: true, locale: es })}` : "Nunca ha entrado"}
                    </span>
                    <Select value={u.rol} disabled={soyYo} onValueChange={(v) => cambiar(u, { rol: v as Rol }, `Rol actualizado a ${ROLES[v as Rol].label}`)}>
                      <SelectTrigger className="h-9 w-40"><SelectValue>{<RolBadge rol={u.rol} />}</SelectValue></SelectTrigger>
                      <SelectContent>
                        {(Object.keys(ROLES) as Rol[]).map((r) => <SelectItem key={r} value={r}>{ROLES[r].label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <label className="flex items-center gap-2 text-sm">
                      <Switch checked={u.activo} disabled={soyYo} onCheckedChange={(v) => cambiar(u, { activo: v }, v ? "Usuario reactivado" : "Usuario desactivado")} />
                      <span className="w-16 text-muted-foreground">{u.activo ? "Activo" : "Inactivo"}</span>
                    </label>
                    <Button variant="ghost" size="icon" className="size-8" title="Editar nombre" onClick={() => { setEditar(u); setNombreEdit(u.nombre ?? "") }}><Pencil /></Button>
                    <Button variant="ghost" size="icon" className="size-8" title="Restablecer contraseña" onClick={() => setReset(u)}><KeyRound /></Button>
                  </div>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ul>
      </div>

      {/* Crear */}
      <Dialog open={!!crear} onOpenChange={(o) => !o && setCrear(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Plus className="size-5 text-primary" /> Nuevo usuario</DialogTitle>
            <DialogDescription>Si dejas la contraseña vacía se generará una temporal.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Correo</Label>
              <Input type="email" value={crear?.email ?? ""} onChange={(e) => setCrear((c) => c && { ...c, email: e.target.value })} placeholder="nombre@logimarket.com.mx" autoFocus />
            </div>
            <div className="space-y-1.5">
              <Label>Nombre</Label>
              <Input value={crear?.nombre ?? ""} onChange={(e) => setCrear((c) => c && { ...c, nombre: e.target.value })} placeholder="Nombre completo" />
            </div>
            <div className="space-y-1.5">
              <Label>Rol</Label>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(ROLES) as Rol[]).map((r) => {
                  const Icon = ROL_ICON[r]
                  const active = crear?.rol === r
                  return (
                    <button key={r} type="button" onClick={() => setCrear((c) => c && { ...c, rol: r })} className={cn("relative flex flex-col items-center gap-1 rounded-xl border p-3 text-sm transition-colors", active ? "border-primary text-primary" : "hover:border-primary/40")}>
                      {active && <motion.span layoutId="rol-nuevo" className="absolute inset-0 rounded-xl bg-primary/10" transition={{ type: "spring", stiffness: 400, damping: 30 }} />}
                      <Icon className="relative size-5" />
                      <span className="relative">{ROLES[r].label}</span>
                    </button>
                  )
                })}
              </div>
              <p className="text-xs text-muted-foreground">{crear && ROLES[crear.rol].descripcion}</p>
            </div>
            <div className="space-y-1.5">
              <Label>Contraseña (opcional)</Label>
              <Input type="text" value={crear?.password ?? ""} onChange={(e) => setCrear((c) => c && { ...c, password: e.target.value })} placeholder="Mínimo 8 caracteres" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCrear(null)}>Cancelar</Button>
            <Button onClick={guardarNuevo} disabled={saving || !crear?.email}>Crear usuario</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Editar nombre */}
      <Dialog open={!!editar} onOpenChange={(o) => !o && setEditar(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Editar nombre</DialogTitle>
            <DialogDescription>{editar?.email}</DialogDescription>
          </DialogHeader>
          <Input value={nombreEdit} onChange={(e) => setNombreEdit(e.target.value)} autoFocus />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditar(null)}>Cancelar</Button>
            <Button onClick={async () => { if (editar) { await cambiar(editar, { nombre: nombreEdit }, "Nombre actualizado"); setEditar(null) } }}>Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!reset}
        onOpenChange={(o) => !o && setReset(null)}
        title="¿Restablecer contraseña?"
        description={`Se generará una contraseña temporal para ${reset?.email}. La actual dejará de funcionar.`}
        confirmLabel="Restablecer"
        onConfirm={async () => {
          if (!reset) return
          const r = await restablecerPassword(reset.id)
          if (!r.ok) {
            toast.error(r.error)
            return false
          }
          setGenerada({ email: reset.email, password: r.data.password })
        }}
      />

      {generada && <PasswordGenerada email={generada.email} password={generada.password} onClose={() => setGenerada(null)} />}
    </div>
  )
}
