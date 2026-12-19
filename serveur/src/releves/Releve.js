// Releve : cours déjà suivis par une personne étudiante, importés depuis un fichier.
// Un relevé absent n'est PAS un relevé vide : « aucun relevé » = préalables impossibles
// à vérifier (B3, T05). C'est pourquoi on ne crée un Releve que lors d'un import.

export class Releve {
  constructor({ etudiantId, importeLe, cours, avertissements = [] }) {
    this.etudiantId = etudiantId;
    this.importeLe = new Date(importeLe);
    this.cours = cours; // [{ sigle, note, session, reussi, aVerifier }]
    this.avertissements = avertissements; // [{ ligne?, sigle?, motif }]
  }

  /** Sigles des cours réussis. */
  coursReussis() {
    return this.cours.filter((c) => c.reussi).map((c) => c.sigle);
  }

  aReussi(sigle) {
    return this.coursReussis().includes(sigle);
  }

  versJSON() {
    return {
      etudiantId: this.etudiantId,
      importeLe: this.importeLe.toISOString(),
      cours: this.cours,
      avertissements: this.avertissements,
    };
  }
}
