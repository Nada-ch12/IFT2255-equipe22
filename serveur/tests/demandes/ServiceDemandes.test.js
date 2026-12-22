// Tests de ServiceDemandes : « Ajouter un cours » et « Postuler à une offre ».
// Faux Planifium, dépôts en mémoire, horloge fixe (exigence D2).

import { describe, it, expect } from 'vitest';
import { Demande } from '../../src/demandes/Demande.js';
import { AjoutRefuse, AvertissementsNonLus, DemandeExpiree, InterlocuteurNonAutorise, OffreFermee, OffreIntrouvable } from '../../src/demandes/erreurs.js';
import { PlanifiumIndisponible } from '../../src/planifium/erreurs.js';
import { preparer } from '../outils/demandes.js';
import { planAvec } from '../outils/plans.js';

const QUI = ['JD-30', 'A26'];
const QUINZE = ['IFT2255', 'IFT2015', 'IFT2035', 'IFT3395', 'IFT2125'];

describe('Ajouter un cours à une session', () => {
  it('T04 — crée une demande EN_ATTENTE ; les crédits sont « en demande », pas confirmés', async () => {
    // Arrange
    const { service, depotPlans } = await preparer();

    // Act
    const { demande } = await service.demanderCours(...QUI, 'IFT1025');
    const plan = (await depotPlans.obtenir(...QUI)).versJSON();

    // Assert
    expect(demande.etat).toBe('EN_ATTENTE');
    expect(plan).toMatchObject({ creditsConfirmes: 0, creditsEnDemande: 3 });
  });

  it('T05 — préalable manquant : refus expliqué, aucune demande créée', async () => {
    // Arrange
    const { service, depotPlans } = await preparer({ releve: ['MAT1978'] });

    // Act
    const erreur = await service.demanderCours(...QUI, 'IFT1025', { avertissementsLus: true }).catch((e) => e);

    // Assert
    expect(erreur).toBeInstanceOf(AjoutRefuse);
    expect(erreur.verification.demarches).toHaveLength(1);
    expect((await depotPlans.obtenir(...QUI)).demandes).toHaveLength(0);
  });

  it('T06 (cas A) — sans relevé : la demande part seulement si l’avertissement est accepté', async () => {
    // Arrange
    const { service, depotPlans } = await preparer({ releve: null });

    // Act
    const sansAccord = await service.demanderCours(...QUI, 'IFT1025').catch((e) => e);
    const planAvant = await depotPlans.obtenir(...QUI);
    const { demande } = await service.demanderCours(...QUI, 'IFT1025', { avertissementsLus: true });

    // Assert
    expect(sansAccord).toBeInstanceOf(AvertissementsNonLus);
    expect(planAvant.demandes).toHaveLength(0);
    expect(demande.etat).toBe('EN_ATTENTE');
  });

  it('T07 puis T08 — 18 crédits acceptés, le cours suivant est refusé', async () => {
    // Arrange
    const { service, depotPlans } = await preparer();
    await depotPlans.enregistrer(planAvec(QUINZE));

    // Act
    await service.demanderCours(...QUI, 'STT1700');
    const erreur = await service.demanderCours(...QUI, 'IFT1025').catch((e) => e);

    // Assert
    expect(erreur).toBeInstanceOf(AjoutRefuse);
    expect(erreur.verification.resultats.find((r) => r.bloquant).message).toContain('21 crédits sur un plafond de 18 (dont 3 en attente)');
    expect((await depotPlans.obtenir(...QUI)).creditsTotaux(true)).toBe(18);
  });

  it('la vérification ne crée rien et donne la date des données', async () => {
    // Arrange
    const { service, depotPlans } = await preparer();

    // Act
    const verification = await service.verifierCours(...QUI, 'IFT1025');

    // Assert
    expect(verification).toMatchObject({ autorise: true, avertissements: [], donnees: { source: 'planifium', importeLe: '2026-10-20T14:00:00.000Z' } });
    expect((await depotPlans.obtenir(...QUI)).demandes).toHaveLength(0);
  });

  it('Planifium en panne et aucune copie : erreur claire, rien n’est créé', async () => {
    // Arrange
    const { service, depotPlans } = await preparer({ routes: { '/courses/IFT1025': 'panne' } });

    // Act
    const erreur = await service.demanderCours(...QUI, 'IFT1025').catch((e) => e);

    // Assert
    expect(erreur).toBeInstanceOf(PlanifiumIndisponible);
    expect((await depotPlans.obtenir(...QUI)).demandes).toHaveLength(0);
  });

  it('un cours retiré peut être redemandé, sans effacer l’ancienne demande', async () => {
    // Arrange
    const { service, depotPlans } = await preparer();
    const { demande: premiere } = await service.demanderCours(...QUI, 'STT1700');
    await service.annuler(...QUI, premiere.id);

    // Act
    const { demande: seconde } = await service.demanderCours(...QUI, 'STT1700');

    // Assert
    expect([premiere.id, seconde.id]).toEqual(['STT1700-1', 'STT1700-2']);
    expect((await depotPlans.obtenir(...QUI)).demandes.map((d) => d.etat)).toEqual(['ANNULEE', 'EN_ATTENTE']);
  });
});

describe('Postuler à une offre', () => {
  it('T10 — cycle complet : crédits « en demande », puis confirmés seulement après l’accord de la personne', async () => {
    // Arrange
    const { service, horloge } = await preparer();
    const { demande } = await service.postuler(...QUI, 'PROJ');
    horloge.fixer('2026-10-22T14:00:00Z');

    // Act
    const offre = await service.repondre(...QUI, demande.id, true, 'ENC-A');
    const creditsApresOffre = offre.plan.versJSON();
    const { demande: finale, plan } = await service.accepterOffre(...QUI, demande.id);

    // Assert
    expect(offre.demande).toMatchObject({ etat: 'OFFRE_RECUE', interlocuteur: 'ENC-A' });
    expect(creditsApresOffre).toMatchObject({ creditsConfirmes: 0, creditsEnDemande: 3 });
    expect(plan.versJSON()).toMatchObject({ creditsConfirmes: 3, creditsEnDemande: 0 });
    expect(finale.historique.map((c) => [c.vers, c.auteur])).toEqual([
      ['EN_ATTENTE', 'JD-30'], ['OFFRE_RECUE', 'ENC-A'], ['CONFIRMEE', 'JD-30'],
    ]);
  });

  it.each([
    ['refus du tiers', (s, id) => s.repondre(...QUI, id, false, 'ENC-A'), 'REFUSEE'],
    ['annulation avant la réponse', (s, id) => s.annuler(...QUI, id), 'ANNULEE'],
    ['offre déclinée', async (s, id) => { await s.repondre(...QUI, id, true, 'ENC-A'); return s.declinerOffre(...QUI, id); }, 'DECLINEE'],
  ])('%s : aucun crédit ne reste compté', async (_, agir, etat) => {
    // Arrange
    const { service } = await preparer();
    const { demande } = await service.postuler(...QUI, 'PROJ');

    // Act
    const resultat = await agir(service, demande.id);

    // Assert
    expect(resultat.demande.etat).toBe(etat);
    expect(resultat.plan.creditsTotaux(true)).toBe(0);
  });

  it.each([
    ['VOLTA', 'date limite'],
    ['COMPLET', 'plus de place'],
    ['FERMEE', 'fermé'],
  ])('offre %s : candidature refusée avec le motif', async (offreId, motif) => {
    // Arrange
    const { service, depotPlans } = await preparer({ instant: '2026-11-11T14:00:00Z' });

    // Act
    const erreur = await service.postuler(...QUI, offreId).catch((e) => e);

    // Assert
    expect(erreur).toBeInstanceOf(OffreFermee);
    expect(erreur.message).toContain(motif);
    expect((await depotPlans.obtenir(...QUI)).demandes).toHaveLength(0);
  });

  it('le jour limite est encore permis (23 h 59 à Montréal), une autre session ou une offre inconnue non', async () => {
    // Arrange
    const { service } = await preparer({ instant: '2026-11-11T04:59:00Z' });

    // Act
    const autreSession = await service.postuler('JD-30', 'H27', 'VOLTA').catch((e) => e);
    const inconnue = await service.postuler(...QUI, 'XXX').catch((e) => e);
    const { demande } = await service.postuler(...QUI, 'VOLTA');

    // Assert
    expect(autreSession).toBeInstanceOf(OffreFermee);
    expect(inconnue).toBeInstanceOf(OffreIntrouvable);
    expect(demande.etat).toBe('EN_ATTENTE');
  });

  it('le plafond s’applique aussi aux offres', async () => {
    // Arrange : 15 crédits + stage de 6 = 21
    const { service, depotPlans } = await preparer();
    await depotPlans.enregistrer(planAvec(QUINZE));

    // Act
    const erreur = await service.postuler(...QUI, 'VOLTA', { avertissementsLus: true }).catch((e) => e);

    // Assert
    expect(erreur).toBeInstanceOf(AjoutRefuse);
  });

  it('T21 — un autre encadrant ne peut pas répondre : refus, demande inchangée', async () => {
    // Arrange
    const { service, depotPlans } = await preparer();
    const { demande } = await service.postuler(...QUI, 'PROJ');

    // Act
    const erreur = await service.repondre(...QUI, demande.id, true, 'ENC-B').catch((e) => e);

    // Assert
    expect(erreur).toBeInstanceOf(InterlocuteurNonAutorise);
    expect((await depotPlans.obtenir(...QUI)).trouver(demande.id).etat).toBe('EN_ATTENTE');
  });
});

describe('Expiration des demandes', () => {
  async function avecDemandeVolta() {
    const contexte = await preparer({ instant: '2026-11-11T06:00:00Z' }); // 1 h du matin à Montréal
    const plan = planAvec([]);
    plan.ajouter(new Demande({
      id: 'VOLTA-1', activite: { id: 'VOLTA', titre: 'Coopérative Volta', credits: 6, type: 'STAGE' },
      creeLe: '2026-10-25T12:00:00Z', echeanceReponse: '2026-11-11T04:59:59Z', interlocuteur: 'ORG-2',
    }));
    await contexte.depotPlans.enregistrer(plan);
    return contexte;
  }

  it('T11 — la demande échue expire une seule fois, même si on relance', async () => {
    // Arrange
    const { service, depotPlans } = await avecDemandeVolta();

    // Act
    const totaux = [await service.expirerEchues(), await service.expirerEchues()];
    const demande = (await depotPlans.obtenir(...QUI)).trouver('VOLTA-1');

    // Assert
    expect(totaux).toEqual([1, 0]);
    expect(demande.etat).toBe('EXPIREE');
    expect(demande.historique).toHaveLength(1);
    expect(demande.historique[0].auteur).toBe('SYSTEME');
  });

  it('une réponse après l’échéance est refusée et la demande devient EXPIREE', async () => {
    // Arrange
    const { service, depotPlans } = await avecDemandeVolta();

    // Act
    const erreur = await service.repondre(...QUI, 'VOLTA-1', true, 'ORG-2').catch((e) => e);

    // Assert
    expect(erreur).toBeInstanceOf(DemandeExpiree);
    expect((await depotPlans.obtenir(...QUI)).trouver('VOLTA-1').etat).toBe('EXPIREE');
  });

  it('à l’instant exact de l’échéance, la demande est encore valide ; une milliseconde après, non', async () => {
    // Arrange
    const { service, horloge } = await avecDemandeVolta();

    // Act
    horloge.fixer('2026-11-11T04:59:59.000Z');
    const pile = await service.expirerEchues();
    horloge.avancer(1);
    const apres = await service.expirerEchues();

    // Assert
    expect([pile, apres]).toEqual([0, 1]);
  });
});
