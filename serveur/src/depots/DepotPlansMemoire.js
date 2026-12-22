// Dépôt des plans en mémoire : tests et serveur sans base de données.
// Les plans sont copiés à l'entrée et à la sortie : modifier un plan sans
// l'enregistrer ne change rien (même comportement que PostgreSQL).

import { Demande } from '../demandes/Demande.js';
import { PlanSession } from '../plans/PlanSession.js';

const cle = (etudiantId, session) => JSON.stringify([etudiantId, session]);

export class DepotPlansMemoire {
  #plans = new Map(); // [etudiantId, session] -> demandes en JSON

  /** Plan de la session ; un plan vide si aucune demande n'existe. */
  async obtenir(etudiantId, session) {
    const demandes = this.#plans.get(cle(etudiantId, session)) ?? [];
    return new PlanSession({ etudiantId, session, demandes: demandes.map((d) => new Demande(d)) });
  }

  async enregistrer(plan) {
    this.#plans.set(cle(plan.etudiantId, plan.session), plan.demandes.map((d) => d.versJSON()));
  }
}
