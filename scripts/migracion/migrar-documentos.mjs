// Copia los archivos del bucket "documentos/inventario" de Supabase al almacenamiento local (volumen /data en Railway).
//
// Uso (local o dentro del contenedor con `railway ssh`):
//   SUPABASE_URL=https://xxxx.supabase.co SUPABASE_SERVICE_ROLE_KEY=... STORAGE_DIR=/data \
//   node scripts/migracion/migrar-documentos.mjs
//
// Solo lee de Supabase. No sobrescribe archivos que ya existan en destino.
import { mkdir, writeFile, access } from "node:fs/promises"
import path from "node:path"

const url = process.env.SUPABASE_URL?.replace(/\/$/, "")
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
const storageDir = path.resolve(process.env.STORAGE_DIR || "./.storage")
const bucket = "documentos"
const prefix = "inventario"

if (!url || !key) {
  console.error("Faltan SUPABASE_URL y/o SUPABASE_SERVICE_ROLE_KEY")
  process.exit(1)
}

const headers = { Authorization: `Bearer ${key}`, apikey: key }
const dest = path.join(storageDir, bucket, prefix)
await mkdir(dest, { recursive: true })

async function list(offset) {
  const res = await fetch(`${url}/storage/v1/object/list/${bucket}`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ prefix, limit: 1000, offset, sortBy: { column: "name", order: "asc" } }),
  })
  if (!res.ok) throw new Error(`list ${res.status}: ${await res.text()}`)
  return res.json()
}

let objects = []
for (let offset = 0; ; offset += 1000) {
  const page = await list(offset)
  objects.push(...page.filter((o) => o.id)) // sin id = carpeta
  if (page.length < 1000) break
}
console.log(`Archivos en ${bucket}/${prefix}: ${objects.length}`)

let copied = 0, skipped = 0, failed = 0, bytes = 0
for (const obj of objects) {
  if (obj.name.includes("/") || obj.name.includes("..")) {
    console.warn(`  omitido (nombre inválido): ${obj.name}`)
    failed++
    continue
  }
  const target = path.join(dest, obj.name)
  try {
    await access(target)
    skipped++
    continue
  } catch {}
  const res = await fetch(`${url}/storage/v1/object/${bucket}/${prefix}/${encodeURIComponent(obj.name)}`, { headers })
  if (!res.ok) {
    console.error(`  ERROR ${res.status} ${obj.name}`)
    failed++
    continue
  }
  const buf = Buffer.from(await res.arrayBuffer())
  const expected = obj.metadata?.size
  if (typeof expected === "number" && expected !== buf.length) {
    console.error(`  ERROR tamaño ${obj.name}: esperado ${expected}, recibido ${buf.length}`)
    failed++
    continue
  }
  await writeFile(target, buf, { flag: "wx" })
  copied++
  bytes += buf.length
}

console.log(`Copiados: ${copied} (${(bytes / 1024 / 1024).toFixed(1)} MB), ya existían: ${skipped}, errores: ${failed}`)
process.exit(failed ? 1 : 0)
