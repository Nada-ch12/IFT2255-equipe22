// Tests unitaires de Profil.creer (validation du profil de la personne étudiante).

import { describe, it, expect } from 'vitest';
import { Profil, ProfilInvalide } from '../../src/profils/Profil.js';

describe('Profil.creer', () => {
  it('crée un profil valide', () => {
    // Act
    const profil = Profil.creer('E30', { interets: ['logiciel', ' données '], disponibilite: 30, programId: '117510', gpa: 3.2 });

    // Assert
    expect(profil.versJSON()).toEqual({ etudiantId: 'E30', interets: ['logiciel', 'données'], disponibilite: 30, programId: '117510', gpa: 3.2 });
  });

  it('refuse plus de 3 intérêts', () => {
    // Act
    const creer = () => Profil.creer('E30', { interets: ['a', 'b', 'c', 'd'], disponibilite: 10 });

    // Assert
    expect(creer).toThrow(ProfilInvalide);
  });

  it('refuse l’absence d’intérêt (les intérêts vides sont ignorés)', () => {
    // Act
    const creer = () => Profil.creer('E30', { interets: ['  ', ''], disponibilite: 10 });

    // Assert
    expect(creer).toThrow(ProfilInvalide);
  });

  it('refuse une disponibilité hors limites ou absente', () => {
    // Act + Assert
    expect(() => Profil.creer('E30', { interets: ['a'], disponibilite: 0 })).toThrow(ProfilInvalide);
    expect(() => Profil.creer('E30', { interets: ['a'], disponibilite: 61 })).toThrow(ProfilInvalide);
    expect(() => Profil.creer('E30', { interets: ['a'] })).toThrow(ProfilInvalide);
  });

  it('refuse une moyenne au-dessus de 4,3 et accepte exactement 4,3', () => {
    // Act + Assert
    expect(() => Profil.creer('E30', { interets: ['a'], disponibilite: 10, gpa: 4.4 })).toThrow(ProfilInvalide);
    expect(Profil.creer('E30', { interets: ['a'], disponibilite: 10, gpa: 4.3 }).gpa).toBe(4.3);
  });
});
