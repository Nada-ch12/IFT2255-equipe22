// Dépôt des copies Planifium en mémoire : pour les tests et pour lancer
// le serveur sans base de données (DATABASE_URL absent).

export class DepotCopiesMemoire {
  #copies = new Map(); // sigle -> CopiePlanifium[] (ordre d'import)

  async enregistrer(copie) {
    const liste = this.#copies.get(copie.sigle) ?? [];
    liste.push(copie);
    this.#copies.set(copie.sigle, liste);
  }

  /** Dernière copie importée pour ce sigle, ou null. */
  async derniereCopie(sigle) {
    const liste = this.#copies.get(sigle) ?? [];
    if (liste.length === 0) return null;
    return liste.reduce((a, b) => (b.importeLe >= a.importeLe ? b : a));
  }

  /** Toutes les copies d'un sigle, de la plus récente à la plus ancienne (comparaison, T17). */
  async historique(sigle) {
    return [...(this.#copies.get(sigle) ?? [])].sort((a, b) => b.importeLe - a.importeLe);
  }
}
