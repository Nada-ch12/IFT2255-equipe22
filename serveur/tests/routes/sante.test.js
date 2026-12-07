// Tests de l'API (Supertest) : l'application est créée avec des doublures,
// sans base de données, sans réseau, avec une horloge fixe.

import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { creerApp } from '../../src/app.js';
import { HorlogeFixe } from '../../src/horloge.js';

function fauxClient(disponible) {
  return { estDisponible: async () => disponible };
}

describe('GET /api/sante', () => {
  it('renvoie ok et l’heure de l’horloge injectée', async () => {
    // Arrange
    const app = creerApp({ horloge: new HorlogeFixe('2026-12-07T10:00:00Z'), clientPlanifium: fauxClient(true) });

    // Act
    const reponse = await request(app).get('/api/sante');

    // Assert
    expect(reponse.status).toBe(200);
    expect(reponse.body).toEqual({ statut: 'ok', heure: '2026-12-07T10:00:00.000Z' });
  });
});

describe('GET /api/planifium/etat', () => {
  it('indique que Planifium est indisponible', async () => {
    // Arrange
    const app = creerApp({ horloge: new HorlogeFixe('2026-12-07'), clientPlanifium: fauxClient(false) });

    // Act
    const reponse = await request(app).get('/api/planifium/etat');

    // Assert
    expect(reponse.status).toBe(200);
    expect(reponse.body).toEqual({ disponible: false });
  });
});

describe('route inconnue', () => {
  it('répond 404 en JSON', async () => {
    // Arrange
    const app = creerApp({ horloge: new HorlogeFixe('2026-12-07'), clientPlanifium: fauxClient(true) });

    // Act
    const reponse = await request(app).get('/api/nexiste-pas');

    // Assert
    expect(reponse.status).toBe(404);
    expect(reponse.body.erreur).toBeDefined();
  });
});
