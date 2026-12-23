// Tests unitaires d'AnalyseurExigences : textes réels de Planifium, sans arbre `requirements`.

import { describe, it, expect } from 'vitest';
import { exigencesDepuisTexte, exigencesDuCours } from '../../src/planifium/AnalyseurExigences.js';

const c = (id) => ({ type: 'course', id });
const et = (...items) => ({ type: 'all', items });
const ou = (...items) => ({ type: 'any', items });
const mots = (text) => ({ type: 'manual', text });

describe('exigencesDepuisTexte', () => {
  it.each([
    ['prerequisite_courses :  IFT1025', c('IFT1025'), 'exact'],
    ['prerequisite_courses :  IFT1015 ou IFT1016', ou(c('IFT1015'), c('IFT1016')), 'exact'],
    ['prerequisite_courses :  IFT1025 ET IFT1065', et(c('IFT1025'), c('IFT1065')), 'exact'],
    ['prerequisite_courses :  IFT2015 et (MAT1978 OU STT1700).', et(c('IFT2015'), ou(c('MAT1978'), c('STT1700'))), 'exact'],
    ['prerequisite_courses :  (IFT1025 ou IFT1020) et (MAT1000 ou MAT1400)', et(ou(c('IFT1025'), c('IFT1020')), ou(c('MAT1000'), c('MAT1400'))), 'exact'],
    ['prerequisite_courses :  IFT2255\n\nequivalent_courses :  IFT3911/IFT3901', c('IFT2255'), 'exact'],
    ['prerequisite_courses :  IFT1015 ou IFT1016 ou 12 crédits', ou(c('IFT1015'), c('IFT1016'), mots('12 crédits')), 'manual'],
    ['prerequisite_courses :  30 crédits IFT.', mots('30 crédits IFT'), 'manual'],
  ])('interprète « %s »', (texte, attendu, statut) => {
    // Act
    const exigences = exigencesDepuisTexte(texte);

    // Assert
    expect(exigences.prerequisites).toEqual(attendu);
    expect(exigences.status).toBe(statut);
  });

  it.each([
    ['« et » et « ou » mélangés', 'IFT1025 et MAT1000 ou MAT1400'],
    ['une virgule', 'IFT1025, IFT1065'],
    ['une parenthèse non fermée', '(IFT1025 ou IFT1065'],
    ['une condition devant un sigle', 'Pour le programme 1-175 : IFT1025 et IFT1065'],
  ])('ne devine pas : %s', (_cas, contenu) => {
    // Act
    const exigences = exigencesDepuisTexte(`prerequisite_courses :  ${contenu}`);

    // Assert
    expect(exigences.prerequisites).toEqual(mots(contenu));
    expect(exigences.status).toBe('manual');
  });

  it('sépare les cours concomitants', () => {
    // Act
    const exigences = exigencesDepuisTexte('prerequisite_courses :  MAT1400\n\nconcomitant_courses :  MAT1600');

    // Assert
    expect(exigences).toMatchObject({ prerequisites: c('MAT1400'), concomitants: c('MAT1600') });
  });

  it('un texte vide veut dire « aucun préalable », sauf si des sigles sont quand même associés', () => {
    expect(exigencesDepuisTexte('').status).toBe('none');
    expect(exigencesDepuisTexte('', ['IFT1025'])).toBeNull();
    expect(exigencesDepuisTexte(undefined)).toBeNull();
  });
});

describe('exigencesDuCours', () => {
  it('préfère l’arbre de Planifium quand il existe', () => {
    // Arrange
    const requirements = { status: 'exact', prerequisites: c('IFT1025') };

    // Act
    const exigences = exigencesDuCours({ requirements, requirement_text: 'prerequisite_courses :  IFT9999' });

    // Assert
    expect(exigences).toBe(requirements);
  });
});
