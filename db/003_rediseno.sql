-- Rediseño: roles de usuario, áreas, inventario físico/tecnológico, categorías y bitácora.

-- ── Usuarios: nombre, rol y estado ─────────────────────────────────────────────
ALTER TABLE usuarios ADD COLUMN nombre TEXT;
ALTER TABLE usuarios ADD COLUMN rol TEXT NOT NULL DEFAULT 'lector'
  CHECK (rol IN ('admin', 'editor', 'lector'));
ALTER TABLE usuarios ADD COLUMN activo BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE usuarios ADD COLUMN ultimo_acceso TIMESTAMPTZ;

-- Los usuarios existentes ya podían editar todo: conservan ese permiso.
UPDATE usuarios SET rol = 'editor';
UPDATE usuarios SET rol = 'admin' WHERE email = 'bryan.mejia@logimarket.com.mx';
-- Si ese correo no existe, el usuario más antiguo queda como administrador.
UPDATE usuarios SET rol = 'admin'
WHERE NOT EXISTS (SELECT 1 FROM usuarios WHERE rol = 'admin')
  AND id = (SELECT id FROM usuarios ORDER BY created_at LIMIT 1);

-- ── Áreas ──────────────────────────────────────────────────────────────────────
CREATE TABLE areas (
  id SERIAL PRIMARY KEY,
  nombre TEXT NOT NULL UNIQUE CHECK (btrim(nombre) <> ''),
  descripcion TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

UPDATE inventario SET area = btrim(area) WHERE area <> btrim(area);
INSERT INTO areas (nombre)
SELECT DISTINCT area FROM inventario WHERE area IS NOT NULL AND area <> ''
ON CONFLICT DO NOTHING;

ALTER TABLE inventario
  ADD CONSTRAINT inventario_area_fk FOREIGN KEY (area) REFERENCES areas (nombre) ON UPDATE CASCADE;

-- ── Inventario: tipo, categoría y datos adicionales ────────────────────────────
ALTER TABLE inventario ADD COLUMN tipo TEXT NOT NULL DEFAULT 'tecnologico'
  CHECK (tipo IN ('tecnologico', 'fisico'));
ALTER TABLE inventario ADD COLUMN categoria TEXT;
ALTER TABLE inventario ADD COLUMN marca TEXT;
ALTER TABLE inventario ADD COLUMN ubicacion TEXT;
ALTER TABLE inventario ADD COLUMN fecha_adquisicion DATE;
ALTER TABLE inventario ADD COLUMN costo NUMERIC(12, 2) CHECK (costo IS NULL OR costo >= 0);
ALTER TABLE inventario ADD COLUMN especificaciones JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE inventario ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT now();
UPDATE inventario SET updated_at = created_at;

-- Clasificación inicial de lo existente (editable después desde el sistema).
UPDATE inventario SET tipo = 'fisico'
WHERE objeto ~* '(cafetera|anteojos|lupa|silla|escritorio|mesa|archivero|mueble|gabinete|locker|pizarr|estante|anaquel|sill[oó]n|librero|ventilador|extintor)';

UPDATE inventario SET categoria = CASE
  WHEN objeto ~* 'cargador|eliminador|cable' THEN 'Cargadores y cables'
  WHEN objeto ~* 'laptop|macbook|cpu|equipo acer|aspire' THEN 'Computadoras'
  WHEN objeto ~* 'monitor|pantalla|tv ' OR objeto ~* '^tv' THEN 'Monitores y pantallas'
  WHEN objeto ~* 'celular|honor|redmi|poco|oppo|huawei|motorola|xiaomi|samsung a' THEN 'Celulares'
  WHEN objeto ~* 'tablet|idea tab' THEN 'Tablets'
  WHEN objeto ~* 'impresora|toner|cartucho|etiquet|paperang|niimbot' THEN 'Impresión y etiquetado'
  WHEN objeto ~* 'router|switch|modem|deco|extensor|repetidor|ap tp|tarjeta de red|poe|mikrotik|cisco|tester|tonos|probador' THEN 'Redes'
  WHEN objeto ~* 'teclado|mouse|hub|adaptador|c[aá]mara web|filtro de privacidad|monitor mount|control remoto' THEN 'Periféricos'
  WHEN objeto ~* 'aud[ií]fonos|auriculares|jabra|freebuds|speak' THEN 'Audio'
  WHEN objeto ~* 'no ?br[ae]ke?|ups|regulador|voltage|voltaje|multicontacto|power socket|compensador' THEN 'Energía'
  WHEN objeto ~* 'esc[aá]ner|lector|barcode|bar code' THEN 'Escáneres'
  WHEN objeto ~* 'hdd|disco' THEN 'Almacenamiento'
  WHEN objeto ~* 'tel[eé]fono' THEN 'Telefonía'
  WHEN objeto ~* 'checador|videoportero|dvr' THEN 'Seguridad y acceso'
  WHEN tipo = 'fisico' THEN 'Mobiliario y equipo'
  ELSE 'Otros'
END;

CREATE INDEX inventario_tipo_idx ON inventario (tipo);
CREATE INDEX inventario_area_idx ON inventario (area);

-- ── Bitácora de cambios ────────────────────────────────────────────────────────
CREATE TABLE auditoria (
  id BIGSERIAL PRIMARY KEY,
  usuario_id UUID,
  usuario_email TEXT,
  accion TEXT NOT NULL,
  entidad TEXT NOT NULL,
  entidad_id TEXT,
  descripcion TEXT,
  detalle JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX auditoria_entidad_idx ON auditoria (entidad, entidad_id);
CREATE INDEX auditoria_fecha_idx ON auditoria (created_at DESC);
