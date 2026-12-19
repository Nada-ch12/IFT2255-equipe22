// Tests unitaires de « Retirer un cours d'une session » (B3 : T14, T15).
// Style AAA ; horloge fixe, dépôt en mémoire, calendrier de test.

import { describe, it, expect, beforeEach } from 'vitest';
import { ServiceEcheancesRetraits } from '../../src/echeances/ServiceEcheancesRetraits.js';
import { CalendrierEcheances } from '../../src/echeances/CalendrierEcheances.js';
import { ConfirmationRequise, DemandeIntrouvable, RetraitRefuse } from '../../src/echeances/erreurs.js';
import { DepotPlansMemoire } from '../../src/depots/DepotPlansMemoire.js';
import { EtatDemande } from '../../src/demandes/Demande.js';
import { HorlogeFixe } from '../../src/horloge.js';
import { CALENDRIER_A26, CINQ_COURS, demande, planAvec } from '../outils/plans.js';

describe('ServiceEcheancesRetraits', () => {
  let horloge;
  let depotPlans;
  let service;

  beforeEach(() => {
    horloge = new HorlogeFixe('2026-10-15T14:00:00Z');
    depotPlans = new DepotPlansMemoire();
    service = new ServiceEcheancesRetraits({ depotPlans, calendrier: new CalendrierEcheances(CALENDRIER_A26), horloge });
  });

  describe('apercuRetrait', () => {
    it('T14 (cas A) — annonce les crédits, les frais et les démarches sans modifier le plan', async () => {
      // Arrange
      await depotPlans.enregistrer(planAvec(CINQ_COURS));

      // Act
      const apercu = await service.apercuRetrait('JD-30', 'A26', 'STT1700');

      // Assert
      expect(apercu.autorise).toBe(true);
      expect(apercu.creditsAvant).toBe(15);
      expect(apercu.creditsApres).toBe(12);
      expect(apercu.frais).toEqual({ avecFrais: true, message: 'Abandon avec frais (source : calendrier).' });
      expect(apercu.demarches.join(' ')).toContain('Registrariat');
      const plan = await depotPlans.obtenir('JD-30', 'A26');
      expect(plan.creditsTotaux()).toBe(15);
      expect(plan.trouver('STT1700').etat).toBe(EtatDemande.CONFIRMEE);
    });

    it('T14 (cas B) — refuse après le 6 novembre et oriente vers le Registrariat', async () => {
      // Arrange
      await depotPlans.enregistrer(planAvec(CINQ_COURS));
      horloge.fixer('2026-11-09T15:00:00Z');

      // Act
      const apercu = await service.apercuRetrait('JD-30', 'A26', 'STT1700');

      // Assert
      expect(apercu.autorise).toBe(false);
      expect(apercu.motifRefus).toContain('2026-11-06');
      expect(apercu.demarches.join(' ')).toContain('Registrariat');
    });

    it.each([
      ['le dernier jour sans frais, 23 h 59 à Montréal', '2026-09-17T03:59:00Z', true, false],
      ['le lendemain, 0 h à Montréal', '2026-09-17T04:00:00Z', true, true],
      ['le dernier jour d’abandon, 23 h 59 à Montréal', '2026-11-07T04:59:00Z', true, true],
      ['le lendemain de la date limite, 0 h à Montréal', '2026-11-07T05:00:00Z', false, undefined],
    ])('dates limites exactes : %s', async (_cas, instant, autorise, avecFrais) => {
      // Arrange
      await depotPlans.enregistrer(planAvec(CINQ_COURS));
      horloge.fixer(instant);

      // Act
      const apercu = await service.apercuRetrait('JD-30', 'A26', 'STT1700');

      // Assert
      expect(apercu.autorise).toBe(autorise);
      expect(apercu.frais?.avecFrais).toBe(avecFrais);
    });

    it('T15 (cas A) — 15 à 12 crédits : aucun avertissement de temps plein', async () => {
      // Arrange
      await depotPlans.enregistrer(planAvec(CINQ_COURS));

      // Act
      const apercu = await service.apercuRetrait('JD-30', 'A26', 'STT1700');

      // Assert
      expect(apercu.sousSeuilTempsPlein).toBe(false);
      expect(apercu.avertissements).toEqual([]);
    });

    it('T15 (cas B) — 12 à 9 crédits : avertit, donne une ressource, sans annoncer de perte d’aide', async () => {
      // Arrange
      await depotPlans.enregistrer(planAvec(CINQ_COURS.slice(0, 4)));

      // Act
      const apercu = await service.apercuRetrait('JD-30', 'A26', 'IFT2255');

      // Assert
      expect(apercu.sousSeuilTempsPlein).toBe(true);
      expect(apercu.avertissements).toEqual(['Votre plan passerait sous le seuil de temps plein (9 sur 12).']);
      expect(apercu.demarches.join(' ')).toContain('TGDE');
      expect(JSON.stringify(apercu)).not.toMatch(/aide financière|prêts|bourses/i);
    });

    it('dit « date non publiée » quand la session n’est pas dans le calendrier', async () => {
      // Arrange
      await depotPlans.enregistrer(planAvec(CINQ_COURS, 'H27'));

      // Act
      const apercu = await service.apercuRetrait('JD-30', 'H27', 'STT1700');

      // Assert
      expect(apercu.autorise).toBe(true);
      expect(apercu.frais.avecFrais).toBeNull();
      expect(apercu.dateLimite.date).toBeNull();
      expect(apercu.avertissements.join(' ')).toContain('date non publiée');
    });

    it('lève DemandeIntrouvable si l’activité n’est pas dans le plan', async () => {
      // Arrange
      await depotPlans.enregistrer(planAvec(['IFT2255']));

      // Act
      const apercu = service.apercuRetrait('JD-30', 'A26', 'STT1700');

      // Assert
      await expect(apercu).rejects.toBeInstanceOf(DemandeIntrouvable);
    });
  });

  describe('retirer', () => {
    it('retire le cours confirmé, met les crédits à jour et garde la trace', async () => {
      // Arrange
      await depotPlans.enregistrer(planAvec(CINQ_COURS));

      // Act
      await service.retirer('JD-30', 'A26', 'STT1700', { confirme: true });

      // Assert
      const plan = await depotPlans.obtenir('JD-30', 'A26');
      expect(plan.creditsTotaux()).toBe(12);
      expect(plan.trouver('STT1700').etat).toBe(EtatDemande.RETIREE);
      expect(plan.trouver('STT1700').historique).toEqual([
        { de: 'CONFIRMEE', vers: 'RETIREE', le: horloge.maintenant(), auteur: 'JD-30' },
      ]);
    });

    it.each([undefined, false, 'true'])('refuse sans confirmation explicite (confirme = %s)', async (confirme) => {
      // Arrange
      await depotPlans.enregistrer(planAvec(CINQ_COURS));

      // Act
      const retrait = service.retirer('JD-30', 'A26', 'STT1700', { confirme });

      // Assert
      await expect(retrait).rejects.toBeInstanceOf(ConfirmationRequise);
      expect((await depotPlans.obtenir('JD-30', 'A26')).creditsTotaux()).toBe(15);
    });

    it('T14 — refuse si la date limite passe entre l’aperçu et la confirmation', async () => {
      // Arrange
      await depotPlans.enregistrer(planAvec(CINQ_COURS));
      horloge.fixer('2026-11-07T04:59:00Z');
      await service.apercuRetrait('JD-30', 'A26', 'STT1700');
      horloge.avancer(60_000);

      // Act
      const retrait = service.retirer('JD-30', 'A26', 'STT1700', { confirme: true });

      // Assert
      await expect(retrait).rejects.toBeInstanceOf(RetraitRefuse);
      expect((await depotPlans.obtenir('JD-30', 'A26')).creditsTotaux()).toBe(15);
    });

    it('refuse de retirer deux fois la même activité', async () => {
      // Arrange
      await depotPlans.enregistrer(planAvec(CINQ_COURS));
      await service.retirer('JD-30', 'A26', 'STT1700', { confirme: true });

      // Act
      const deuxieme = service.retirer('JD-30', 'A26', 'STT1700', { confirme: true });

      // Assert
      await expect(deuxieme).rejects.toBeInstanceOf(RetraitRefuse);
      expect((await depotPlans.obtenir('JD-30', 'A26')).creditsTotaux()).toBe(12);
    });

    it('refuse de retirer une demande qui n’est pas encore confirmée', async () => {
      // Arrange
      const plan = planAvec(['IFT2255']);
      plan.ajouter(demande('STT1700', EtatDemande.EN_ATTENTE));
      await depotPlans.enregistrer(plan);

      // Act
      const retrait = service.retirer('JD-30', 'A26', 'STT1700', { confirme: true });

      // Assert
      await expect(retrait).rejects.toThrow('Seule une activité confirmée peut être retirée');
    });
  });
});
