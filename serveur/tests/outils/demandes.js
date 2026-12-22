// Outils de test : ServiceDemandes avec des doublures (faux Planifium, dépôts en mémoire, horloge fixe).

import { CatalogueOffres } from '../../src/catalogue/CatalogueOffres.js';
import { ServiceDemandes } from '../../src/demandes/ServiceDemandes.js';
import { DepotCopiesMemoire } from '../../src/depots/DepotCopiesMemoire.js';
import { DepotPlansMemoire } from '../../src/depots/DepotPlansMemoire.js';
import { DepotProfilsMemoire } from '../../src/depots/DepotProfilsMemoire.js';
import { DepotRelevesMemoire } from '../../src/depots/DepotRelevesMemoire.js';
import { HorlogeFixe } from '../../src/horloge.js';
import { ClientPlanifium } from '../../src/planifium/ClientPlanifium.js';
import { Profil } from '../../src/profils/Profil.js';
import { Releve } from '../../src/releves/Releve.js';
import { ServiceReleves } from '../../src/releves/ServiceReleves.js';
import { fauxFetch, reponseJson } from './fauxPlanifium.js';

const TOUTES = { autumn: true, winter: true, summer: true };
const cours = (id) => ({ type: 'course', id });

/** Exigences réelles de Planifium (jeu PL-COURS de B3) et cours de test TST-…. */
export const COURS = {
  IFT1025: {
    id: 'IFT1025', name: 'Programmation 2', credits: 3, available_terms: TOUTES,
    requirements: { prerequisites: { type: 'any', items: [cours('IFT1015'), cours('IFT1016')] }, status: 'exact', unparsed: [] },
  },
  IFT3395: {
    id: 'IFT3395', name: "Fondements de l'apprentissage machine", credits: 3, available_terms: { autumn: true, winter: false, summer: false },
    requirements: {
      prerequisites: { type: 'all', items: [cours('IFT2125'), cours('MAT1600'), { type: 'any', items: [cours('MAT1978'), { type: 'all', items: [cours('MAT1720'), cours('STT1700')] }] }] },
      status: 'exact', unparsed: [],
    },
  },
  STT1700: {
    id: 'STT1700', name: 'Introduction à la statistique', credits: 3, available_terms: TOUTES,
    requirements: { prerequisites: null, status: 'none', unparsed: [] },
  },
};

export const OFFRES = [
  { id: 'PROJ', type: 'PROJET', titre: 'Données et IA', credits: 3, chargeHebdo: 8, organisation: 'DIRO', interlocuteur: 'ENC-A', places: 2, sessions: ['A26', 'H27'] },
  { id: 'VOLTA', type: 'STAGE', titre: 'Coopérative Volta', credits: 6, chargeHebdo: 16, organisation: 'Volta', interlocuteur: 'ORG-2', places: 1, sessions: ['A26'], dateLimiteCandidature: '2026-11-10' },
  { id: 'COMPLET', type: 'POSTE_LABORATOIRE', titre: 'Labo', credits: 0, chargeHebdo: 6, organisation: 'Labo', interlocuteur: 'ENC-B', places: 0, sessions: ['A26'] },
  { id: 'FERMEE', type: 'PROJET', titre: 'Ancien projet', credits: 3, organisation: 'DIRO', interlocuteur: 'ENC-A', places: 1, ouverte: false, sessions: ['A26'] },
];

export function releveAvec(sigles, etudiantId = 'JD-30') {
  return new Releve({
    etudiantId, importeLe: '2026-09-02T12:00:00Z',
    cours: sigles.map((sigle) => ({ sigle, note: 'A', session: 'H26', reussi: true, aVerifier: false })),
  });
}

/** Tout ce qu'il faut pour un test. `releve: null` = aucun relevé importé. */
export async function preparer({ instant = '2026-10-20T14:00:00Z', releve = ['IFT1015'], disponibilite = 60, routes } = {}) {
  const horloge = new HorlogeFixe(instant);
  const depotPlans = new DepotPlansMemoire();
  const depotProfils = new DepotProfilsMemoire();
  const depotReleves = new DepotRelevesMemoire();
  const table = routes ?? Object.fromEntries(Object.values(COURS).map((c) => [`/courses/${c.id}`, reponseJson(200, c)]));
  const clientPlanifium = new ClientPlanifium({ fetch: fauxFetch(table), horloge, depotCopies: new DepotCopiesMemoire(), delaiMaxMs: 20 });
  const serviceReleves = new ServiceReleves({ clientPlanifium, depotReleves, horloge });
  if (releve) await depotReleves.remplacer(releveAvec(releve));
  if (disponibilite) await depotProfils.enregistrer(Profil.creer('JD-30', { interets: ['logiciel'], disponibilite }));
  const service = new ServiceDemandes({ clientPlanifium, depotPlans, depotProfils, serviceReleves, horloge, catalogueOffres: new CatalogueOffres(OFFRES) });
  return { service, horloge, depotPlans, depotReleves, clientPlanifium };
}
