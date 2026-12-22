// Demande (B2) : une activité demandée par une personne étudiante, avec son état.
// Les transitions suivent le modèle d'états unique de la phase 2 (Etats_Demande).
// Classe partagée : « Ajouter un cours », « Postuler à une offre », « Retirer un cours ».

export const EtatDemande = Object.freeze({
  EN_ATTENTE: 'EN_ATTENTE',
  OFFRE_RECUE: 'OFFRE_RECUE',
  CONFIRMEE: 'CONFIRMEE',
  REFUSEE: 'REFUSEE',
  EXPIREE: 'EXPIREE',
  DECLINEE: 'DECLINEE',
  ANNULEE: 'ANNULEE',
  RETIREE: 'RETIREE',
});

const TRANSITIONS = Object.freeze({
  EN_ATTENTE: ['OFFRE_RECUE', 'REFUSEE', 'EXPIREE', 'ANNULEE'],
  OFFRE_RECUE: ['CONFIRMEE', 'DECLINEE', 'EXPIREE'],
  CONFIRMEE: ['RETIREE'],
});

export class TransitionInterdite extends Error {
  constructor(de, vers) {
    super(`Transition interdite : ${de} vers ${vers}.`);
    this.name = 'TransitionInterdite';
  }
}

export class Demande {
  /**
   * @param {object} champs
   * @param {{ id: string, titre: string, credits: number, type: string }} champs.activite
   * @param {{ de: string|null, vers: string, le: Date|string, auteur: string }[]} [champs.historique]
   */
  constructor({ id, activite, etat = EtatDemande.EN_ATTENTE, creeLe, echeanceReponse = null, interlocuteur = null, historique = [] }) {
    this.id = id;
    this.activite = { ...activite };
    this.etat = etat;
    this.creeLe = new Date(creeLe);
    this.echeanceReponse = echeanceReponse ? new Date(echeanceReponse) : null;
    this.interlocuteur = interlocuteur;
    this.historique = historique.map((c) => ({ ...c, le: new Date(c.le) }));
  }

  /** Change l'état et garde la trace (ChangementEtat). `le` vient de l'horloge injectée. */
  transitionner(vers, auteur, le) {
    if (!TRANSITIONS[this.etat]?.includes(vers)) throw new TransitionInterdite(this.etat, vers);
    this.historique.push({ de: this.etat, vers, le: new Date(le), auteur });
    this.etat = vers;
  }

  /** Les crédits ne sont « en cours » qu'à l'état CONFIRMEE (E6). */
  estComptee() {
    return this.etat === EtatDemande.CONFIRMEE;
  }

  /** Demande encore ouverte : ses crédits sont « en demande ». */
  estEnCoursDeTraitement() {
    return this.etat === EtatDemande.EN_ATTENTE || this.etat === EtatDemande.OFFRE_RECUE;
  }

  /** Demande encore ouverte dont l'échéance de réponse est passée (T11). */
  estEchue(maintenant) {
    return this.estEnCoursDeTraitement() && this.echeanceReponse !== null && maintenant > this.echeanceReponse;
  }

  versJSON() {
    return {
      id: this.id,
      activite: { ...this.activite },
      etat: this.etat,
      creeLe: this.creeLe.toISOString(),
      echeanceReponse: this.echeanceReponse?.toISOString() ?? null,
      interlocuteur: this.interlocuteur,
      historique: this.historique.map((c) => ({ ...c, le: c.le.toISOString() })),
    };
  }
}
