// Tests unitaires de CopiePlanifium : traduction du statut d'analyse de Planifium.

import { describe, it, expect } from 'vitest';
import { CopiePlanifium, StatutAnalyse, statutDepuisPlanifium } from '../../src/planifium/CopiePlanifium.js';
import { coursIFT2255 } from '../outils/fauxPlanifium.js';

describe('statutDepuisPlanifium', () => {
  it.each([
    ['exact', StatutAnalyse.EXACT],
    ['none', StatutAnalyse.EXACT],
    ['manual', StatutAnalyse.MANUEL],
    ['partial', StatutAnalyse.NON_INTERPRETE],
    [undefined, StatutAnalyse.NON_INTERPRETE],
  ])('traduit « %s » en %s', (statusPlanifium, attendu) => {
    // Arrange (paramètres du tableau)

    // Act
    const statut = statutDepuisPlanifium(statusPlanifium);

    // Assert
    expect(statut).toBe(attendu);
  });
});

describe('CopiePlanifium.depuisReponse', () => {
  it('ne marque pas « à vérifier » un cours dont les préalables sont exacts', () => {
    // Arrange
    const importeLe = new Date('2026-12-07T10:00:00Z');

    // Act
    const copie = CopiePlanifium.depuisReponse(coursIFT2255(), importeLe);

    // Assert
    expect(copie.sigle).toBe('IFT2255');
    expect(copie.aVerifier).toBe(false);
    expect(copie.versJSON().importeLe).toBe('2026-12-07T10:00:00.000Z');
  });

  it('marque « à vérifier » un cours dont les préalables sont partiellement interprétés', () => {
    // Arrange
    const cours = coursIFT2255({ requirements: { status: 'partial' } });

    // Act
    const copie = CopiePlanifium.depuisReponse(cours, new Date('2026-12-07'));

    // Assert
    expect(copie.statutAnalyse).toBe(StatutAnalyse.NON_INTERPRETE);
    expect(copie.aVerifier).toBe(true);
  });
});
