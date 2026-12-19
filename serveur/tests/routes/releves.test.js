// Tests de l'API des relevés (Supertest) : sans base, sans réseau, horloge fixe.

import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { creerApp } from '../../src/app.js';
import { HorlogeFixe } from '../../src/horloge.js';
import { ServiceReleves } from '../../src/releves/ServiceReleves.js';
import { DepotRelevesMemoire } from '../../src/depots/DepotRelevesMemoire.js';

function creerAppTest() {
  const horloge = new HorlogeFixe('2026-12-18T20:00:00Z');
  const clientPlanifium = { lireCours: async (sigle) => ({ sigle }), estDisponible: async () => true };
  const serviceReleves = new ServiceReleves({ clientPlanifium, depotReleves: new DepotRelevesMemoire(), horloge });
  return creerApp({ horloge, clientPlanifium, serviceReleves });
}

describe('POST /api/releves', () => {
  it('importe un relevé et répond 201', async () => {
    // Arrange
    const app = creerAppTest();

    // Act
    const reponse = await request(app)
      .post('/api/releves')
      .send({ etudiantId: 'E30', contenu: 'sigle,note,session\nIFT1015,A,A25' });

    // Assert
    expect(reponse.status).toBe(201);
    expect(reponse.body.cours).toHaveLength(1);
    expect(reponse.body.importeLe).toBe('2026-12-18T20:00:00.000Z');
  });

  it('répond 400 avec les détails quand le fichier est invalide', async () => {
    // Arrange
    const app = creerAppTest();

    // Act
    const reponse = await request(app).post('/api/releves').send({ etudiantId: 'E30', contenu: 'nimporte quoi' });

    // Assert
    expect(reponse.status).toBe(400);
    expect(reponse.body.details.length).toBeGreaterThan(0);
  });

  it('répond 400 quand le corps ne contient pas de contenu', async () => {
    // Arrange
    const app = creerAppTest();

    // Act
    const reponse = await request(app).post('/api/releves').send({ etudiantId: 'E30' });

    // Assert
    expect(reponse.status).toBe(400);
  });
});

describe('GET /api/releves/:etudiantId', () => {
  it('répond 404 quand aucun relevé n’a été importé', async () => {
    // Arrange
    const app = creerAppTest();

    // Act
    const reponse = await request(app).get('/api/releves/E8');

    // Assert
    expect(reponse.status).toBe(404);
    expect(reponse.body.erreur).toMatch(/impossibles à vérifier/);
  });

  it('renvoie le relevé importé', async () => {
    // Arrange
    const app = creerAppTest();
    await request(app).post('/api/releves').send({ etudiantId: 'E30', contenu: 'sigle,note,session\nIFT1015,A,A25' });

    // Act
    const reponse = await request(app).get('/api/releves/E30');

    // Assert
    expect(reponse.status).toBe(200);
    expect(reponse.body.cours[0]).toMatchObject({ sigle: 'IFT1015', reussi: true });
  });
});
