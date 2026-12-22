// Tests de l'API des profils et des suggestions (Supertest) : sans base, sans réseau, horloge fixe.

import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { creerApp } from '../../src/app.js';
import { HorlogeFixe } from '../../src/horloge.js';
import { ServiceReleves } from '../../src/releves/ServiceReleves.js';
import { ServiceSuggestions } from '../../src/suggestions/ServiceSuggestions.js';
import { DepotRelevesMemoire } from '../../src/depots/DepotRelevesMemoire.js';
import { DepotProfilsMemoire } from '../../src/depots/DepotProfilsMemoire.js';
import { PlanifiumIndisponible } from '../../src/planifium/erreurs.js';

function creerAppTest({ panne = false } = {}) {
  const horloge = new HorlogeFixe('2026-12-18T20:00:00Z');
  const clientPlanifium = {
    estDisponible: async () => !panne,
    lireCours: async (sigle) => ({ sigle }),
    appeler: async (chemin) => {
      if (panne) throw new PlanifiumIndisponible('réseau inaccessible');
      if (chemin === '/courses') {
        return [{ id: 'IFT2255', name: 'Génie logiciel', credits: 3, description: '', available_terms: { autumn: true } }];
      }
      return { status: 'yes', missing_courses: [], unmet: [], to_verify: [] };
    },
  };
  const depotProfils = new DepotProfilsMemoire();
  const serviceReleves = new ServiceReleves({ clientPlanifium, depotReleves: new DepotRelevesMemoire(), horloge });
  const serviceSuggestions = new ServiceSuggestions({ clientPlanifium, depotProfils, serviceReleves });
  return creerApp({ horloge, clientPlanifium, depotProfils, serviceReleves, serviceSuggestions });
}

describe('PUT/GET /api/etudiants/:id/profil', () => {
  it('enregistre puis relit le profil', async () => {
    // Arrange
    const app = creerAppTest();

    // Act
    const put = await request(app).put('/api/etudiants/E30/profil').send({ interets: ['logiciel'], disponibilite: 30 });
    const get = await request(app).get('/api/etudiants/E30/profil');

    // Assert
    expect(put.status).toBe(200);
    expect(get.body.interets).toEqual(['logiciel']);
  });

  it('répond 400 avec les détails pour un profil invalide', async () => {
    // Arrange
    const app = creerAppTest();

    // Act
    const reponse = await request(app).put('/api/etudiants/E30/profil').send({ interets: [], disponibilite: 99 });

    // Assert
    expect(reponse.status).toBe(400);
    expect(reponse.body.details).toHaveLength(2);
  });

  it('répond 404 quand le profil n’existe pas', async () => {
    // Act
    const reponse = await request(creerAppTest()).get('/api/etudiants/X/profil');

    // Assert
    expect(reponse.status).toBe(404);
  });
});

describe('GET /api/suggestions', () => {
  async function appAvecProfil(options) {
    const app = creerAppTest(options);
    await request(app).put('/api/etudiants/E30/profil').send({ interets: ['logiciel'], disponibilite: 30 });
    return app;
  }

  it('renvoie des suggestions expliquées', async () => {
    // Arrange
    const app = await appAvecProfil();

    // Act
    const reponse = await request(app).get('/api/suggestions').query({ etudiantId: 'E30', session: 'autumn' });

    // Assert
    expect(reponse.status).toBe(200);
    expect(reponse.body.releveImporte).toBe(false);
    expect(reponse.body.suggestions[0]).toMatchObject({ sigle: 'IFT2255' });
    expect(reponse.body.suggestions[0].raisons.length).toBeGreaterThan(0);
  });

  it('répond 400 sans etudiantId, avec une session inconnue ou une limite invalide', async () => {
    // Arrange
    const app = await appAvecProfil();

    // Act
    const sansId = await request(app).get('/api/suggestions');
    const session = await request(app).get('/api/suggestions').query({ etudiantId: 'E30', session: 'printemps' });
    const limite = await request(app).get('/api/suggestions').query({ etudiantId: 'E30', limite: 0 });

    // Assert
    expect([sansId.status, session.status, limite.status]).toEqual([400, 400, 400]);
  });

  it('répond 404 quand le profil est absent', async () => {
    // Act
    const reponse = await request(creerAppTest()).get('/api/suggestions').query({ etudiantId: 'E30' });

    // Assert
    expect(reponse.status).toBe(404);
  });

  it('répond 503 avec un message clair quand Planifium est en panne', async () => {
    // Arrange
    const app = await appAvecProfil({ panne: true });

    // Act
    const reponse = await request(app).get('/api/suggestions').query({ etudiantId: 'E30' });

    // Assert
    expect(reponse.status).toBe(503);
    expect(reponse.body.erreur).toMatch(/Planifium/);
  });
});
