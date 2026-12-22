// Tests unitaires de CatalogueOffres : aucune lecture de fichier, les données sont passées au constructeur.

import { describe, it, expect } from 'vitest';
import { CatalogueOffres } from '../../src/catalogue/CatalogueOffres.js';
import { OFFRES } from '../outils/demandes.js';

describe('CatalogueOffres', () => {
  it('T01 — volet offres : type, crédits, charge et provenance ; une charge absente est estimée', () => {
    // Arrange
    const catalogue = new CatalogueOffres(OFFRES);

    // Act
    const [projet, , , sansCharge] = catalogue.lister().map((o) => o.versJSON());

    // Assert
    expect(projet).toMatchObject({ type: 'PROJET', credits: 3, chargeHebdo: 8, provenance: 'SIMULATION', dateLimiteCandidature: null });
    expect(sansCharge.chargeHebdo).toBe(9); // 3 crédits x 3 h
  });

  it('obtenir renvoie null pour une offre inconnue', () => {
    // Arrange
    const catalogue = new CatalogueOffres(OFFRES);

    // Act
    const offre = catalogue.obtenir('XXX');

    // Assert
    expect(offre).toBeNull();
  });
});
