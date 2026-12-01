-- Usuarios de la aplicación (reemplaza a auth.users de Supabase).
-- password_hash es bcrypt; los hashes de Supabase ($2a$...) son compatibles.
CREATE TABLE IF NOT EXISTS usuarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
