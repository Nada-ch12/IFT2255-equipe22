// Tests des routes du plan et du retrait (Supertest), sans réseau, sans base, horloge fixe.

import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { creerApp } from '../../src/app.js';
import { DepotPlansMemoire } from '../../src/depots/DepotPlansMemoire.js';
import { CalendrierEcheances } from '../../src/echeances/CalendrierEcheances.js';
import { ServiceEcheancesRetraits } from '../../src/echeances/ServiceEcheancesRetraits.js';
import { HorlogeFixe } from '../../src/horloge.js';
import { CALENDRIER_A26, CINQ_COURS, planAvec } from '../outils/plans.js';

const RETRAIT = '/api/plans/JD-30/A26/demandes/STT1700/retrait';

describe('routes /api/plans', () => {
  let app;
  let horloge;
  let depotPlans;

  beforeEach(async () => {
    horloge = new HorlogeFixe('2026-10-15T14:00:00Z');
    depotPlans = new DepotPlansMemoire();
    const serviceEcheancesRetraits = new ServiceEcheancesRetraits({ depotPlans, calendrier: new CalendrierEcheances(CALENDRIER_A26), horloge });
    app = creerApp({ horloge, clientPlanifium: {}, depotPlans, serviceEcheancesRetraits });
    await depotPlans.enregistrer(planAvec(CINQ_COURS));
  });

  it('GET retrait montre les conséquences, puis POST confirmé retire le cours', async () => {
    // Arrange (plan de 15 crédits)

    // Act
    const apercu = await request(app).get(RETRAIT);
    const retrait = await request(app).post(RETRAIT).send({ confirme: true });

    // Assert
    expect(apercu.status).toBe(200);
    expect(apercu.body.creditsApres).toBe(12);
    expect(retrait.status).toBe(200);
    expect(retrait.body.creditsConfirmes).toBe(12);
  });

  it('POST sans confirmation répond 400 et ne change rien', async () => {
    // Arrange (plan de 15 crédits)

    // Act
    const reponse = await request(app).post(RETRAIT);
    const plan = await request(app).get('/api/plans/JD-30/A26');

    // Assert
    expect(reponse.status).toBe(400);
    expect(plan.body.creditsConfirmes).toBe(15);
  });

  it('T14 (cas B) — POST après la date limite répond 409 avec les démarches', async () => {
    // Arrange
    horloge.fixer('2026-11-09T15:00:00Z');

    // Act
    const reponse = await request(app).post(RETRAIT).send({ confirme: true });

    // Assert
    expect(reponse.status).toBe(409);
    expect(reponse.body.demarches.join(' ')).toContain('Registrariat');
  });

  it('répond 404 pour une activité absente et 400 pour une session mal écrite', async () => {
    // Arrange (plan de 15 crédits)

    // Act
    const absente = await request(app).get('/api/plans/JD-30/A26/demandes/XXX0000/retrait');
    const session = await request(app).get('/api/plans/JD-30/hiver');

    // Assert
    expect(absente.status).toBe(404);
    expect(session.status).toBe(400);
  });

  it('le plan d’exemple ne remplace jamais un plan réel', async () => {
    // Arrange (un plan réel existe en A26, aucun en H27)

    // Act
    const reel = await request(app).post('/api/plans/JD-30/A26/demonstration');
    const vide = await request(app).post('/api/plans/JD-30/H27/demonstration');

    // Assert
    expect(reel.status).toBe(409);
    expect(vide.status).toBe(201);
    expect(vide.body.creditsConfirmes).toBe(15);
  });
});
