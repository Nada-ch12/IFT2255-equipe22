// RegleDoublon : une activité ne peut pas être deux fois active dans le même plan.
// Un cours déjà réussi donne un avertissement, sans bloquer.

import { RegleProgramme } from './RegleProgramme.js';
import { StatutVerification } from './ResultatRegle.js';

export class RegleDoublon extends RegleProgramme {
  constructor() {
    super('Doublon');
  }

  evaluer(etudiant, plan, activite) {
    const dejaActive = plan.demandes.some((d) => d.activite.id === activite.id && (d.estComptee() || d.estEnCoursDeTraitement()));
    if (dejaActive) return this.resultat(StatutVerification.NON_SATISFAIT, `${activite.titre} est déjà dans le plan de cette session.`, true);
    if (etudiant.aReussi(activite.id)) return this.resultat(StatutVerification.NON_SATISFAIT, `${activite.id} est déjà réussi selon votre relevé.`);
    return this.resultat(StatutVerification.SATISFAIT, "Cette activité n'est pas déjà dans le plan.");
  }
}
