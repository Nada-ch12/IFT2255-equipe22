// RegleChargeHebdo (B2, annexe) : compare la charge du plan à la disponibilité déclarée.
// Elle avertit sans bloquer : la personne reste libre de son choix.

import { chargeDe } from '../catalogue/Activite.js';
import { RegleProgramme } from './RegleProgramme.js';
import { StatutVerification } from './ResultatRegle.js';

export class RegleChargeHebdo extends RegleProgramme {
  constructor() {
    super('Charge de travail');
  }

  evaluer(etudiant, plan, activite) {
    const total = plan.demandes
      .filter((d) => d.estComptee() || d.estEnCoursDeTraitement())
      .reduce((somme, d) => somme + chargeDe(d.activite), chargeDe(activite));
    const disponibilite = etudiant.disponibiliteHebdo;
    if (disponibilite === null) {
      return this.resultat(StatutVerification.INCONNU, `Charge estimée à ${total} h par semaine ; aucune disponibilité dans votre profil.`);
    }
    const message = `Charge estimée à ${total} h par semaine, pour ${disponibilite} h de disponibilité.`;
    return this.resultat(total <= disponibilite ? StatutVerification.SATISFAIT : StatutVerification.NON_SATISFAIT, message);
  }
}
