// Catálogos compartidos entre servidor y cliente.

export type Tipo = "tecnologico" | "fisico"
export type Rol = "admin" | "editor" | "lector"

export const TIPOS: Record<Tipo, { label: string; plural: string; descripcion: string }> = {
  tecnologico: {
    label: "Tecnológico",
    plural: "Equipo tecnológico",
    descripcion: "Computadoras, celulares, redes, periféricos y accesorios",
  },
  fisico: {
    label: "Físico",
    plural: "Activo físico",
    descripcion: "Mobiliario, herramientas y equipo de oficina",
  },
}

export function isTipo(v: unknown): v is Tipo {
  return v === "tecnologico" || v === "fisico"
}

export const ESTADOS = [
  { value: "activo", label: "Activo", className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 ring-emerald-500/30" },
  { value: "en_reparacion", label: "En reparación", className: "bg-amber-500/15 text-amber-700 dark:text-amber-300 ring-amber-500/30" },
  { value: "regresa_al_almacen", label: "En almacén", className: "bg-sky-500/15 text-sky-700 dark:text-sky-300 ring-sky-500/30" },
  { value: "dado_de_baja", label: "Dado de baja", className: "bg-rose-500/15 text-rose-700 dark:text-rose-300 ring-rose-500/30" },
] as const

export function estadoInfo(value: string | null | undefined) {
  return (
    ESTADOS.find((e) => e.value === value) ?? {
      value: value ?? "",
      label: "Sin estado",
      className: "bg-muted text-muted-foreground ring-border",
    }
  )
}

export const CATEGORIAS: Record<Tipo, string[]> = {
  tecnologico: [
    "Computadoras",
    "Monitores y pantallas",
    "Celulares",
    "Tablets",
    "Periféricos",
    "Cargadores y cables",
    "Redes",
    "Impresión y etiquetado",
    "Audio",
    "Energía",
    "Escáneres",
    "Almacenamiento",
    "Telefonía",
    "Seguridad y acceso",
    "Otros",
  ],
  fisico: ["Mobiliario y equipo", "Herramientas", "Electrodomésticos", "Vehículos", "Decoración", "Otros"],
}

/** Campos de especificaciones que se piden según el tipo de activo. */
export const ESPECIFICACIONES: Record<Tipo, { key: string; label: string; placeholder?: string }[]> = {
  tecnologico: [
    { key: "procesador", label: "Procesador", placeholder: "Intel Core i5-1235U" },
    { key: "ram", label: "Memoria RAM", placeholder: "16 GB" },
    { key: "almacenamiento", label: "Almacenamiento", placeholder: "512 GB SSD" },
    { key: "sistema_operativo", label: "Sistema operativo", placeholder: "Windows 11 Pro" },
    { key: "imei", label: "IMEI / Línea", placeholder: "Solo celulares" },
    { key: "mac", label: "Dirección MAC", placeholder: "00:1A:2B:3C:4D:5E" },
  ],
  fisico: [
    { key: "material", label: "Material", placeholder: "Madera, metal…" },
    { key: "color", label: "Color", placeholder: "Negro" },
    { key: "dimensiones", label: "Dimensiones", placeholder: "120 × 60 × 75 cm" },
    { key: "proveedor", label: "Proveedor", placeholder: "Office Depot" },
  ],
}

export const ROLES: Record<Rol, { label: string; descripcion: string }> = {
  admin: { label: "Administrador", descripcion: "Todo, incluidos usuarios, áreas y bitácora" },
  editor: { label: "Editor", descripcion: "Crea, edita y elimina activos y documentos" },
  lector: { label: "Lector", descripcion: "Solo consulta, descarga e imprime etiquetas" },
}

export function puedeEditar(rol: Rol) {
  return rol === "admin" || rol === "editor"
}

/** Folio visible del activo, derivado del id. */
export function folio(id: number, tipo: Tipo | string) {
  return `${tipo === "fisico" ? "AF" : "AT"}-${String(id).padStart(5, "0")}`
}

export interface Activo {
  id: number
  created_at: string
  updated_at: string
  tipo: Tipo
  categoria: string | null
  responsable: string
  area: string
  objeto: string | null
  marca: string | null
  modelo: string | null
  codigo_barras: string | null
  ubicacion: string | null
  estado_equipo: string | null
  garantia: string | null
  fecha_garantia: string | null
  fecha_adquisicion: string | null
  costo: string | null
  observaciones: string | null
  especificaciones: Record<string, string>
}

export interface Usuario {
  id: string
  email: string
  nombre: string | null
  rol: Rol
  activo: boolean
  created_at: string
  ultimo_acceso: string | null
}

/** Formatea una fecha "YYYY-MM-DD" (o ISO) sin desfase de zona horaria: 15/01/2027. */
export function formatoFecha(value: string | null | undefined) {
  const m = value?.match(/^(\d{4})-(\d{2})-(\d{2})/)
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "—"
}

export function formatoMoneda(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return "—"
  return Number(value).toLocaleString("es-MX", { style: "currency", currency: "MXN" })
}
