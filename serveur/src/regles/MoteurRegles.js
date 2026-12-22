// MoteurRegles (B2) : applique toutes les règles à un ajout et dit si le résultat est bloquant.
// Ajouter une règle = une sous-classe de RegleProgramme dans cette liste ; ServiceDemandes ne change pas.

import { RegleChargeHebdo } from './RegleChargeHebdo.js';
import { RegleDoublon } from './RegleDoublon.js';
import { ReglePlafondCredits } from './ReglePlafondCredits.js';
import { ReglePrealables } from './ReglePrealables.js';
import { RegleSessionOfferte } from './RegleSessionOfferte.js';

export class MoteurRegles {
  #regles;

  constructor({ regles = [new RegleDoublon(), new ReglePrealables(), new ReglePlafondCredits(), new RegleChargeHebdo(), new RegleSessionOfferte()] } = {}) {
    this.#regles = regles;
  }

  /** @returns {import('./ResultatRegle.js').ResultatRegle[]} un résultat par règle */
  evaluerAjout(etudiant, plan, activite) {
    return this.#regles.map((regle) => regle.evaluer(etudiant, plan, activite));
  }

  estBloquant(resultats) {
    return resultats.some((r) => r.bloquant);
  }
}
