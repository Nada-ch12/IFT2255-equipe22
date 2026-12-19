// Dépôt des profils dans PostgreSQL (table profil, voir db/init.sql).

import { Profil } from '../profils/Profil.js';

export class DepotProfilsPg {
  #pool;

  constructor(pool) {
    this.#pool = pool;
  }

  async enregistrer(p) {
    await this.#pool.query(
      `INSERT INTO profil (etudiant_id, interets, disponibilite, program_id, gpa)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (etudiant_id) DO UPDATE
         SET interets = EXCLUDED.interets, disponibilite = EXCLUDED.disponibilite,
             program_id = EXCLUDED.program_id, gpa = EXCLUDED.gpa`,
      [p.etudiantId, JSON.stringify(p.interets), p.disponibilite, p.programId, p.gpa],
    );
  }

  async obtenir(etudiantId) {
    const { rows } = await this.#pool.query('SELECT * FROM profil WHERE etudiant_id = $1', [etudiantId]);
    if (!rows[0]) return null;
    const r = rows[0];
    return new Profil({
      etudiantId: r.etudiant_id,
      interets: r.interets,
      disponibilite: Number(r.disponibilite),
      programId: r.program_id,
      gpa: r.gpa === null ? null : Number(r.gpa),
    });
  }
}
