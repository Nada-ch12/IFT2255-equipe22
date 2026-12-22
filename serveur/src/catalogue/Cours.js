// Cours (B2) : activité construite à partir d'une copie datée de Planifium.

import { Activite } from './Activite.js';

export class Cours extends Activite {
  constructor({ exigences = null, sessionsOffertes = null, ...commun }) {
    super(commun);
    this.exigences = exigences; // champ « requirements » de Planifium
    this.sessionsOffertes = sessionsOffertes; // champ « available_terms » de Planifium
  }

  /** @param {import('../planifium/CopiePlanifium.js').CopiePlanifium} copie */
  static depuisCopie(copie) {
    const json = copie.jsonBrut;
    return new Cours({
      id: json.id,
      titre: json.name,
      credits: json.credits,
      exigences: json.requirements ?? null,
      sessionsOffertes: json.available_terms ?? null,
    });
  }

  getType() {
    return 'COURS';
  }
}
