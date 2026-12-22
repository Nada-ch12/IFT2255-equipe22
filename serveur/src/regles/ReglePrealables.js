// ReglePrealables (B2, E3) : évalue l'arbre « requirements » de la copie datée de Planifium,
// sans rappeler l'API. Trois résultats possibles :
//   SATISFAIT      les conditions sont remplies ;
//   NON_SATISFAIT  il manque quelque chose de précis (bloquant, T05) ;
//   INCONNU        une information manque ou n'est pas interprétable (T06) : ni oui, ni non.

import { RegleProgramme } from './RegleProgramme.js';
import { StatutVerification } from './ResultatRegle.js';

const { SATISFAIT, NON_SATISFAIT, INCONNU } = StatutVerification;
const OUI = { statut: SATISFAIT };
const non = (manque) => ({ statut: NON_SATISFAIT, manque });
const inconnu = (...aVerifier) => ({ statut: INCONNU, aVerifier });

export class ReglePrealables extends RegleProgramme {
  constructor() {
    super('Préalables');
  }

  evaluer(etudiant, plan, activite) {
    if (activite.getType() !== 'COURS') return this.resultat(SATISFAIT, 'Aucun préalable pour cette offre.');

    const exigences = activite.exigences;
    const arbres = [exigences?.prerequisites, exigences?.concomitants].filter(Boolean);
    const nonInterprete = exigences?.unparsed?.length > 0;
    const statutSur = exigences?.status === 'none' || exigences?.status === 'exact';

    if (arbres.length === 0) {
      return statutSur && !nonInterprete
        ? this.resultat(SATISFAIT, 'Aucun préalable exigé.')
        : this.resultat(INCONNU, 'Planifium ne permet pas de lire les préalables de ce cours : à vérifier.');
    }
    if (!etudiant.estReleveComplet()) {
      return this.resultat(INCONNU, 'Relevé non importé : préalable impossible à vérifier.');
    }

    const dansLePlan = plan.demandes.filter((d) => d.estComptee() || d.estEnCoursDeTraitement()).map((d) => d.activite.id);
    const parties = [];
    if (exigences.prerequisites) parties.push(evaluerNoeud(exigences.prerequisites, etudiant, []));
    if (exigences.concomitants) parties.push(evaluerConcomitants(exigences.concomitants, etudiant, dansLePlan));
    if (nonInterprete) parties.push(inconnu(...exigences.unparsed.map(String)));

    const bilan = tous(parties);
    if (bilan.statut === NON_SATISFAIT) return this.resultat(NON_SATISFAIT, `Préalable manquant : ${bilan.manque}.`, true);
    if (bilan.statut === INCONNU) return this.resultat(INCONNU, `Préalable à vérifier : ${bilan.aVerifier.join(' ; ')}.`);
    return this.resultat(SATISFAIT, 'Préalables satisfaits selon votre relevé.');
  }
}

/**
 * Un cours concomitant se suit dans la même session. S'il n'est pas encore dans le plan, on avertit
 * sans bloquer : sinon, deux cours à prendre ensemble ne pourraient jamais être ajoutés.
 */
function evaluerConcomitants(noeud, etudiant, dansLePlan) {
  const r = evaluerNoeud(noeud, etudiant, dansLePlan);
  return r.statut === NON_SATISFAIT ? inconnu(`à suivre dans la même session : ${r.manque}`) : r;
}

function evaluerNoeud(noeud, etudiant, dansLePlan) {
  const enfants = () => (noeud.items ?? []).map((n) => evaluerNoeud(n, etudiant, dansLePlan));
  switch (noeud.type) {
    case 'course':
      return etudiant.aReussi(noeud.id) || dansLePlan.includes(noeud.id) ? OUI : non(noeud.id);
    case 'all':
      return tous(enfants());
    case 'any':
      return unSeul(enfants());
    case 'gpa':
      if (etudiant.gpa === null) return inconnu(`moyenne non fournie (minimum ${noeud.min})`);
      return etudiant.gpa >= noeud.min ? OUI : non(`moyenne d'au moins ${noeud.min}`);
    case 'program':
      if (etudiant.programId === null) return inconnu(`programme non fourni (${noeud.ids.join(' ou ')})`);
      return noeud.ids.includes(etudiant.programId) ? OUI : non(`être inscrit au programme ${noeud.ids.join(' ou ')}`);
    case 'when': {
      const condition = evaluerNoeud(noeud.condition, etudiant, dansLePlan);
      if (condition.statut === NON_SATISFAIT) return OUI; // la condition ne vise pas cette personne
      return condition.statut === INCONNU ? condition : evaluerNoeud(noeud.then, etudiant, dansLePlan);
    }
    case 'credits':
      // Le relevé importé ne contient pas les crédits de chaque cours : on ne devine pas.
      return inconnu(`${noeud.min} crédits réussis${noeud.scope?.prefixes ? ` de sigle ${noeud.scope.prefixes.join(' ou ')}` : ''}`);
    case 'manual':
      return inconnu(noeud.text);
    default:
      return inconnu('condition non reconnue');
  }
}

/** « et » : un seul manque suffit à refuser ; sinon une seule inconnue empêche de valider. */
function tous(resultats) {
  const manques = resultats.filter((r) => r.statut === NON_SATISFAIT);
  if (manques.length) return non(joindre(manques, ' et '));
  const inconnus = resultats.filter((r) => r.statut === INCONNU);
  return inconnus.length ? inconnu(...inconnus.flatMap((r) => r.aVerifier)) : OUI;
}

/** « ou » : une branche satisfaite suffit ; sinon une branche inconnue empêche de refuser (T06, cas C). */
function unSeul(resultats) {
  if (resultats.some((r) => r.statut === SATISFAIT)) return OUI;
  const inconnus = resultats.filter((r) => r.statut === INCONNU);
  return inconnus.length ? inconnu(...inconnus.flatMap((r) => r.aVerifier)) : non(joindre(resultats, ' ou '));
}

/** Ajoute des parenthèses aux morceaux composés : « A ou (B et C) ». */
function joindre(resultats, lien) {
  if (resultats.length === 1) return resultats[0].manque;
  return resultats.map((r) => (/ (et|ou) /.test(r.manque) ? `(${r.manque})` : r.manque)).join(lien);
}
