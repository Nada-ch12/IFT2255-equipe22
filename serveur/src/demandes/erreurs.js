// Erreurs des cas « Ajouter un cours à une session » et « Postuler à une offre ».

/** Une règle bloquante refuse l'ajout : aucune demande n'est créée (T05, T08). */
export class AjoutRefuse extends Error {
  constructor(verification) {
    super("L'ajout est refusé : une règle n'est pas respectée. Aucune demande n'a été envoyée.");
    this.name = 'AjoutRefuse';
    this.verification = verification;
  }
}

/** Rien ne bloque, mais la personne n'a pas confirmé avoir lu les avertissements. */
export class AvertissementsNonLus extends Error {
  constructor(verification) {
    super("Lisez et acceptez les avertissements avant d'envoyer la demande.");
    this.name = 'AvertissementsNonLus';
    this.verification = verification;
  }
}

export class OffreIntrouvable extends Error {
  constructor() {
    super("Cette offre n'existe pas.");
    this.name = 'OffreIntrouvable';
  }
}

/** Offre fermée, complète, d'une autre session, ou date limite passée. */
export class OffreFermee extends Error {
  constructor(motif) {
    super(motif);
    this.name = 'OffreFermee';
  }
}

/** L'échéance est passée : la demande vient d'être marquée EXPIREE. */
export class DemandeExpiree extends Error {
  constructor() {
    super("L'échéance de réponse est passée : la demande est expirée.");
    this.name = 'DemandeExpiree';
  }
}

/** Seul l'interlocuteur de la demande peut y répondre. */
export class InterlocuteurNonAutorise extends Error {
  constructor() {
    super("Seul l'interlocuteur de cette demande peut y répondre.");
    this.name = 'InterlocuteurNonAutorise';
  }
}
