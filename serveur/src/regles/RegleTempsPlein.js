// RegleTempsPlein (B2, E9) : avertit quand un retrait laisse le plan sous le seuil.
// Elle avertit sans bloquer, et n'annonce jamais de perte d'aide financière (T15).

import { ResultatRegle, StatutVerification } from './ResultatRegle.js';

export const SEUIL_TEMPS_PLEIN = 12; // Règlement du baccalauréat en informatique, art. 6.3 (R8)

export class RegleTempsPlein {
  constructor({ seuil = SEUIL_TEMPS_PLEIN } = {}) {
    this.seuil = seuil;
  }

  /** @returns {ResultatRegle} effet du retrait de `demande` sur le statut à temps plein */
  evaluerRetrait(plan, demande) {
    const avant = plan.creditsTotaux(false);
    const apres = avant - demande.activite.credits;
    if (apres >= this.seuil) {
      return new ResultatRegle({
        regle: 'Temps plein',
        statut: StatutVerification.SATISFAIT,
        message: `Votre plan reste à temps plein (${apres} crédits, seuil de ${this.seuil}).`,
      });
    }
    const verbe = avant >= this.seuil ? 'passerait' : 'resterait';
    return new ResultatRegle({
      regle: 'Temps plein',
      statut: StatutVerification.NON_SATISFAIT,
      message: `Votre plan ${verbe} sous le seuil de temps plein (${apres} sur ${this.seuil}).`,
    });
  }
}
