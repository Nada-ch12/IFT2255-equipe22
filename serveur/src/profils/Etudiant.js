// Etudiant (B2) : ce que les règles ont besoin de savoir sur la personne.
// Assemblé à partir du relevé importé et du profil ; l'un ou l'autre peut manquer (null).

export class Etudiant {
  constructor({ matricule, releve = null, profil = null }) {
    this.matricule = matricule;
    this.releve = releve;
    this.disponibiliteHebdo = profil?.disponibilite ?? null;
    this.programId = profil?.programId ?? null;
    this.gpa = profil?.gpa ?? null;
  }

  /** Faux si aucun relevé n'a été importé : ce n'est pas la même chose qu'un relevé sans cours (T06). */
  estReleveComplet() {
    return this.releve !== null;
  }

  aReussi(sigle) {
    return this.releve?.aReussi(sigle) ?? false;
  }
}
