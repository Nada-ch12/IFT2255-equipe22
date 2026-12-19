// Tests unitaires de Demande (B3 : T12) et de PlanSession.

import { describe, it, expect } from 'vitest';
import { EtatDemande, TransitionInterdite } from '../../src/demandes/Demande.js';
import { PlanSession } from '../../src/plans/PlanSession.js';
import { demande } from '../outils/plans.js';

const LE = new Date('2026-10-15T14:00:00Z');

describe('Demande.transitionner', () => {
  it('T12 — refuse de passer de EN_ATTENTE à CONFIRMEE sans offre, sans rien changer', () => {
    // Arrange
    const d = demande('STT1700', EtatDemande.EN_ATTENTE);

    // Act
    const action = () => d.transitionner(EtatDemande.CONFIRMEE, 'JD-30', LE);

    // Assert
    expect(action).toThrow(TransitionInterdite);
    expect(d.etat).toBe(EtatDemande.EN_ATTENTE);
    expect(d.historique).toHaveLength(0);
  });

  it('enregistre qui a changé l’état, et quand', () => {
    // Arrange
    const d = demande('STT1700');

    // Act
    d.transitionner(EtatDemande.RETIREE, 'JD-30', LE);

    // Assert
    expect(d.etat).toBe(EtatDemande.RETIREE);
    expect(d.historique).toEqual([{ de: 'CONFIRMEE', vers: 'RETIREE', le: LE, auteur: 'JD-30' }]);
  });

  it.each(['REFUSEE', 'EXPIREE', 'DECLINEE', 'ANNULEE', 'RETIREE'])('%s est un état final', (etat) => {
    // Arrange
    const d = demande('STT1700', etat);

    // Act
    const action = () => d.transitionner(EtatDemande.CONFIRMEE, 'JD-30', LE);

    // Assert
    expect(action).toThrow(TransitionInterdite);
  });
});

describe('PlanSession.creditsTotaux', () => {
  it('sépare les crédits confirmés des crédits en demande', () => {
    // Arrange
    const plan = new PlanSession({
      etudiantId: 'JD-30',
      session: 'A26',
      demandes: [
        demande('IFT2255'),
        demande('IFT2015', EtatDemande.EN_ATTENTE),
        demande('IFT2035', EtatDemande.OFFRE_RECUE),
        demande('STT1700', EtatDemande.RETIREE),
      ],
    });

    // Act
    const confirmes = plan.creditsTotaux(false);
    const avecDemandes = plan.creditsTotaux(true);

    // Assert
    expect(confirmes).toBe(3);
    expect(avecDemandes).toBe(9);
  });
});
