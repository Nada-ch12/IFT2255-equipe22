// CatalogueOffres : offres des organisations, lues dans serveur/donnees/offres.json.
// Aucune API ne publie ces offres : les données sont simulées (provenance B2 : SIMULATION).

import { OffreActivite } from './OffreActivite.js';

export class CatalogueOffres {
  #offres;

  constructor(donnees) {
    this.#offres = new Map(donnees.map((d) => [d.id, new OffreActivite(d)]));
  }

  lister() {
    return [...this.#offres.values()];
  }

  obtenir(id) {
    return this.#offres.get(id) ?? null;
  }
}
