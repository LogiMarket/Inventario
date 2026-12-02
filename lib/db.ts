import "server-only"
import { Pool, types } from "pg"

// DATE (1082): devolver el texto tal cual (YYYY-MM-DD) para evitar desfases de zona horaria.
types.setTypeParser(1082, (v) => v)
// BIGINT (20): los ids caben en un Number.
types.setTypeParser(20, (v) => Number.parseInt(v, 10))
// TIMESTAMP / TIMESTAMPTZ: devolver ISO 8601 en lugar de Date para que sea serializable al cliente.
types.setTypeParser(1114, (v) => new Date(v + "Z").toISOString())
types.setTypeParser(1184, (v) => new Date(v).toISOString())

const globalForDb = globalThis as unknown as { pgPool?: Pool }

export const pool =
  globalForDb.pgPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
  })

if (process.env.NODE_ENV !== "production") globalForDb.pgPool = pool
