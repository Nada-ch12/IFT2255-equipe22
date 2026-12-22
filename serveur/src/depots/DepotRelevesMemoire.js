// Dépôt des relevés en mémoire : tests et démarrage sans base de données.

export class DepotRelevesMemoire {
  #releves = new Map(); // etudiantId -> Releve

  async remplacer(releve) {
    this.#releves.set(releve.etudiantId, releve);
  }

  async obtenir(etudiantId) {
    return this.#releves.get(etudiantId) ?? null;
  }
}
