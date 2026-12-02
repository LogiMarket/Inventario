"""Quita de un dump de esquema lo que solo existe en Supabase.

Elimina: políticas RLS, ENABLE ROW LEVEL SECURITY, llaves foráneas hacia auth.*,
SET de parámetros propios de Supabase y referencias a roles (anon/authenticated/service_role).
Uso: python3 -I limpiar-esquema.py entrada.sql > salida.sql
"""
import re
import sys

text = open(sys.argv[1], encoding="utf-8").read()

# Separar en sentencias (pg_dump termina cada sentencia con ';' al final de línea).
statements = re.split(r";\s*\n", text)
kept, dropped = [], []

for stmt in statements:
    s = stmt.strip()
    if not s:
        continue
    body = "\n".join(l for l in s.splitlines() if not l.strip().startswith("--")).strip()
    upper = body.upper()
    if (
        upper.startswith("CREATE POLICY")
        or "ROW LEVEL SECURITY" in upper
        or re.search(r"REFERENCES\s+AUTH\.", upper)
        or re.search(r"\b(ANON|AUTHENTICATED|SERVICE_ROLE)\b", upper)
        or upper.startswith("SET TRANSACTION_TIMEOUT")
        or upper.startswith("\\RESTRICT")
        or upper.startswith("\\UNRESTRICT")
    ):
        dropped.append(body)
        continue
    kept.append(s)

for d in dropped:
    print(f"[limpiar-esquema] omitido: {d.splitlines()[0][:100]}", file=sys.stderr)

print(";\n\n".join(kept) + ";\n")
