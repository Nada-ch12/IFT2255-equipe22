// Horloge injectée : le code ne lit jamais l'heure avec `new Date()` directement.
// En production on utilise HorlogeSysteme ; dans les tests, HorlogeFixe
// (exigence D2 : aucun test ne dépend de l'heure réelle).

export class HorlogeSysteme {
  maintenant() {
    return new Date();
  }
}

export class HorlogeFixe {
  #instant;

  constructor(instant) {
    this.#instant = new Date(instant);
  }

  maintenant() {
    return new Date(this.#instant);
  }

  /** Avance l'horloge de `ms` millisecondes (utile pour les échéances). */
  avancer(ms) {
    this.#instant = new Date(this.#instant.getTime() + ms);
  }

  fixer(instant) {
    this.#instant = new Date(instant);
  }
}
