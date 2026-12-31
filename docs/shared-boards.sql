-- QuestBoard compartido: ejecutar una vez en el SQL Editor de Neon
-- (o aplicar la migración de Drizzle con `npm run db:migrate`).
-- Idempotente: se puede ejecutar más de una vez sin romper nada.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS shared_boards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invite_code_hash text NOT NULL UNIQUE,
  state jsonb NOT NULL,
  version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
