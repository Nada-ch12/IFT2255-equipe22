// Tests unitaires de ClientPlanifium (B3 : T02 « Planifium indisponible », T06).
// Style AAA ; Planifium, l'horloge et le dépôt sont remplacés par des doublures.

import { describe, it, expect, beforeEach } from 'vitest';
import { ClientPlanifium, normaliserSigle } from '../../src/planifium/ClientPlanifium.js';
import { CopiePlanifium, StatutAnalyse, Source } from '../../src/planifium/CopiePlanifium.js';
import { CoursIntrouvable, PlanifiumIndisponible, RequeteInvalide } from '../../src/planifium/erreurs.js';
import { DepotCopiesMemoire } from '../../src/depots/DepotCopiesMemoire.js';
import { HorlogeFixe } from '../../src/horloge.js';
import { fauxFetch, reponseJson, coursIFT2255 } from '../outils/fauxPlanifium.js';

const URL = 'https://planifium.test/api/v1';

describe('ClientPlanifium.lireCours', () => {
  let horloge;
  let depot;

  beforeEach(() => {
    horloge = new HorlogeFixe('2026-12-07T10:00:00Z');
    depot = new DepotCopiesMemoire();
  });

  function creerClient(fetch, delaiMaxMs = 50) {
    return new ClientPlanifium({ urlBase: URL, delaiMaxMs, fetch, horloge, depotCopies: depot });
  }

  it('renvoie le cours et enregistre une copie datée quand Planifium répond', async () => {
    // Arrange
    const fetch = fauxFetch({ '/courses/IFT2255': reponseJson(200, coursIFT2255()) });
    const client = creerClient(fetch);

    // Act
    const copie = await client.lireCours('ift 2255');

    // Assert
    expect(copie.sigle).toBe('IFT2255');
    expect(copie.source).toBe(Source.PLANIFIUM);
    expect(copie.importeLe.toISOString()).toBe('2026-12-07T10:00:00.000Z');
    expect(copie.jsonBrut.prerequisite_courses).toEqual(['IFT1025']);
    expect(await depot.derniereCopie('IFT2255')).toBe(copie);
    expect(fetch.appels[0].url.searchParams.get('response_level')).toBe('full');
  });

  it('T02 — renvoie la dernière copie, marquée copie-locale, quand Planifium est en panne', async () => {
    // Arrange
    await depot.enregistrer(CopiePlanifium.depuisReponse(coursIFT2255(), new Date('2026-11-03T08:00:00Z')));
    const client = creerClient(fauxFetch({ '/courses/IFT2255': 'panne' }));

    // Act
    const copie = await client.lireCours('IFT2255');

    // Assert
    expect(copie.source).toBe(Source.COPIE_LOCALE);
    expect(copie.estCopieLocale()).toBe(true);
    expect(copie.importeLe.toISOString()).toBe('2026-11-03T08:00:00.000Z');
    expect(copie.motifCopieLocale).toBe('réseau inaccessible');
  });

  it('T02 — utilise la copie quand Planifium dépasse le délai maximum', async () => {
    // Arrange
    await depot.enregistrer(CopiePlanifium.depuisReponse(coursIFT2255(), new Date('2026-11-03T08:00:00Z')));
    const client = creerClient(fauxFetch({ '/courses/IFT2255': 'lent' }), 20);

    // Act
    const copie = await client.lireCours('IFT2255');

    // Assert
    expect(copie.estCopieLocale()).toBe(true);
    expect(copie.motifCopieLocale).toBe('aucune réponse après 20 ms');
  });

  it('T02 — utilise la copie quand Planifium répond 500', async () => {
    // Arrange
    await depot.enregistrer(CopiePlanifium.depuisReponse(coursIFT2255(), new Date('2026-11-03T08:00:00Z')));
    const client = creerClient(fauxFetch({ '/courses/IFT2255': reponseJson(500, { detail: 'boom' }) }));

    // Act
    const copie = await client.lireCours('IFT2255');

    // Assert
    expect(copie.estCopieLocale()).toBe(true);
    expect(copie.motifCopieLocale).toBe('erreur HTTP 500');
  });

  it('lève PlanifiumIndisponible quand Planifium est en panne et qu’aucune copie n’existe', async () => {
    // Arrange
    const client = creerClient(fauxFetch({ '/courses/IFT2255': 'panne' }));

    // Act
    const lecture = client.lireCours('IFT2255');

    // Assert
    await expect(lecture).rejects.toBeInstanceOf(PlanifiumIndisponible);
  });

  it('lève CoursIntrouvable sur un 404, même si une ancienne copie existe', async () => {
    // Arrange
    await depot.enregistrer(CopiePlanifium.depuisReponse(coursIFT2255({ id: 'IFT9999' }), horloge.maintenant()));
    const client = creerClient(fauxFetch({}));

    // Act
    const lecture = client.lireCours('IFT9999');

    // Assert
    await expect(lecture).rejects.toBeInstanceOf(CoursIntrouvable);
  });

  it('refuse un sigle mal formé sans appeler Planifium', async () => {
    // Arrange
    const fetch = fauxFetch({});
    const client = creerClient(fetch);

    // Act
    const lecture = client.lireCours('génie');

    // Assert
    await expect(lecture).rejects.toBeInstanceOf(RequeteInvalide);
    expect(fetch.appels).toHaveLength(0);
  });

  it('T06 — marque « à vérifier » un cours dont les préalables sont à analyser manuellement', async () => {
    // Arrange
    const cours = coursIFT2255({ requirements: { status: 'manual', unparsed: ['Autorisation du professeur'] } });
    const client = creerClient(fauxFetch({ '/courses/IFT2255': reponseJson(200, cours) }));

    // Act
    const copie = await client.lireCours('IFT2255');

    // Assert
    expect(copie.statutAnalyse).toBe(StatutAnalyse.MANUEL);
    expect(copie.aVerifier).toBe(true);
  });
});

describe('ClientPlanifium.estDisponible', () => {
  it('renvoie vrai quand Planifium répond et faux quand il est en panne', async () => {
    // Arrange
    const options = { urlBase: URL, delaiMaxMs: 20, horloge: new HorlogeFixe('2026-12-07'), depotCopies: new DepotCopiesMemoire() };
    const enLigne = new ClientPlanifium({ ...options, fetch: fauxFetch({ '/courses': reponseJson(200, []) }) });
    const enPanne = new ClientPlanifium({ ...options, fetch: fauxFetch({ '/courses': 'lent' }) });

    // Act
    const [a, b] = await Promise.all([enLigne.estDisponible(), enPanne.estDisponible()]);

    // Assert
    expect(a).toBe(true);
    expect(b).toBe(false);
  });
});

describe('normaliserSigle', () => {
  it('retire les espaces et met en majuscules', () => {
    // Arrange
    const saisie = ' ift 2255 ';

    // Act
    const sigle = normaliserSigle(saisie);

    // Assert
    expect(sigle).toBe('IFT2255');
  });
});
