// Erreurs de l'import d'un relevé de notes (cas « Importer un relevé de notes »).

/** Le fichier est vide, mal formé ou ne contient aucune ligne utilisable. */
export class ReleveInvalide extends Error {
  constructor(message, details = []) {
    super(message);
    this.name = 'ReleveInvalide';
    this.details = details; // [{ ligne, motif }]
  }
}
