// Profil (classe Etudiant de B2, partie « Service Profil et suggestions ») :
// intérêts, disponibilité et programme d'une personne étudiante.

export class ProfilInvalide extends Error {
  constructor(message, details = []) {
    super(message);
    this.name = 'ProfilInvalide';
    this.details = details;
  }
}

export class Profil {
  constructor({ etudiantId, interets, disponibilite, programId = null, gpa = null }) {
    this.etudiantId = etudiantId;
    this.interets = interets; // 1 à 3 mots-clés, le premier est l'intérêt principal
    this.disponibilite = disponibilite; // heures par semaine
    this.programId = programId;
    this.gpa = gpa; // moyenne cumulative (0 à 4,3), facultative
  }

  /** Valide les champs reçus de l'API et construit le profil. */
  static creer(etudiantId, corps) {
    const erreurs = [];
    if (!etudiantId) erreurs.push('Identifiant de la personne étudiante manquant.');

    const interets = Array.isArray(corps?.interets)
      ? corps.interets.map((i) => String(i ?? '').trim()).filter((i) => i !== '')
      : [];
    if (interets.length < 1 || interets.length > 3) erreurs.push('Il faut entre 1 et 3 intérêts.');

    const disponibilite = Number(corps?.disponibilite);
    if (!Number.isFinite(disponibilite) || disponibilite < 1 || disponibilite > 60) {
      erreurs.push('La disponibilité doit être entre 1 et 60 heures par semaine.');
    }

    let gpa = null;
    if (corps?.gpa !== undefined && corps?.gpa !== null) {
      gpa = Number(corps.gpa);
      if (!Number.isFinite(gpa) || gpa < 0 || gpa > 4.3) erreurs.push('La moyenne doit être entre 0 et 4,3.');
    }

    if (erreurs.length) throw new ProfilInvalide('Profil invalide.', erreurs);
    const programId = corps?.programId ? String(corps.programId) : null;
    return new Profil({ etudiantId, interets, disponibilite, programId, gpa });
  }

  versJSON() {
    return { etudiantId: this.etudiantId, interets: this.interets, disponibilite: this.disponibilite, programId: this.programId, gpa: this.gpa };
  }
}
