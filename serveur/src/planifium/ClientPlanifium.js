// ClientPlanifium (B2) : seul endroit du code qui appelle l'API Planifium.
// - délai maximum par appel (Planifium est hébergé sur Render : démarrages lents) ;
// - chaque réponse est enregistrée comme CopiePlanifium ;
// - si Planifium fait défaut, on renvoie la dernière copie enregistrée,
//   marquée « copie-locale », sinon PlanifiumIndisponible.
// `fetch`, l'horloge et le dépôt sont injectés : les tests n'appellent jamais le vrai Planifium.

import { CopiePlanifium } from './CopiePlanifium.js';
import { CoursIntrouvable, PlanifiumIndisponible, RequeteInvalide } from './erreurs.js';

export const URL_PLANIFIUM_DEFAUT = 'https://planifium-api.onrender.com/api/v1';

/** « ift 2255 » -> « IFT2255 ». */
export function normaliserSigle(sigle) {
  return String(sigle ?? '').replace(/\s+/g, '').toUpperCase();
}

export class ClientPlanifium {
  #urlBase;
  #delaiMaxMs;
  #fetch;
  #horloge;
  #depot;

  constructor({ urlBase = URL_PLANIFIUM_DEFAUT, delaiMaxMs = 8000, fetch = globalThis.fetch, horloge, depotCopies }) {
    if (!horloge) throw new Error('ClientPlanifium : horloge obligatoire');
    if (!depotCopies) throw new Error('ClientPlanifium : depotCopies obligatoire');
    this.#urlBase = urlBase.replace(/\/+$/, '');
    this.#delaiMaxMs = delaiMaxMs;
    this.#fetch = fetch;
    this.#horloge = horloge;
    this.#depot = depotCopies;
  }

  /**
   * Lit un cours (niveau « full » : préalables et requirements inclus).
   * @returns {Promise<CopiePlanifium>}
   * @throws {CoursIntrouvable} si Planifium répond 404
   * @throws {PlanifiumIndisponible} si Planifium fait défaut et qu'aucune copie n'existe
   */
  async lireCours(sigle) {
    const sigleNorm = normaliserSigle(sigle);
    if (!/^[A-Z]{3}\d{4}[A-Z]?$/.test(sigleNorm)) throw new RequeteInvalide(`Sigle invalide : ${sigle}`);

    try {
      const json = await this.appeler(`/courses/${encodeURIComponent(sigleNorm)}`, { response_level: 'full' });
      const copie = CopiePlanifium.depuisReponse(json, this.#horloge.maintenant());
      await this.#depot.enregistrer(copie);
      return copie;
    } catch (erreur) {
      if (!(erreur instanceof PlanifiumIndisponible)) throw erreur;
      const derniere = await this.#depot.derniereCopie(sigleNorm);
      if (!derniere) throw erreur;
      return derniere.commeCopieLocale(erreur.motif);
    }
  }

  /** Vrai si Planifium répond dans le délai. Ne lève jamais d'erreur. */
  async estDisponible() {
    try {
      await this.appeler('/courses', { courses_sigle: 'IFT1015', response_level: 'min', limit: 1 });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Appel GET brut avec délai maximum. Utilisable par les autres services pour
   * les routes non encore enveloppées (ex. /programs/{id}).
   * Pour un POST (ex. /courses/{id}/eligibility), passer `{ methode: 'POST', corps }`.
   */
  async appeler(chemin, params = {}, { methode = 'GET', corps } = {}) {
    const url = new URL(this.#urlBase + chemin);
    for (const [cle, valeur] of Object.entries(params)) {
      for (const v of [].concat(valeur)) url.searchParams.append(cle, String(v));
    }

    const controleur = new AbortController();
    const minuterie = setTimeout(() => controleur.abort(), this.#delaiMaxMs);
    try {
      let reponse;
      try {
        reponse = await this.#fetch(url, {
          method: methode,
          signal: controleur.signal,
          headers: { accept: 'application/json', ...(corps ? { 'content-type': 'application/json' } : {}) },
          body: corps ? JSON.stringify(corps) : undefined,
        });
      } catch (e) {
        const motif = controleur.signal.aborted ? `aucune réponse après ${this.#delaiMaxMs} ms` : 'réseau inaccessible';
        throw new PlanifiumIndisponible(motif, { cause: e });
      }

      if (reponse.status === 404) throw new CoursIntrouvable(chemin.split('/')[2] ?? chemin);
      if (reponse.status === 400 || reponse.status === 422) throw new RequeteInvalide(await lireCorps(reponse));
      if (!reponse.ok) throw new PlanifiumIndisponible(`erreur HTTP ${reponse.status}`);

      try {
        return await reponse.json();
      } catch (e) {
        throw new PlanifiumIndisponible('réponse illisible', { cause: e });
      }
    } finally {
      clearTimeout(minuterie);
    }
  }
}

async function lireCorps(reponse) {
  try {
    return await reponse.json();
  } catch {
    return null;
  }
}
