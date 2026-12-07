// Tests unitaires du gestionnaire d'erreurs : chaque erreur du domaine a son code HTTP.

import { describe, it, expect } from 'vitest';
import { gererErreurs } from '../../src/app.js';
import { CoursIntrouvable, PlanifiumIndisponible, RequeteInvalide } from '../../src/planifium/erreurs.js';

function fausseReponse() {
  return {
    headersSent: false,
    code: null,
    corps: null,
    status(code) { this.code = code; return this; },
    json(corps) { this.corps = corps; return this; },
  };
}

describe('gererErreurs', () => {
  it.each([
    [new CoursIntrouvable('IFT9999'), 404],
    [new RequeteInvalide('sigle'), 400],
    [new PlanifiumIndisponible('erreur HTTP 502'), 503],
  ])('traduit %s en %i', (erreur, codeAttendu) => {
    // Arrange
    const res = fausseReponse();

    // Act
    gererErreurs(erreur, {}, res, () => {});

    // Assert
    expect(res.code).toBe(codeAttendu);
    expect(res.corps.erreur).toEqual(expect.any(String));
  });
});
