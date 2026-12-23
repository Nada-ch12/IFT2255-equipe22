// ServiceSuggestions : cas d'utilisation « Suggérer des cours selon le profil ».
//
// 1. Cherche dans Planifium les cours liés aux intérêts (GET /courses : une recherche dans le
//    titre et une dans la description, pour chaque mot-clé).
// 2. Retire les cours déjà réussis (relevé).
// 3. Donne un score explicable à chaque cours : intérêt (titre > description), session, disponibilité.
// 4. Pour les meilleurs candidats, demande à Planifium si les préalables sont satisfaits
//    (POST /courses/{id}/eligibility) à partir du relevé importé.
//    Sans relevé : « inconnu », jamais « satisfait » ni « non satisfait » (B3, T05).
//    Si Planifium ne répond pas pour un cours : « inconnu » aussi, la liste est quand même renvoyée.
// 5. Trie par score ; chaque suggestion garde ses raisons.
//
// Si la recherche elle-même échoue (Planifium en panne), PlanifiumIndisponible remonte
// et l'API répond 503 avec un message clair.

import { Cours } from '../catalogue/Cours.js';
import { exigencesDepuisTexte } from '../planifium/AnalyseurExigences.js';
import { PlanifiumIndisponible } from '../planifium/erreurs.js';
import { Etudiant } from '../profils/Etudiant.js';
import { ReglePrealables } from '../regles/ReglePrealables.js';
import { StatutVerification } from '../regles/ResultatRegle.js';

export const MAX_ELIGIBILITE = 15;
export const LIMITE_RECHERCHE = 50;
export const HEURES_PAR_CREDIT = 3; // règle de démonstration : 3 h de travail par semaine par crédit
const SESSIONS = ['autumn', 'winter', 'summer'];

export const Eligibilite = Object.freeze({ OUI: 'satisfait', NON: 'non satisfait', INCONNU: 'inconnu' });

export function sansAccent(texte) {
  return String(texte ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export class ServiceSuggestions {
  #clientPlanifium;
  #depotProfils;
  #serviceReleves;

  constructor({ clientPlanifium, depotProfils, serviceReleves }) {
    this.#clientPlanifium = clientPlanifium;
    this.#depotProfils = depotProfils;
    this.#serviceReleves = serviceReleves;
  }

  /**
   * @param {string} etudiantId
   * @param {{ session?: 'autumn'|'winter'|'summer', limite?: number }} options
   * @returns {Promise<null | { releveImporte: boolean, suggestions: object[] }>} null si le profil n'existe pas
   */
  async suggerer(etudiantId, { session, limite = 10 } = {}) {
    const profil = await this.#depotProfils.obtenir(etudiantId);
    if (!profil) return null;
    const sessionValide = SESSIONS.includes(session) ? session : null;

    const releve = await this.#serviceReleves.obtenir(etudiantId);
    const dejaReussis = new Set(releve?.coursReussis() ?? []);

    const candidats = await this.#chercherCandidats(profil);
    const evalues = candidats
      .filter((c) => !dejaReussis.has(c.id))
      .map((cours) => this.#noter(cours, profil, sessionValide))
      .sort((a, b) => b.score - a.score || a.cours.id.localeCompare(b.cours.id));

    // Préalables : seulement pour les meilleurs (un appel par cours).
    const aVerifier = evalues.slice(0, MAX_ELIGIBILITE);
    await Promise.all(aVerifier.map((s) => this.#evaluerEligibilite(s, profil, releve)));

    const suggestions = aVerifier
      .sort((a, b) => b.score - a.score || a.cours.id.localeCompare(b.cours.id))
      .slice(0, limite)
      .map(versSuggestion);
    return { releveImporte: releve !== null, suggestions };
  }

  async #chercherCandidats(profil) {
    // Deux recherches par intérêt : dans le titre, puis dans la description. Les cours dont le
    // titre contient le mot ne sont ainsi jamais coupés par la limite de la recherche dans les
    // descriptions (Planifium trie par sigle).
    const parId = new Map();
    for (const interet of profil.interets) {
      const [parTitre, parDescription] = await Promise.all([
        this.#clientPlanifium.appeler('/courses', { name: interet, response_level: 'reg', limit: LIMITE_RECHERCHE }),
        this.#clientPlanifium.appeler('/courses', { description: interet, response_level: 'reg', limit: LIMITE_RECHERCHE }),
      ]);
      for (const c of [...parTitre, ...parDescription]) if (!parId.has(c.id)) parId.set(c.id, c);
    }
    return [...parId.values()];
  }

  #noter(cours, profil, session) {
    let score = 0;
    const raisons = [];

    // Un mot dans le titre compte plus qu'un mot seulement mentionné dans la description.
    const titre = sansAccent(cours.name);
    const description = sansAccent(cours.description);
    profil.interets.forEach((interet, i) => {
      const mot = sansAccent(interet);
      if (titre.includes(mot)) {
        score += i === 0 ? 3 : 2;
        raisons.push(i === 0 ? `correspond à votre intérêt principal (${interet})` : `correspond à votre intérêt « ${interet} »`);
      } else if (description.includes(mot)) {
        score += 1;
        raisons.push(`mentionne « ${interet} » dans sa description`);
      }
    });
    if (raisons.length === 0) raisons.push('hors de vos intérêts');

    if (session) {
      if (cours.available_terms?.[session]) {
        score += 1;
        raisons.push('offert habituellement à cette session');
      } else {
        score -= 2;
        raisons.push('pas offert habituellement à cette session');
      }
    }

    const charge = (cours.credits ?? 0) * HEURES_PAR_CREDIT;
    if (charge > profil.disponibilite) {
      score -= 2;
      raisons.push(`dépasserait votre disponibilité (${charge} h par semaine, sur ${profil.disponibilite} h)`);
    }

    return { cours, score, raisons, eligibilite: { statut: Eligibilite.INCONNU } };
  }

  async #evaluerEligibilite(suggestion, profil, releve) {
    if (!releve) {
      suggestion.raisons.push('préalables impossibles à vérifier : aucun relevé importé');
      return;
    }

    const corps = { completed_courses: releve.coursReussis() };
    if (profil.programId) corps.program_id = profil.programId;
    if (profil.gpa !== null) corps.gpa = profil.gpa;

    let reponse;
    try {
      reponse = await this.#clientPlanifium.appeler(`/courses/${encodeURIComponent(suggestion.cours.id)}/eligibility`, {}, { methode: 'POST', corps });
    } catch (erreur) {
      if (!(erreur instanceof PlanifiumIndisponible)) throw erreur;
      suggestion.raisons.push('préalables impossibles à vérifier : Planifium ne répond pas');
      return;
    }

    // Sans arbre de préalables, Planifium confond « ou » et « et » : on applique notre propre règle.
    if (reponse.requirements_status === 'missing') reponse = evaluerLocalement(suggestion.cours, reponse, profil, releve);

    if (reponse.status === 'yes') {
      suggestion.score += 1;
      suggestion.eligibilite = { statut: Eligibilite.OUI };
      suggestion.raisons.push('préalables satisfaits');
    } else if (reponse.status === 'no') {
      suggestion.score -= 5;
      const manquants = reponse.missing_courses ?? [];
      suggestion.eligibilite = { statut: Eligibilite.NON, coursManquants: manquants, autresConditions: reponse.unmet ?? [] };
      suggestion.raisons.push(manquants.length ? `préalable manquant : ${manquants.join(', ')}` : (reponse.message ?? 'préalables non satisfaits'));
    } else {
      suggestion.eligibilite = { statut: Eligibilite.INCONNU, aVerifier: reponse.to_verify ?? [] };
      suggestion.raisons.push(`préalables à vérifier par une personne${reponse.to_verify?.length ? ` : ${reponse.to_verify.join(' ; ')}` : ''}`);
    }
  }
}

/** Même forme que la réponse d'eligibility, calculée avec ReglePrealables. */
function evaluerLocalement(cours, reponse, profil, releve) {
  const etudiant = new Etudiant({ releve, profil });
  const activite = new Cours({ id: cours.id, titre: cours.name, credits: cours.credits, exigences: exigencesDepuisTexte(reponse.requirement_text) });
  const { statut, message } = new ReglePrealables().evaluer(etudiant, { demandes: [] }, activite);
  if (statut === StatutVerification.SATISFAIT) return { status: 'yes' };
  if (statut === StatutVerification.NON_SATISFAIT) return { status: 'no', message: message.charAt(0).toLowerCase() + message.slice(1).replace(/\.$/, '') };
  return { status: 'manual', to_verify: [message] };
}

function versSuggestion(s) {
  return {
    sigle: s.cours.id,
    titre: s.cours.name,
    credits: s.cours.credits,
    score: s.score,
    raisons: s.raisons,
    eligibilite: s.eligibilite,
  };
}
