// OffreActivite (B2) : projet, stage, poste ou concours publié par une organisation.

import { Activite } from './Activite.js';
import { Echeance } from '../echeances/Echeance.js';

export class OffreActivite extends Activite {
  constructor({ type, organisation, interlocuteur, description = '', places, ouverte = true, sessions, dateLimiteCandidature = null, ...commun }) {
    super(commun);
    this.type = type;
    this.organisation = organisation;
    this.interlocuteur = interlocuteur;
    this.description = description;
    this.places = places;
    this.ouverte = ouverte;
    this.sessions = sessions;
    this.dateLimite = new Echeance({ libelle: 'Date limite de candidature', date: dateLimiteCandidature, source: organisation });
  }

  getType() {
    return this.type;
  }

  placesDisponibles() {
    return this.places;
  }

  /** Raison pour laquelle on ne peut pas postuler, ou null si l'offre est ouverte. */
  motifFermeture(session, le) {
    if (!this.ouverte) return "L'organisation a fermé cette offre.";
    if (!this.sessions.includes(session)) return `Cette offre n'est pas proposée pour la session ${session}.`;
    if (this.dateLimite.estPassee(le)) return `La date limite de candidature est passée (${this.dateLimite.date}).`;
    if (this.placesDisponibles() <= 0) return "Il n'y a plus de place pour cette offre.";
    return null;
  }

  versJSON() {
    return {
      ...this.versResume(),
      organisation: this.organisation,
      interlocuteur: this.interlocuteur,
      description: this.description,
      places: this.places,
      sessions: this.sessions,
      dateLimiteCandidature: this.dateLimite.date ?? null,
      provenance: 'SIMULATION',
    };
  }
}
