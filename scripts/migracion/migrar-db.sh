#!/usr/bin/env bash
# Migra la tabla inventario y los usuarios de Supabase a un Postgres limpio.
#
# Uso:
#   SOURCE_DATABASE_URL='postgresql://...supabase...' \
#   TARGET_DATABASE_URL='postgresql://...railway...' \
#   OUT_DIR=./respaldo \
#   scripts/migracion/migrar-db.sh
#
# - No modifica Supabase (solo lecturas).
# - Aborta si el destino ya tiene las tablas, para no duplicar datos.
# - Deja un respaldo completo en OUT_DIR.
set -euo pipefail

: "${SOURCE_DATABASE_URL:?Falta SOURCE_DATABASE_URL}"
: "${TARGET_DATABASE_URL:?Falta TARGET_DATABASE_URL}"
OUT_DIR="${OUT_DIR:-./respaldo-supabase-$(date +%Y%m%d-%H%M%S)}"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
mkdir -p "$OUT_DIR"

# SOURCE_ROLE: rol al que cambiar tras conectar (p. ej. "postgres" con el login temporal del CLI de Supabase).
DUMP_ROLE=()
if [ -n "${SOURCE_ROLE:-}" ]; then DUMP_ROLE=(--role="$SOURCE_ROLE"); fi
src_psql() {
  if [ -n "${SOURCE_ROLE:-}" ]; then
    psql "$SOURCE_DATABASE_URL" -X -q -v ON_ERROR_STOP=1 -c "SET ROLE \"$SOURCE_ROLE\"" "$@"
  else
    psql "$SOURCE_DATABASE_URL" -X -q -v ON_ERROR_STOP=1 "$@"
  fi
}

echo "==> 1. Respaldo completo de Supabase (esquemas public y auth) en $OUT_DIR"
if ! pg_dump "$SOURCE_DATABASE_URL" ${DUMP_ROLE[@]+"${DUMP_ROLE[@]}"} --no-owner --no-privileges -n public -n auth -n storage -Fc -f "$OUT_DIR/supabase-completo.dump"; then
  echo "   AVISO: respaldo completo de auth/storage no disponible; se intenta solo public"
  pg_dump "$SOURCE_DATABASE_URL" ${DUMP_ROLE[@]+"${DUMP_ROLE[@]}"} --no-owner --no-privileges -n public -Fc -f "$OUT_DIR/supabase-public.dump"
fi

echo "==> 2. Esquema de public.inventario"
pg_dump "$SOURCE_DATABASE_URL" ${DUMP_ROLE[@]+"${DUMP_ROLE[@]}"} --schema-only --no-owner --no-privileges --no-comments \
  -t public.inventario -f "$OUT_DIR/inventario-esquema-original.sql"
python3 -I "$HERE/limpiar-esquema.py" "$OUT_DIR/inventario-esquema-original.sql" > "$OUT_DIR/inventario-esquema.sql"

echo "==> 3. Datos de public.inventario"
pg_dump "$SOURCE_DATABASE_URL" ${DUMP_ROLE[@]+"${DUMP_ROLE[@]}"} --data-only --no-owner --no-privileges \
  -t public.inventario -f "$OUT_DIR/inventario-datos-original.sql"
# Quitar comandos de pg_dump >= 17 que un servidor más antiguo no reconoce.
grep -vE '^(\\restrict|\\unrestrict|SET transaction_timeout)' "$OUT_DIR/inventario-datos-original.sql" > "$OUT_DIR/inventario-datos.sql"

echo "==> 4. Usuarios (auth.users -> CSV)"
src_psql -c "\copy (
  SELECT id, lower(email), encrypted_password, created_at
  FROM auth.users
  WHERE deleted_at IS NULL AND email IS NOT NULL
    AND encrypted_password IS NOT NULL AND encrypted_password <> ''
  ORDER BY created_at
) TO '$OUT_DIR/usuarios.csv' WITH CSV"

echo "==> 5. Verificando que el destino esté vacío"
EXISTING=$(psql "$TARGET_DATABASE_URL" -tAc "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_name IN ('inventario','usuarios')")
if [ "$EXISTING" != "0" ]; then
  echo "ERROR: el destino ya tiene las tablas inventario/usuarios. Abortando para no duplicar." >&2
  exit 1
fi

echo "==> 6. Restaurando en destino (una sola transacción)"
psql "$TARGET_DATABASE_URL" -v ON_ERROR_STOP=1 --single-transaction -q \
  -f "$ROOT/db/001_usuarios.sql" \
  -f "$OUT_DIR/inventario-esquema.sql" \
  -f "$OUT_DIR/inventario-datos.sql" \
  -c "\copy public.usuarios (id, email, password_hash, created_at) FROM '$OUT_DIR/usuarios.csv' WITH CSV"

echo "==> 7. Validación"
SRC_INV=$(src_psql -tAc "SELECT count(*) FROM public.inventario")
DST_INV=$(psql "$TARGET_DATABASE_URL" -tAc "SELECT count(*) FROM public.inventario")
SRC_USR=$(wc -l < "$OUT_DIR/usuarios.csv" | tr -d ' ')
DST_USR=$(psql "$TARGET_DATABASE_URL" -tAc "SELECT count(*) FROM public.usuarios")
SRC_SUM=$(src_psql -tAc "SELECT md5(string_agg(t::text, '|' ORDER BY id)) FROM public.inventario t")
DST_SUM=$(psql "$TARGET_DATABASE_URL" -tAc "SELECT md5(string_agg(t::text, '|' ORDER BY id)) FROM public.inventario t")
echo "   inventario: origen=$SRC_INV destino=$DST_INV"
echo "   usuarios:   origen=$SRC_USR destino=$DST_USR"
echo "   checksum inventario: origen=$SRC_SUM destino=$DST_SUM"
if [ "$SRC_INV" != "$DST_INV" ] || [ "$SRC_USR" != "$DST_USR" ] || [ "$SRC_SUM" != "$DST_SUM" ]; then
  echo "ERROR: los datos no coinciden" >&2
  exit 1
fi
echo "OK: migración de base de datos validada."
