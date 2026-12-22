// ResultatRegle (B2) : résultat d'une règle, à trois valeurs.

export const StatutVerification = Object.freeze({
  SATISFAIT: 'SATISFAIT',
  NON_SATISFAIT: 'NON_SATISFAIT',
  INCONNU: 'INCONNU',
});

export class ResultatRegle {
  constructor({ regle, statut, message, bloquant = false }) {
    this.regle = regle;
    this.statut = statut;
    this.message = message;
    this.bloquant = bloquant;
  }
}
