// Tests unitaires de AnalyseurReleve (cas « Importer un relevé de notes »).
// Style AAA ; aucune dépendance externe.

import { describe, it, expect } from 'vitest';
import { analyserReleve, estReussie } from '../../src/releves/AnalyseurReleve.js';

describe('analyserReleve', () => {
  it('lit un relevé valide avec en-tête', () => {
    // Arrange
    const texte = 'sigle,note,session\nIFT1015,A,A25\nMAT1978,C+,H26\n';

    // Act
    const { lignes, erreurs } = analyserReleve(texte);

    // Assert
    expect(erreurs).toEqual([]);
    expect(lignes).toEqual([
      { sigle: 'IFT1015', note: 'A', session: 'A25', reussi: true },
      { sigle: 'MAT1978', note: 'C+', session: 'H26', reussi: true },
    ]);
  });

  it('normalise le sigle (espaces, minuscules) et accepte le point-virgule', () => {
    // Arrange
    const texte = 'sigle;note;session\nift 1025;b;e25';

    // Act
    const { lignes } = analyserReleve(texte);

    // Assert
    expect(lignes[0]).toMatchObject({ sigle: 'IFT1025', note: 'B', session: 'E25' });
  });

  it('marque un échec (E ou F) comme non réussi', () => {
    // Arrange
    const texte = 'sigle,note,session\nSTT1700,F,A25\nIFT2015,E,A25\nIFT1015,D,A25';

    // Act
    const { lignes } = analyserReleve(texte);

    // Assert
    expect(lignes.map((l) => l.reussi)).toEqual([false, false, true]);
  });

  it('signale les lignes invalides sans perdre les lignes valides', () => {
    // Arrange
    const texte = ['sigle,note,session', 'IFT1015,A,A25', 'XX12,A,A25', 'IFT1025,Z,A25', 'IFT2255,A,2025', 'IFT2015,A'].join('\n');

    // Act
    const { lignes, erreurs } = analyserReleve(texte);

    // Assert
    expect(lignes).toHaveLength(1);
    expect(erreurs.map((e) => e.ligne)).toEqual([3, 4, 5, 6]);
  });

  it('refuse un fichier sans en-tête attendu', () => {
    // Arrange
    const texte = 'IFT1015,A,A25';

    // Act
    const { lignes, erreurs } = analyserReleve(texte);

    // Assert
    expect(lignes).toEqual([]);
    expect(erreurs[0].ligne).toBe(1);
  });

  it('un texte vide ne donne ni ligne ni erreur', () => {
    // Act
    const resultat = analyserReleve('  \n ');

    // Assert
    expect(resultat).toEqual({ lignes: [], erreurs: [] });
  });
});

describe('estReussie', () => {
  it('D est une réussite, E ne l’est pas', () => {
    // Act + Assert
    expect(estReussie('D')).toBe(true);
    expect(estReussie('E')).toBe(false);
  });
});
