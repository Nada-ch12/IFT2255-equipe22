// CalendrierEcheances : dates d'abandon par session, lues dans serveur/donnees/echeances.json.
// Les dates sont des données importées, jamais des constantes dans le code (R8).
// Une session absente du fichier donne des échéances sans date : « date non publiée ».

import { Echeance } from './Echeance.js';

export class CalendrierEcheances {
  #donnees;

  constructor(donnees) {
    this.#donnees = donnees;
  }

  /** @returns {{ abandonSansFrais: Echeance, abandonAvecFrais: Echeance }} */
  pour(session) {
    const s = this.#donnees[session] ?? {};
    return {
      abandonSansFrais: new Echeance(s.abandonSansFrais ?? { libelle: 'Dernier jour pour se retirer sans frais' }),
      abandonAvecFrais: new Echeance(s.abandonAvecFrais ?? { libelle: 'Dernier jour pour abandonner avec frais' }),
    };
  }
}
