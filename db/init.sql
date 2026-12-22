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

-- Cas « Importer un relevé de notes » (B4 : préservation). Un import remplace le relevé précédent.
CREATE TABLE IF NOT EXISTS releve (
  etudiant_id    VARCHAR(64)  PRIMARY KEY,
  importe_le     TIMESTAMPTZ  NOT NULL,
  avertissements JSONB        NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS releve_cours (
  etudiant_id VARCHAR(64) NOT NULL REFERENCES releve (etudiant_id) ON DELETE CASCADE,
  sigle       VARCHAR(12) NOT NULL,
  note        VARCHAR(2)  NOT NULL,
  session     VARCHAR(3)  NOT NULL,
  reussi      BOOLEAN     NOT NULL,
  a_verifier  BOOLEAN     NOT NULL DEFAULT FALSE,
  PRIMARY KEY (etudiant_id, sigle)
);

-- Cas « Suggérer des cours » : profil de la personne étudiante (B4 : préservation).
CREATE TABLE IF NOT EXISTS profil (
  etudiant_id   VARCHAR(64) PRIMARY KEY,
  interets      JSONB        NOT NULL,
  disponibilite NUMERIC(4,1) NOT NULL,
  program_id    VARCHAR(20),
  gpa           NUMERIC(3,2)
);

-- Cas « Ajouter », « Postuler » et « Retirer » : demandes d'un plan de session (B4).
-- Une demande retirée n'est jamais supprimée : son état et son historique sont gardés.
CREATE TABLE IF NOT EXISTS demande (
  etudiant_id      VARCHAR(64) NOT NULL,
  session          VARCHAR(3)  NOT NULL,
  id               VARCHAR(64) NOT NULL,
  activite         JSONB       NOT NULL,
  etat             VARCHAR(12) NOT NULL CHECK (etat IN
    ('EN_ATTENTE', 'OFFRE_RECUE', 'CONFIRMEE', 'REFUSEE', 'EXPIREE', 'DECLINEE', 'ANNULEE', 'RETIREE')),
  cree_le          TIMESTAMPTZ NOT NULL,
  echeance_reponse TIMESTAMPTZ,
  interlocuteur    VARCHAR(120),
  historique       JSONB       NOT NULL DEFAULT '[]',
  PRIMARY KEY (etudiant_id, session, id)
);
