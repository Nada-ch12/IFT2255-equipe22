// Outils de test : plans de session et calendrier fixes.

import { Demande, EtatDemande } from '../../src/demandes/Demande.js';
import { PlanSession } from '../../src/plans/PlanSession.js';

export const CALENDRIER_A26 = {
  A26: {
    abandonSansFrais: { libelle: 'Sans frais', date: '2026-09-16', source: 'calendrier' },
    abandonAvecFrais: { libelle: 'Avec frais', date: '2026-11-06', source: 'calendrier' },
  },
};

export function demande(sigle, etat = EtatDemande.CONFIRMEE, credits = 3) {
  return new Demande({
    id: sigle,
    activite: { id: sigle, titre: `Cours ${sigle}`, credits, type: 'COURS' },
    etat,
    creeLe: '2026-08-20T12:00:00Z',
  });
}

/** Plan avec un cours confirmé de 3 crédits par sigle. */
export function planAvec(sigles, session = 'A26') {
  return new PlanSession({ etudiantId: 'JD-30', session, demandes: sigles.map((s) => demande(s)) });
}

export const CINQ_COURS = ['IFT2255', 'IFT2015', 'IFT2035', 'IFT3395', 'STT1700']; // 15 crédits
