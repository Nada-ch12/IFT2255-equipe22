// ServiceReleves : cas d'utilisation « Importer un relevé de notes ».
// Dépendances injectées : clientPlanifium (vérifie les sigles), depotReleves, horloge.
//
// Règles :
//  - fichier vide ou sans aucune ligne valide -> ReleveInvalide, rien n'est enregistré ;
//  - une ligne invalide est ignorée et signalée, les autres sont gardées ;
//  - sigle inconnu de Planifium -> ligne ignorée + avertissement ;
//  - Planifium indisponible (sans copie) -> ligne gardée, marquée « à vérifier » ;
//  - un sigle répété : la dernière ligne gagne, avec avertissement ;
//  - un nouvel import remplace le relevé précédent de la personne.

import { Releve } from './Releve.js';
import { ReleveInvalide } from './erreurs.js';
import { analyserReleve } from './AnalyseurReleve.js';
import { CoursIntrouvable, PlanifiumIndisponible } from '../planifium/erreurs.js';

export class ServiceReleves {
  #clientPlanifium;
  #depot;
  #horloge;

  constructor({ clientPlanifium, depotReleves, horloge }) {
    this.#clientPlanifium = clientPlanifium;
    this.#depot = depotReleves;
    this.#horloge = horloge;
  }

  async importer(etudiantId, texte) {
    if (!etudiantId) throw new ReleveInvalide('Identifiant de la personne étudiante manquant.');
    if (String(texte ?? '').trim() === '') throw new ReleveInvalide('Le fichier est vide.');

    const { lignes, erreurs } = analyserReleve(texte);
    const avertissements = erreurs.map((e) => ({ ligne: e.ligne, motif: e.motif }));
    if (lignes.length === 0) {
      throw new ReleveInvalide('Aucune ligne valide dans le relevé.', erreurs);
    }

    // Sigle répété : la dernière ligne gagne.
    const parSigle = new Map();
    for (const l of lignes) {
      if (parSigle.has(l.sigle)) avertissements.push({ sigle: l.sigle, motif: `Sigle répété : la dernière ligne est gardée.` });
      parSigle.set(l.sigle, l);
    }

    const cours = [];
    for (const l of parSigle.values()) {
      try {
        await this.#clientPlanifium.lireCours(l.sigle);
        cours.push({ ...l, aVerifier: false });
      } catch (erreur) {
        if (erreur instanceof CoursIntrouvable) {
          avertissements.push({ sigle: l.sigle, motif: 'Sigle inconnu de Planifium : ligne ignorée.' });
        } else if (erreur instanceof PlanifiumIndisponible) {
          cours.push({ ...l, aVerifier: true });
          avertissements.push({ sigle: l.sigle, motif: 'Planifium ne répond pas : sigle non vérifié (à vérifier).' });
        } else {
          throw erreur;
        }
      }
    }

    if (cours.length === 0) {
      throw new ReleveInvalide('Aucun cours du relevé n’existe dans Planifium.', avertissements);
    }

    const releve = new Releve({ etudiantId, importeLe: this.#horloge.maintenant(), cours, avertissements });
    await this.#depot.remplacer(releve);
    return releve;
  }

  /** Renvoie le relevé importé, ou null s'il n'y en a jamais eu (≠ relevé vide). */
  async obtenir(etudiantId) {
    return this.#depot.obtenir(etudiantId);
  }
}
