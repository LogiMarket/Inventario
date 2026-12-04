import "server-only"
import { pool } from "./db"
import type { Activo } from "./catalogos"

export interface Resumen {
  total: number
  tecnologico: number
  fisico: number
  areas: number
  porEstado: { estado: string | null; total: number }[]
  porArea: { area: string; tecnologico: number; fisico: number; total: number }[]
  porCategoria: { categoria: string; total: number }[]
  garantiasVigentes: number
  porVencer: Pick<Activo, "id" | "tipo" | "objeto" | "responsable" | "area" | "fecha_garantia" | "categoria">[]
  recientes: Pick<Activo, "id" | "tipo" | "objeto" | "responsable" | "area" | "created_at" | "categoria" | "estado_equipo">[]
  actividad: {
    id: number
    usuario_email: string | null
    accion: string
    entidad: string
    entidad_id: string | null
    descripcion: string | null
    created_at: string
  }[]
}

export async function obtenerResumen(): Promise<Resumen> {
  const [totales, estados, areas, categorias, garantias, porVencer, recientes, actividad] = await Promise.all([
    pool.query(`SELECT count(*)::int AS total,
        count(*) FILTER (WHERE tipo = 'tecnologico')::int AS tecnologico,
        count(*) FILTER (WHERE tipo = 'fisico')::int AS fisico,
        (SELECT count(*)::int FROM areas) AS areas
      FROM inventario`),
    pool.query("SELECT estado_equipo AS estado, count(*)::int AS total FROM inventario GROUP BY 1 ORDER BY 2 DESC"),
    pool.query(`SELECT area,
        count(*) FILTER (WHERE tipo = 'tecnologico')::int AS tecnologico,
        count(*) FILTER (WHERE tipo = 'fisico')::int AS fisico,
        count(*)::int AS total
      FROM inventario GROUP BY area ORDER BY total DESC LIMIT 10`),
    pool.query(
      "SELECT coalesce(categoria, 'Otros') AS categoria, count(*)::int AS total FROM inventario GROUP BY 1 ORDER BY 2 DESC",
    ),
    pool.query("SELECT count(*)::int AS n FROM inventario WHERE fecha_garantia >= current_date"),
    pool.query(`SELECT id, tipo, objeto, responsable, area, fecha_garantia, categoria FROM inventario
      WHERE fecha_garantia BETWEEN current_date AND current_date + 60 ORDER BY fecha_garantia LIMIT 8`),
    pool.query(`SELECT id, tipo, objeto, responsable, area, created_at, categoria, estado_equipo FROM inventario
      ORDER BY created_at DESC, id DESC LIMIT 6`),
    pool.query(`SELECT id, usuario_email, accion, entidad, entidad_id, descripcion, created_at FROM auditoria
      ORDER BY created_at DESC LIMIT 8`),
  ])
  return {
    ...totales.rows[0],
    porEstado: estados.rows,
    porArea: areas.rows,
    porCategoria: categorias.rows,
    garantiasVigentes: garantias.rows[0].n,
    porVencer: porVencer.rows,
    recientes: recientes.rows,
    actividad: actividad.rows,
  }
}
