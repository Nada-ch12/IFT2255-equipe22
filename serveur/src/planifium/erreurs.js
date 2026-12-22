// Erreurs du Client Planifium. Le gestionnaire d'erreurs de l'API (app.js)
// les traduit en codes HTTP pour le navigateur.

/** Planifium ne répond pas (délai dépassé, réseau, erreur 5xx, réponse illisible). */
export class PlanifiumIndisponible extends Error {
  constructor(motif, options) {
    super(`Planifium est indisponible : ${motif}`, options);
    this.name = 'PlanifiumIndisponible';
    this.motif = motif;
  }
}

/** Planifium répond 404 : le cours n'existe pas. */
export class CoursIntrouvable extends Error {
  constructor(sigle) {
    super(`Aucun cours ne porte le sigle ${sigle}.`);
    this.name = 'CoursIntrouvable';
    this.sigle = sigle;
  }
}

/** Planifium répond 400 ou 422 : la requête est mal formée. */
export class RequeteInvalide extends Error {
  constructor(details) {
    super('Requête refusée par Planifium.');
    this.name = 'RequeteInvalide';
    this.details = details;
  }
}
