// Tests unitaires de ServiceReleves (cas « Importer un relevé de notes »).
// Style AAA ; Planifium (ClientPlanifium), le dépôt et l'horloge sont des doublures.

import { describe, it, expect, beforeEach } from 'vitest';
import { ServiceReleves } from '../../src/releves/ServiceReleves.js';
import { ReleveInvalide } from '../../src/releves/erreurs.js';
import { DepotRelevesMemoire } from '../../src/depots/DepotRelevesMemoire.js';
import { HorlogeFixe } from '../../src/horloge.js';
import { CoursIntrouvable, PlanifiumIndisponible } from '../../src/planifium/erreurs.js';

/** Faux ClientPlanifium : `reponses` associe un sigle à 'ok', 'inconnu' ou 'panne'. */
function fauxClient(reponses) {
  return {
    appels: [],
    async lireCours(sigle) {
      this.appels.push(sigle);
      const r = reponses[sigle] ?? 'ok';
      if (r === 'inconnu') throw new CoursIntrouvable(sigle);
      if (r === 'panne') throw new PlanifiumIndisponible('aucune réponse après 50 ms');
      return { sigle };
    },
  };
}

const ENTETE = 'sigle,note,session\n';

describe('ServiceReleves.importer', () => {
  let depot;
  let horloge;

  beforeEach(() => {
    depot = new DepotRelevesMemoire();
    horloge = new HorlogeFixe('2026-12-18T20:00:00Z');
  });

  function creerService(reponses = {}) {
    const client = fauxClient(reponses);
    return { service: new ServiceReleves({ clientPlanifium: client, depotReleves: depot, horloge }), client };
  }

  it('importe un relevé valide, le date avec l’horloge et l’enregistre', async () => {
    // Arrange
    const { service } = creerService();

    // Act
    const releve = await service.importer('E30', ENTETE + 'IFT1015,A,A25\nMAT1978,C,H26');

    // Assert
    expect(releve.importeLe.toISOString()).toBe('2026-12-18T20:00:00.000Z');
    expect(releve.coursReussis()).toEqual(['IFT1015', 'MAT1978']);
    expect(releve.avertissements).toEqual([]);
    expect(await service.obtenir('E30')).toBe(releve);
  });

  it('ne compte pas un cours échoué parmi les cours réussis', async () => {
    // Arrange
    const { service } = creerService();

    // Act
    const releve = await service.importer('E30', ENTETE + 'IFT1015,A,A25\nSTT1700,F,A25');

    // Assert
    expect(releve.coursReussis()).toEqual(['IFT1015']);
    expect(releve.aReussi('STT1700')).toBe(false);
  });

  it('refuse un fichier vide et n’enregistre rien', async () => {
    // Arrange
    const { service } = creerService();

    // Act
    const importer = service.importer('E30', '   ');

    // Assert
    await expect(importer).rejects.toThrow(ReleveInvalide);
    expect(await service.obtenir('E30')).toBeNull();
  });

  it('refuse un fichier sans aucune ligne valide et détaille les erreurs', async () => {
    // Arrange
    const { service } = creerService();

    // Act
    const erreur = await service.importer('E30', ENTETE + 'XX,A,A25\nIFT1015,Z,A25').catch((e) => e);

    // Assert
    expect(erreur).toBeInstanceOf(ReleveInvalide);
    expect(erreur.details).toHaveLength(2);
    expect(await service.obtenir('E30')).toBeNull();
  });

  it('ignore une ligne invalide, garde les autres et signale la ligne', async () => {
    // Arrange
    const { service } = creerService();

    // Act
    const releve = await service.importer('E30', ENTETE + 'IFT1015,A,A25\nIFT1025,Z,A25');

    // Assert
    expect(releve.coursReussis()).toEqual(['IFT1015']);
    expect(releve.avertissements).toEqual([{ ligne: 3, motif: 'Note inconnue : « Z »' }]);
  });

  it('ignore un sigle inconnu de Planifium avec un avertissement', async () => {
    // Arrange
    const { service } = creerService({ ABC1234: 'inconnu' });

    // Act
    const releve = await service.importer('E30', ENTETE + 'IFT1015,A,A25\nABC1234,A,A25');

    // Assert
    expect(releve.coursReussis()).toEqual(['IFT1015']);
    expect(releve.avertissements[0]).toMatchObject({ sigle: 'ABC1234' });
  });

  it('garde les cours « à vérifier » quand Planifium est en panne (aucune perte de données)', async () => {
    // Arrange
    const { service } = creerService({ IFT1015: 'panne', MAT1978: 'panne' });

    // Act
    const releve = await service.importer('E30', ENTETE + 'IFT1015,A,A25\nMAT1978,B,H26');

    // Assert
    expect(releve.cours.every((c) => c.aVerifier)).toBe(true);
    expect(releve.coursReussis()).toEqual(['IFT1015', 'MAT1978']);
    expect(releve.avertissements).toHaveLength(2);
  });

  it('refuse le relevé si aucun sigle n’existe dans Planifium', async () => {
    // Arrange
    const { service } = creerService({ ABC1234: 'inconnu' });

    // Act
    const importer = service.importer('E30', ENTETE + 'ABC1234,A,A25');

    // Assert
    await expect(importer).rejects.toThrow(ReleveInvalide);
    expect(await service.obtenir('E30')).toBeNull();
  });

  it('un sigle répété : la dernière ligne gagne, avec avertissement', async () => {
    // Arrange
    const { service } = creerService();

    // Act
    const releve = await service.importer('E30', ENTETE + 'IFT1015,F,A25\nIFT1015,B,H26');

    // Assert
    expect(releve.cours).toHaveLength(1);
    expect(releve.cours[0]).toMatchObject({ note: 'B', session: 'H26', reussi: true });
    expect(releve.avertissements).toHaveLength(1);
  });

  it('un nouvel import remplace le relevé précédent', async () => {
    // Arrange
    const { service } = creerService();
    await service.importer('E30', ENTETE + 'IFT1015,A,A25');

    // Act
    await service.importer('E30', ENTETE + 'MAT1978,B,H26');

    // Assert
    expect((await service.obtenir('E30')).coursReussis()).toEqual(['MAT1978']);
  });

  it('n’interroge pas Planifium deux fois pour le même sigle', async () => {
    // Arrange
    const { service, client } = creerService();

    // Act
    await service.importer('E30', ENTETE + 'IFT1015,A,A25\nIFT1015,B,H26');

    // Assert
    expect(client.appels).toEqual(['IFT1015']);
  });

  it('obtenir renvoie null (et non une liste vide) quand aucun relevé n’a été importé', async () => {
    // Arrange
    const { service } = creerService();

    // Act
    const releve = await service.obtenir('E8');

    // Assert
    expect(releve).toBeNull();
  });
});
