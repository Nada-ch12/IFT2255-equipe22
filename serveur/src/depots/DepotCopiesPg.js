// Dépôt des copies Planifium dans PostgreSQL (table copie_planifium, voir db/init.sql).
// Même interface que DepotCopiesMemoire. Les copies précédentes sont gardées (B4).

import { CopiePlanifium } from '../planifium/CopiePlanifium.js';

export class DepotCopiesPg {
  #pool;

  constructor(pool) {
    this.#pool = pool;
  }

  async enregistrer(copie) {
    await this.#pool.query(
      `INSERT INTO copie_planifium (sigle, json_brut, updated_at, importe_le, statut_analyse, a_verifier)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [copie.sigle, JSON.stringify(copie.jsonBrut), copie.updatedAt, copie.importeLe, copie.statutAnalyse, copie.aVerifier],
    );
  }

  async derniereCopie(sigle) {
    const { rows } = await this.#pool.query(
      `SELECT * FROM copie_planifium WHERE sigle = $1 ORDER BY importe_le DESC, id DESC LIMIT 1`,
      [sigle],
    );
    return rows[0] ? versCopie(rows[0]) : null;
  }

  async historique(sigle) {
    const { rows } = await this.#pool.query(
      `SELECT * FROM copie_planifium WHERE sigle = $1 ORDER BY importe_le DESC, id DESC`,
      [sigle],
    );
    return rows.map(versCopie);
  }
}

function versCopie(ligne) {
  return new CopiePlanifium({
    sigle: ligne.sigle,
    jsonBrut: ligne.json_brut,
    updatedAt: ligne.updated_at,
    importeLe: ligne.importe_le,
    statutAnalyse: ligne.statut_analyse,
    aVerifier: ligne.a_verifier,
  });
}
