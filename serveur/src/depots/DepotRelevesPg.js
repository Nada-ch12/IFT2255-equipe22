// Dépôt des relevés dans PostgreSQL (tables releve et releve_cours, voir db/init.sql).
// Même interface que DepotRelevesMemoire. Un import remplace le relevé précédent.

import { Releve } from '../releves/Releve.js';

export class DepotRelevesPg {
  #pool;

  constructor(pool) {
    this.#pool = pool;
  }

  async remplacer(releve) {
    const client = await this.#pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('DELETE FROM releve WHERE etudiant_id = $1', [releve.etudiantId]);
      await client.query(
        'INSERT INTO releve (etudiant_id, importe_le, avertissements) VALUES ($1, $2, $3)',
        [releve.etudiantId, releve.importeLe, JSON.stringify(releve.avertissements)],
      );
      for (const c of releve.cours) {
        await client.query(
          `INSERT INTO releve_cours (etudiant_id, sigle, note, session, reussi, a_verifier)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [releve.etudiantId, c.sigle, c.note, c.session, c.reussi, c.aVerifier],
        );
      }
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }

  async obtenir(etudiantId) {
    const entete = await this.#pool.query('SELECT * FROM releve WHERE etudiant_id = $1', [etudiantId]);
    if (entete.rows.length === 0) return null;
    const cours = await this.#pool.query(
      'SELECT sigle, note, session, reussi, a_verifier FROM releve_cours WHERE etudiant_id = $1 ORDER BY sigle',
      [etudiantId],
    );
    return new Releve({
      etudiantId,
      importeLe: entete.rows[0].importe_le,
      avertissements: entete.rows[0].avertissements,
      cours: cours.rows.map((r) => ({ sigle: r.sigle, note: r.note, session: r.session, reussi: r.reussi, aVerifier: r.a_verifier })),
    });
  }
}
