// ReglePlafondCredits (B2, E4) : crédits confirmés + demandes en attente + nouvelle activité.
// Atteindre exactement le plafond est permis (T07) ; le dépasser bloque la demande (T08).

import { RegleProgramme } from './RegleProgramme.js';
import { StatutVerification } from './ResultatRegle.js';

export const PLAFOND_CREDITS = 18; // Règlement du baccalauréat en informatique, art. 6.3 (R8)

export class ReglePlafondCredits extends RegleProgramme {
  constructor({ plafond = PLAFOND_CREDITS } = {}) {
    super('Plafond de crédits');
    this.plafond = plafond;
  }

  evaluer(etudiant, plan, activite) {
    if (!Number.isFinite(activite.credits)) {
      return this.resultat(StatutVerification.INCONNU, 'Nombre de crédits inconnu : plafond impossible à vérifier.');
    }
    const enAttente = plan.creditsTotaux(true) - plan.creditsTotaux(false);
    const total = plan.creditsTotaux(true) + activite.credits;
    const detail = enAttente > 0 ? ` (dont ${enAttente} en attente)` : '';
    const message = `${total} crédits sur un plafond de ${this.plafond}${detail}.`;
    return total <= this.plafond
      ? this.resultat(StatutVerification.SATISFAIT, message)
      : this.resultat(StatutVerification.NON_SATISFAIT, message, true);
  }
}
