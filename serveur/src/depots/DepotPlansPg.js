// Dépôt des plans dans PostgreSQL (table demande, voir db/init.sql).
// Même interface que DepotPlansMemoire.

import { Demande } from '../demandes/Demande.js';
import { PlanSession } from '../plans/PlanSession.js';

export class DepotPlansPg {
  #pool;

  constructor(pool) {
    this.#pool = pool;
  }

  async obtenir(etudiantId, session) {
    const { rows } = await this.#pool.query(
      'SELECT * FROM demande WHERE etudiant_id = $1 AND session = $2 ORDER BY cree_le, id',
      [etudiantId, session],
    );
    return new PlanSession({ etudiantId, session, demandes: rows.map(versDemande) });
  }

  /** Plans qui contiennent au moins une demande ouverte dont l'échéance est passée. */
  async plansAvecEcheancePassee(maintenant) {
    const { rows } = await this.#pool.query(
      `SELECT DISTINCT etudiant_id, session FROM demande
       WHERE etat IN ('EN_ATTENTE', 'OFFRE_RECUE') AND echeance_reponse < $1`,
      [maintenant],
    );
    return Promise.all(rows.map((r) => this.obtenir(r.etudiant_id, r.session)));
  }

  /** Ajoute les nouvelles demandes et met à jour les autres, en une seule transaction. */
  async enregistrer(plan) {
    const client = await this.#pool.connect();
    try {
      await client.query('BEGIN');
      for (const d of plan.demandes) {
        await client.query(
          `INSERT INTO demande (etudiant_id, session, id, activite, etat, cree_le, echeance_reponse, interlocuteur, historique)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (etudiant_id, session, id) DO UPDATE
             SET etat = EXCLUDED.etat, echeance_reponse = EXCLUDED.echeance_reponse,
                 interlocuteur = EXCLUDED.interlocuteur, historique = EXCLUDED.historique`,
          [plan.etudiantId, plan.session, d.id, JSON.stringify(d.activite), d.etat, d.creeLe,
            d.echeanceReponse, d.interlocuteur, JSON.stringify(d.historique)],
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
}

function versDemande(r) {
  return new Demande({
    id: r.id,
    activite: r.activite,
    etat: r.etat,
    creeLe: r.cree_le,
    echeanceReponse: r.echeance_reponse,
    interlocuteur: r.interlocuteur,
    historique: r.historique,
  });
}
