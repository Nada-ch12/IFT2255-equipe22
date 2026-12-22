// Activite (B2, abstraite) : ce qui est commun à un cours et à une offre d'activité.

export const HEURES_PAR_CREDIT = 3; // même règle de démonstration que ServiceSuggestions

export class Activite {
  constructor({ id, titre, credits, chargeHebdo = null }) {
    if (new.target === Activite) throw new TypeError('Activite est abstraite : utiliser Cours ou OffreActivite.');
    this.id = id;
    this.titre = titre;
    this.credits = credits;
    this.chargeHebdo = chargeHebdo;
  }

  /** @abstract */
  getType() {
    throw new Error('getType() doit être définie par la sous-classe.');
  }

  /** Copie gardée dans la demande : le plan reste lisible même si la source disparaît. */
  versResume() {
    return { id: this.id, titre: this.titre, credits: this.credits, chargeHebdo: chargeDe(this), type: this.getType() };
  }
}

/** Heures par semaine d'une activité ou d'un résumé d'activité ; estimées avec les crédits si elles sont absentes. */
export function chargeDe({ chargeHebdo, credits }) {
  return chargeHebdo ?? credits * HEURES_PAR_CREDIT;
}
