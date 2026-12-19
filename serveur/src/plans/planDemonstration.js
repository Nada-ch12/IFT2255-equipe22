// Plan d'exemple pour essayer l'application sans passer par « Ajouter un cours ».
// Données de SIMULATION (provenance B2) : 5 cours confirmés, 15 crédits.

import { Demande, EtatDemande } from '../demandes/Demande.js';
import { PlanSession } from './PlanSession.js';

export const PREFIXE_DEMO = 'demo-';

const COURS = [
  ['IFT2255', 'Génie logiciel'],
  ['IFT2015', 'Structures de données'],
  ['IFT2035', 'Concepts des langages de programmation'],
  ['IFT3395', "Fondements de l'apprentissage machine"],
  ['STT1700', 'Introduction à la statistique'],
];

export function creerPlanDemonstration(etudiantId, session, maintenant) {
  return new PlanSession({
    etudiantId,
    session,
    demandes: COURS.map(([sigle, titre]) => new Demande({
      id: `${PREFIXE_DEMO}${sigle}`,
      activite: { id: sigle, titre, credits: 3, type: 'COURS' },
      etat: EtatDemande.CONFIRMEE,
      creeLe: maintenant,
      historique: [{ de: null, vers: EtatDemande.CONFIRMEE, le: maintenant, auteur: 'SIMULATION' }],
    })),
  });
}

/** Vrai si le plan est vide ou ne contient que des données simulées. */
export function estPlanDemonstration(plan) {
  return plan.demandes.every((d) => d.id.startsWith(PREFIXE_DEMO));
}
