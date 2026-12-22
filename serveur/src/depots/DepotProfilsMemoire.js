// Dépôt des profils en mémoire : tests et démarrage sans base de données.

export class DepotProfilsMemoire {
  #profils = new Map();

  async enregistrer(profil) {
    this.#profils.set(profil.etudiantId, profil);
  }

  async obtenir(etudiantId) {
    return this.#profils.get(etudiantId) ?? null;
  }
}
