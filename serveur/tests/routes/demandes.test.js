// Tests des routes /api/demandes (Supertest), sans réseau, sans base, horloge fixe.

import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { creerApp } from '../../src/app.js';
import { preparer } from '../outils/demandes.js';

const BASE = '/api/demandes/JD-30/A26';

describe('routes /api/demandes', () => {
  let app;

  beforeEach(async () => {
    const { service, horloge, clientPlanifium } = await preparer({ instant: '2026-11-11T14:00:00Z' });
    app = creerApp({ horloge, clientPlanifium, serviceDemandes: service });
  });

  it('vérifie puis ajoute un cours : 200, puis 201 avec le plan à jour', async () => {
    // Arrange (relevé avec IFT1015)

    // Act
    const verification = await request(app).get(`${BASE}/cours/ift1025/verification`);
    const ajout = await request(app).post(`${BASE}/cours`).send({ sigle: 'ift1025' });

    // Assert
    expect(verification.body.autorise).toBe(true);
    expect(ajout.status).toBe(201);
    expect(ajout.body.demande.etat).toBe('EN_ATTENTE');
    expect(ajout.body.plan.creditsEnDemande).toBe(3);
  });

  it('T05 — préalable manquant : 409 avec le résultat de chaque règle', async () => {
    // Arrange (IFT3395 exige IFT2125, absent du relevé)

    // Act
    const reponse = await request(app).post(`${BASE}/cours`).send({ sigle: 'IFT3395', avertissementsLus: true });

    // Assert
    expect(reponse.status).toBe(409);
    expect(reponse.body.verification.resultats[1].message).toContain('IFT2125');
  });

  it('sigle inconnu 404, sigle absent ou session mal écrite 400', async () => {
    // Arrange (rien)

    // Act
    const statuts = [
      (await request(app).post(`${BASE}/cours`).send({ sigle: 'ZZZ9999' })).status,
      (await request(app).post(`${BASE}/cours`)).status,
      (await request(app).get('/api/demandes/JD-30/hiver/offres')).status,
    ];

    // Assert
    expect(statuts).toEqual([404, 400, 400]);
  });

  it('T10 — postuler, réponse du tiers, acceptation', async () => {
    // Arrange
    const { body } = await request(app).post(`${BASE}/offres`).send({ offreId: 'PROJ' });
    const demande = `${BASE}/${body.demande.id}`;

    // Act
    const parErreur = await request(app).post(`${demande}/reponse`).send({ accepte: true, auteur: 'JD-30' });
    const tropTot = await request(app).post(`${demande}/acceptation`);
    const offre = await request(app).post(`${demande}/reponse`).send({ accepte: true, auteur: 'ENC-A' });
    const acceptation = await request(app).post(`${demande}/acceptation`);

    // Assert
    expect(parErreur.status).toBe(403);
    expect(tropTot.status).toBe(409); // T12 : pas de saut par-dessus l'offre
    expect(offre.body.demande.etat).toBe('OFFRE_RECUE');
    expect(acceptation.body.plan.creditsConfirmes).toBe(3);
  });

  it('liste les offres avec leur motif de fermeture ; postuler à une offre fermée donne 409', async () => {
    // Arrange (le 11 novembre, la date limite de VOLTA est passée)

    // Act
    const liste = await request(app).get(`${BASE}/offres`);
    const candidature = await request(app).post(`${BASE}/offres`).send({ offreId: 'VOLTA' });

    // Assert
    expect(liste.body.find((o) => o.id === 'PROJ').motifFermeture).toBeNull();
    expect(liste.body.find((o) => o.id === 'VOLTA').motifFermeture).toContain('2026-11-10');
    expect(candidature.status).toBe(409);
  });

  it('réponse sans « accepte » : 400 ; demande inconnue : 404', async () => {
    // Arrange (rien)

    // Act
    const incomplete = await request(app).post(`${BASE}/X-1/reponse`).send({ auteur: 'ENC-A' });
    const inconnue = await request(app).post(`${BASE}/X-1/acceptation`);

    // Assert
    expect(incomplete.status).toBe(400);
    expect(inconnue.status).toBe(404);
  });
});
