// Tests unitaires de ServiceSuggestions (B3 : T03, T05, T06 ; cas « Suggérer des cours »).
// Style AAA ; Planifium, les dépôts et l'horloge sont remplacés par des doublures.

import { describe, it, expect, beforeEach } from 'vitest';
import { ServiceSuggestions, Eligibilite } from '../../src/suggestions/ServiceSuggestions.js';
import { Profil } from '../../src/profils/Profil.js';
import { DepotProfilsMemoire } from '../../src/depots/DepotProfilsMemoire.js';
import { DepotRelevesMemoire } from '../../src/depots/DepotRelevesMemoire.js';
import { ServiceReleves } from '../../src/releves/ServiceReleves.js';
import { HorlogeFixe } from '../../src/horloge.js';
import { PlanifiumIndisponible } from '../../src/planifium/erreurs.js';

const COURS = {
  IFT2255: { id: 'IFT2255', name: 'Génie logiciel', credits: 3, description: 'Conception de logiciel.', available_terms: { autumn: true, winter: false, summer: true } },
  IFT3700: { id: 'IFT3700', name: 'Science des données', credits: 3, description: 'Analyse de données.', available_terms: { autumn: false, winter: true, summer: false } },
  IFT1015: { id: 'IFT1015', name: 'Programmation 1', credits: 3, description: 'Introduction au logiciel.', available_terms: { autumn: true, winter: true, summer: true } },
  IFT6999: { id: 'IFT6999', name: 'Projet logiciel', credits: 12, description: 'Un gros projet.', available_terms: { autumn: true, winter: true, summer: true } },
};

/**
 * Faux ClientPlanifium. `recherche` : mot-clé (sans accent) -> liste de cours.
 * `eligibilite` : sigle -> réponse de l'API, ou 'panne'.
 */
function fauxClient({ recherche = {}, eligibilite = {}, rechercheEnPanne = false } = {}) {
  const appelsRecherche = [];
  return {
    appelsRecherche,
    appelsEligibilite: [],
    async lireCours(sigle) { return { sigle }; },
    async appeler(chemin, params, options) {
      if (chemin === '/courses') {
        if (rechercheEnPanne) throw new PlanifiumIndisponible('réseau inaccessible');
        appelsRecherche.push(params);
        return recherche[params.name ?? params.description] ?? [];
      }
      const sigle = chemin.split('/')[2];
      this.appelsEligibilite.push({ sigle, corps: options.corps });
      const r = eligibilite[sigle] ?? { status: 'yes', missing_courses: [], unmet: [], to_verify: [] };
      if (r === 'panne') throw new PlanifiumIndisponible('aucune réponse');
      return r;
    },
  };
}

describe('ServiceSuggestions.suggerer', () => {
  let depotProfils;
  let depotReleves;
  let serviceReleves;
  let horloge;

  beforeEach(async () => {
    horloge = new HorlogeFixe('2026-12-18T20:00:00Z');
    depotProfils = new DepotProfilsMemoire();
    depotReleves = new DepotRelevesMemoire();
    await depotProfils.enregistrer(Profil.creer('E30', { interets: ['logiciel', 'données'], disponibilite: 30 }));
  });

  function creer(client) {
    serviceReleves = new ServiceReleves({ clientPlanifium: client, depotReleves, horloge });
    return new ServiceSuggestions({ clientPlanifium: client, depotProfils, serviceReleves });
  }

  const recherche = { logiciel: [COURS.IFT2255, COURS.IFT1015, COURS.IFT6999], 'données': [COURS.IFT3700, COURS.IFT2255] };

  it('renvoie null quand la personne n’a pas de profil', async () => {
    // Arrange
    const service = creer(fauxClient());

    // Act
    const resultat = await service.suggerer('INCONNU');

    // Assert
    expect(resultat).toBeNull();
  });

  it('chaque suggestion a au moins une raison, et l’intérêt principal passe avant le second (T03)', async () => {
    // Arrange
    const service = creer(fauxClient({ recherche }));

    // Act
    const { suggestions } = await service.suggerer('E30');

    // Assert
    expect(suggestions.every((s) => s.raisons.length >= 1)).toBe(true);
    const sigles = suggestions.map((s) => s.sigle);
    expect(sigles.indexOf('IFT2255')).toBeLessThan(sigles.indexOf('IFT3700'));
    expect(suggestions.find((s) => s.sigle === 'IFT2255').raisons).toContain('correspond à votre intérêt principal (logiciel)');
  });

  it('changer l’intérêt principal change l’ordre (T03)', async () => {
    // Arrange
    const service = creer(fauxClient({ recherche }));
    await depotProfils.enregistrer(Profil.creer('E30', { interets: ['données', 'logiciel'], disponibilite: 30 }));

    // Act
    const { suggestions } = await service.suggerer('E30');

    // Assert
    expect(suggestions[0].sigle).toBe('IFT3700');
  });

  it('un mot dans le titre passe avant un mot seulement mentionné dans la description', async () => {
    // Arrange
    const service = creer(fauxClient({ recherche }));

    // Act
    const { suggestions } = await service.suggerer('E30');

    // Assert
    const sigles = suggestions.map((s) => s.sigle);
    expect(sigles.indexOf('IFT2255')).toBeLessThan(sigles.indexOf('IFT1015')); // titre « Génie logiciel » > description « …logiciel »
    expect(suggestions.find((s) => s.sigle === 'IFT1015').raisons).toContain('mentionne « logiciel » dans sa description');
  });

  it('cherche séparément dans le titre et dans la description pour chaque intérêt', async () => {
    // Arrange
    const client = fauxClient({ recherche });
    const service = creer(client);

    // Act
    await service.suggerer('E30');

    // Assert
    expect(client.appelsRecherche.filter((p) => p.name === 'logiciel')).toHaveLength(1);
    expect(client.appelsRecherche.filter((p) => p.description === 'logiciel')).toHaveLength(1);
    expect(client.appelsRecherche).toHaveLength(4); // 2 intérêts x (titre + description)
  });

  it('un cours qui correspond à deux intérêts gagne les deux raisons', async () => {
    // Arrange
    const service = creer(fauxClient({ recherche }));

    // Act
    const { suggestions } = await service.suggerer('E30');

    // Assert
    const ift2255 = suggestions.find((s) => s.sigle === 'IFT2255');
    expect(ift2255.raisons.filter((r) => r.startsWith('correspond à votre intérêt'))).toHaveLength(1);
    expect(suggestions.filter((s) => s.sigle === 'IFT2255')).toHaveLength(1); // pas de doublon
  });

  it('sans relevé : préalables « inconnu » avec la raison, sans appeler l’éligibilité (T05)', async () => {
    // Arrange
    const client = fauxClient({ recherche });
    const service = creer(client);

    // Act
    const resultat = await service.suggerer('E30');

    // Assert
    expect(resultat.releveImporte).toBe(false);
    expect(resultat.suggestions.every((s) => s.eligibilite.statut === Eligibilite.INCONNU)).toBe(true);
    expect(resultat.suggestions[0].raisons).toContain('préalables impossibles à vérifier : aucun relevé importé');
    expect(client.appelsEligibilite).toEqual([]);
  });

  it('avec relevé : envoie les cours réussis à Planifium et retire les cours déjà réussis', async () => {
    // Arrange
    const client = fauxClient({ recherche });
    const service = creer(client);
    await serviceReleves.importer('E30', 'sigle,note,session\nIFT1015,A,A25');

    // Act
    const resultat = await service.suggerer('E30');

    // Assert
    expect(resultat.suggestions.map((s) => s.sigle)).not.toContain('IFT1015');
    expect(client.appelsEligibilite[0].corps).toEqual({ completed_courses: ['IFT1015'] });
  });

  it('préalable manquant : statut « non satisfait », cours manquants nommés, cours déclassé (T04, T05)', async () => {
    // Arrange
    const client = fauxClient({
      recherche,
      eligibilite: { IFT2255: { status: 'no', missing_courses: ['IFT1025'], unmet: [], to_verify: [] } },
    });
    const service = creer(client);
    await serviceReleves.importer('E30', 'sigle,note,session\nIFT1015,A,A25');

    // Act
    const { suggestions } = await service.suggerer('E30');

    // Assert
    const ift2255 = suggestions.find((s) => s.sigle === 'IFT2255');
    expect(ift2255.eligibilite).toEqual({ statut: Eligibilite.NON, coursManquants: ['IFT1025'], autresConditions: [] });
    expect(ift2255.raisons).toContain('préalable manquant : IFT1025');
    expect(suggestions[suggestions.length - 1].sigle).toBe('IFT2255');
  });

  it('condition « manual » : statut « inconnu » avec les points à vérifier, jamais « satisfait » (T06)', async () => {
    // Arrange
    const client = fauxClient({
      recherche,
      eligibilite: { IFT3700: { status: 'unknown', missing_courses: [], unmet: [], to_verify: ['permission du professeur'] } },
    });
    const service = creer(client);
    await serviceReleves.importer('E30', 'sigle,note,session\nIFT1015,A,A25');

    // Act
    const { suggestions } = await service.suggerer('E30');

    // Assert
    const s = suggestions.find((x) => x.sigle === 'IFT3700');
    expect(s.eligibilite).toEqual({ statut: Eligibilite.INCONNU, aVerifier: ['permission du professeur'] });
    expect(s.raisons.at(-1)).toContain('permission du professeur');
  });

  it('Planifium en panne pour l’éligibilité d’un cours : ce cours est « inconnu », les autres restent évalués', async () => {
    // Arrange
    const client = fauxClient({ recherche, eligibilite: { IFT2255: 'panne' } });
    const service = creer(client);
    await serviceReleves.importer('E30', 'sigle,note,session\nIFT1015,A,A25');

    // Act
    const { suggestions } = await service.suggerer('E30');

    // Assert
    expect(suggestions.find((s) => s.sigle === 'IFT2255').eligibilite.statut).toBe(Eligibilite.INCONNU);
    expect(suggestions.find((s) => s.sigle === 'IFT3700').eligibilite.statut).toBe(Eligibilite.OUI);
  });

  it('Planifium en panne pour la recherche : l’erreur remonte (l’API répondra 503)', async () => {
    // Arrange
    const service = creer(fauxClient({ rechercheEnPanne: true }));

    // Act
    const suggerer = service.suggerer('E30');

    // Assert
    await expect(suggerer).rejects.toThrow(PlanifiumIndisponible);
  });

  it('la session choisie favorise les cours offerts habituellement et pénalise les autres', async () => {
    // Arrange
    const service = creer(fauxClient({ recherche }));

    // Act
    const { suggestions } = await service.suggerer('E30', { session: 'winter' });

    // Assert
    expect(suggestions.find((s) => s.sigle === 'IFT3700').raisons).toContain('offert habituellement à cette session');
    expect(suggestions.find((s) => s.sigle === 'IFT2255').raisons).toContain('pas offert habituellement à cette session');
  });

  it('un cours plus lourd que la disponibilité est signalé et déclassé, limite exacte incluse', async () => {
    // Arrange
    await depotProfils.enregistrer(Profil.creer('E30', { interets: ['logiciel'], disponibilite: 9 }));
    const service = creer(fauxClient({ recherche }));

    // Act
    const { suggestions } = await service.suggerer('E30');

    // Assert
    const lourd = suggestions.find((s) => s.sigle === 'IFT6999'); // 12 cr. = 36 h
    const limite = suggestions.find((s) => s.sigle === 'IFT2255'); // 3 cr. = 9 h, exactement la disponibilité
    expect(lourd.raisons.some((r) => r.startsWith('dépasserait votre disponibilité'))).toBe(true);
    expect(limite.raisons.some((r) => r.startsWith('dépasserait'))).toBe(false);
  });

  it('respecte la limite demandée', async () => {
    // Arrange
    const service = creer(fauxClient({ recherche }));

    // Act
    const { suggestions } = await service.suggerer('E30', { limite: 2 });

    // Assert
    expect(suggestions).toHaveLength(2);
  });

  it('l’accent n’empêche pas de reconnaître un intérêt (« donnees » trouve « données »)', async () => {
    // Arrange
    await depotProfils.enregistrer(Profil.creer('E30', { interets: ['données'], disponibilite: 30 }));
    const service = creer(fauxClient({ recherche }));

    // Act
    const { suggestions } = await service.suggerer('E30');

    // Assert
    expect(suggestions.find((s) => s.sigle === 'IFT3700').raisons).toContain('correspond à votre intérêt principal (données)');
  });

  it('sans arbre de préalables, applique le « ou » du texte au lieu du résultat de Planifium', async () => {
    // Arrange : Planifium réclame IFT1016, alors qu'IFT1015 suffit
    await depotReleves.remplacer({ etudiantId: 'E30', coursReussis: () => ['IFT1015'], aReussi: (s) => s === 'IFT1015' });
    const reponse = (texte) => ({ status: 'no', missing_courses: ['IFT1016'], unmet: [], to_verify: [], requirements_status: 'missing', requirement_text: texte });
    const service = creer(fauxClient({
      recherche: { logiciel: [COURS.IFT2255, COURS.IFT6999] },
      eligibilite: { IFT2255: reponse('prerequisite_courses :  IFT1015 ou IFT1016'), IFT6999: reponse('prerequisite_courses :  IFT1015 et IFT1016') },
    }));

    // Act
    const { suggestions } = await service.suggerer('E30');

    // Assert
    const statut = (sigle) => suggestions.find((s) => s.sigle === sigle).eligibilite.statut;
    expect(statut('IFT2255')).toBe(Eligibilite.OUI);
    expect(statut('IFT6999')).toBe(Eligibilite.NON);
  });
});
