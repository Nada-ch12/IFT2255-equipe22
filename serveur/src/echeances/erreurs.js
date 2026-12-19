// Erreurs du cas « Retirer un cours d'une session ».

export class DemandeIntrouvable extends Error {
  constructor(demandeId) {
    super("Cette activité n'est pas dans le plan de la session.");
    this.name = 'DemandeIntrouvable';
    this.demandeId = demandeId;
  }
}

/** La personne n'a pas confirmé après avoir vu les conséquences. */
export class ConfirmationRequise extends Error {
  constructor() {
    super('Le retrait doit être confirmé après la lecture de ses conséquences.');
    this.name = 'ConfirmationRequise';
  }
}

/** Le retrait n'est pas permis (date limite passée, activité non confirmée). */
export class RetraitRefuse extends Error {
  constructor(motif, demarches = []) {
    super(motif);
    this.name = 'RetraitRefuse';
    this.demarches = demarches;
  }
}
