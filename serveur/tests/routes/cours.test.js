import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { creerApp } from '../../src/app.js';
import { ClientPlanifium } from '../../src/planifium/ClientPlanifium.js';
import { CopiePlanifium } from '../../src/planifium/CopiePlanifium.js';
import { DepotCopiesMemoire } from '../../src/depots/DepotCopiesMemoire.js';
import { HorlogeFixe } from '../../src/horloge.js';
import { fauxFetch, coursIFT2255, reponseJson } from '../outils/fauxPlanifium.js';

function preparer(routes) {
  const horloge = new HorlogeFixe('2026-12-18T10:00:00Z');
  const depotCopies = new DepotCopiesMemoire();
  const fetch = fauxFetch(routes);
  const clientPlanifium = new ClientPlanifium({ horloge, depotCopies, fetch, urlBase: 'https://planifium.test/api/v1' });
  return { app: creerApp({ horloge, clientPlanifium, depotCopies }), depotCopies, fetch };
}

describe('GET /api/cours/:sigle', () => {
  it('T01 — volet cours : recherche et détail, avec normalisation du sigle', async () => {
    // Arrange
    const { app, fetch, depotCopies } = preparer({ '/courses/IFT2255': reponseJson(200, coursIFT2255()) });

    // Act
    const res = await request(app).get('/api/cours/ift%202255');

    // Assert
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ sigle: 'IFT2255', source: 'planifium', donnees: { name: 'Génie logiciel', credits: 3 } });
    expect(fetch.appels[0].url.searchParams.get('response_level')).toBe('full');
    expect(await depotCopies.derniereCopie('IFT2255')).not.toBeNull();
  });

  it('Ajout B3 — sigle mal formé : 400 sans appel externe', async () => {
    // Arrange
    const { app, fetch } = preparer({});

    // Act
    const res = await request(app).get('/api/cours/abc');

    // Assert
    expect(res.status).toBe(400);
    expect(fetch.appels).toHaveLength(0);
  });

  it('Ajout B3 — cours inexistant : 404', async () => {
    // Arrange
    const { app } = preparer({});

    // Act
    const res = await request(app).get('/api/cours/IFT9999');

    // Assert
    expect(res.status).toBe(404);
    expect(res.body.erreur).toContain('IFT9999');
  });

  it('T02 — panne avec copie : 200, provenance locale, date originale et avertissement', async () => {
    // Arrange
    const { app, depotCopies } = preparer({ '/courses/IFT2255': 'panne' });
    await depotCopies.enregistrer(CopiePlanifium.depuisReponse(coursIFT2255(), '2026-10-20T10:00:00Z'));

    // Act
    const res = await request(app).get('/api/cours/IFT2255');

    // Assert
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ source: 'copie-locale', aVerifier: true, importeLe: '2026-10-20T10:00:00.000Z' });
    expect(await depotCopies.historique('IFT2255')).toHaveLength(1);
  });

  it('Ajout B3 — panne sans copie : 503 avec explication', async () => {
    // Arrange
    const { app } = preparer({ '/courses/IFT2255': 'panne' });

    // Act
    const res = await request(app).get('/api/cours/IFT2255');

    // Assert
    expect(res.status).toBe(503);
    expect(res.body.erreur).toContain('aucune copie locale');
  });
});
