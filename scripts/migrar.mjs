// Aplica en orden las migraciones db/NNN_*.sql que aún no estén registradas en la tabla "migraciones".
// Cada archivo corre en su propia transacción.
//
// Uso:  DATABASE_URL=postgresql://... node scripts/migrar.mjs [--dry-run]
import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import pg from "pg"

const dryRun = process.argv.includes("--dry-run")
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "db")
const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
await client.connect()

try {
  await client.query(`CREATE TABLE IF NOT EXISTS migraciones (
    nombre TEXT PRIMARY KEY,
    aplicada TIMESTAMPTZ NOT NULL DEFAULT now()
  )`)

  // Bases creadas antes de este sistema: 001 y 002 se aplicaron a mano durante la migración desde Supabase.
  const { rows: legacy } = await client.query(`SELECT
    to_regclass('public.usuarios') IS NOT NULL AS usuarios,
    EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'inventario_pkey') AS pk`)
  if (legacy[0].usuarios) {
    await client.query("INSERT INTO migraciones (nombre) VALUES ('001_usuarios.sql') ON CONFLICT DO NOTHING")
  }
  if (legacy[0].pk) {
    await client.query("INSERT INTO migraciones (nombre) VALUES ('002_inventario_pk.sql') ON CONFLICT DO NOTHING")
  }

  const { rows } = await client.query("SELECT nombre FROM migraciones")
  const done = new Set(rows.map((r) => r.nombre))
  const files = (await readdir(dir)).filter((f) => /^\d{3}_.+\.sql$/.test(f)).sort()
  const pending = files.filter((f) => !done.has(f))

  if (pending.length === 0) {
    console.log("Sin migraciones pendientes.")
  }
  for (const file of pending) {
    if (dryRun) {
      console.log(`[dry-run] pendiente: ${file}`)
      continue
    }
    const sql = await readFile(path.join(dir, file), "utf8")
    console.log(`Aplicando ${file}...`)
    await client.query("BEGIN")
    try {
      await client.query(sql)
      await client.query("INSERT INTO migraciones (nombre) VALUES ($1)", [file])
      await client.query("COMMIT")
      console.log(`  OK ${file}`)
    } catch (err) {
      await client.query("ROLLBACK")
      console.error(`  ERROR en ${file}: ${err.message}`)
      process.exitCode = 1
      break
    }
  }
} finally {
  await client.end()
}
