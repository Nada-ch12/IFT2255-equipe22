import { describe, it, expect, vi } from 'vitest';
import { ServiceCatalogue } from '../../src/catalogue/ServiceCatalogue.js';
import { CopiePlanifium } from '../../src/planifium/CopiePlanifium.js';
import { PlanifiumIndisponible } from '../../src/planifium/erreurs.js';
import { coursIFT2255 } from '../outils/fauxPlanifium.js';

function preparer(copie) {
  const clientPlanifium = { lireCours: vi.fn().mockResolvedValue(copie) };
  return { catalogue: new ServiceCatalogue({ clientPlanifium }), clientPlanifium };
}

describe('ServiceCatalogue.chercherCours', () => {
  it('T01 — volet cours : renvoie le détail, la provenance et les données absentes sans les inventer', async () => {
    // Arrange
    const copie = CopiePlanifium.depuisReponse(coursIFT2255(), '2026-10-20T10:00:00Z');
    const { catalogue, clientPlanifium } = preparer(copie);

    // Act
    const resultat = await catalogue.chercherCours('IFT2255');

    // Assert
    expect(clientPlanifium.lireCours).toHaveBeenCalledExactlyOnceWith('IFT2255');
    expect(resultat).toMatchObject({
      sigle: 'IFT2255', type: 'COURS', source: 'planifium',
      importeLe: '2026-10-20T10:00:00.000Z', aVerifier: false,
      donnees: { name: 'Génie logiciel', credits: 3, schedules: [], prerequisite_courses: ['IFT1025'] },
    });
    expect(resultat.donnees.chargeHebdo).toBeUndefined();
  });

  it('T02 — une copie de secours conserve sa date et doit être signalée à vérifier', async () => {
    // Arrange
    const copie = CopiePlanifium.depuisReponse(coursIFT2255(), '2026-10-20T10:00:00Z').commeCopieLocale('réseau inaccessible');
    const { catalogue } = preparer(copie);

    // Act
    const resultat = await catalogue.chercherCours('IFT2255');

    // Assert
    expect(resultat.source).toBe('copie-locale');
    expect(resultat.importeLe).toBe('2026-10-20T10:00:00.000Z');
    expect(resultat.aVerifier).toBe(true);
    expect(copie.aVerifier).toBe(false); // la copie d'origine n'est pas modifiée
  });

  it('T02 — transmet la panne lorsqu’aucune copie n’est disponible', async () => {
    // Arrange
    const panne = new PlanifiumIndisponible('réseau inaccessible');
    const catalogue = new ServiceCatalogue({ clientPlanifium: { lireCours: vi.fn().mockRejectedValue(panne) } });

    // Act
    const lecture = catalogue.chercherCours('IFT2255');

    // Assert
    await expect(lecture).rejects.toBe(panne);
  });
});
