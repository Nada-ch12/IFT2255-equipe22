// PlanSession (B2) : les demandes d'une personne étudiante pour une session (ex. « H27 »).
// Classe partagée par « Ajouter un cours » et « Retirer un cours ».

import { EtatDemande } from '../demandes/Demande.js';

export class PlanSession {
  constructor({ etudiantId, session, demandes = [] }) {
    this.etudiantId = etudiantId;
    this.session = session;
    this.demandes = [...demandes];
  }

  ajouter(demande) {
    this.demandes.push(demande);
  }

  /** Retire une demande confirmée : elle passe à RETIREE et reste dans l'historique. */
  retirer(demande, auteur, le) {
    demande.transitionner(EtatDemande.RETIREE, auteur, le);
  }

  trouver(demandeId) {
    return this.demandes.find((d) => d.id === demandeId) ?? null;
  }

  /** Crédits confirmés, plus les demandes en cours de traitement si demandé (E4). */
  creditsTotaux(inclureDemandes = false) {
    return this.demandes
      .filter((d) => d.estComptee() || (inclureDemandes && d.estEnCoursDeTraitement()))
      .reduce((total, d) => total + d.activite.credits, 0);
  }

  versJSON() {
    return {
      etudiantId: this.etudiantId,
      session: this.session,
      creditsConfirmes: this.creditsTotaux(false),
      creditsEnDemande: this.creditsTotaux(true) - this.creditsTotaux(false),
      demandes: this.demandes.map((d) => d.versJSON()),
    };
  }
}
