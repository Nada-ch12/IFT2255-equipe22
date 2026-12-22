// RegleProgramme (B2, abstraite) : contrat commun des règles vérifiées avant un ajout.
// evaluer() ne modifie rien et renvoie un résultat à trois valeurs.

import { ResultatRegle } from './ResultatRegle.js';

export class RegleProgramme {
  constructor(libelle) {
    if (new.target === RegleProgramme) throw new TypeError('RegleProgramme est abstraite.');
    this.libelle = libelle;
  }

  /**
   * @abstract
   * @param {import('../profils/Etudiant.js').Etudiant} etudiant
   * @param {import('../plans/PlanSession.js').PlanSession} plan
   * @param {import('../catalogue/Activite.js').Activite} activite
   * @returns {ResultatRegle}
   */
  evaluer(etudiant, plan, activite) {
    throw new Error('evaluer() doit être définie par la sous-classe.');
  }

  resultat(statut, message, bloquant = false) {
    return new ResultatRegle({ regle: this.libelle, statut, message, bloquant });
  }
}
