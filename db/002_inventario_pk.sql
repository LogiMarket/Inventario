-- Llave primaria agregada tras migrar (en Supabase la tabla no la tenía).
ALTER TABLE inventario ADD CONSTRAINT inventario_pkey PRIMARY KEY (id);
