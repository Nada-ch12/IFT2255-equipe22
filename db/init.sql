-- Schéma initial (exécuté une seule fois par le conteneur PostgreSQL, au premier démarrage).
-- Chaque cas d'utilisation ajoute ses tables ici (B4). Pour repartir de zéro :
--   docker compose down -v

CREATE TABLE IF NOT EXISTS copie_planifium (
  id             SERIAL PRIMARY KEY,
  sigle          VARCHAR(12)  NOT NULL,
  json_brut      JSONB        NOT NULL,
  updated_at     TIMESTAMPTZ,
  importe_le     TIMESTAMPTZ  NOT NULL,
  statut_analyse VARCHAR(20)  NOT NULL CHECK (statut_analyse IN ('EXACT', 'MANUEL', 'NON_INTERPRETE')),
  a_verifier     BOOLEAN      NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_copie_planifium_sigle ON copie_planifium (sigle, importe_le DESC);
