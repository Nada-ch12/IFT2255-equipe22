// Construction de l'application Express. Toutes les dépendances sont injectées :
// les tests créent l'application avec une horloge fixe et un faux Planifium.

import { existsSync } from 'node:fs';
import path from 'node:path';
import express from 'express';
import { creerRoutesSante } from './routes/sante.js';
import { creerRoutesCours } from './routes/cours.js';
import { creerRoutesReleves } from './routes/releves.js';
import { creerRoutesProfils } from './routes/profils.js';
import { creerRoutesSuggestions } from './routes/suggestions.js';
import { creerRoutesDemandes } from './routes/demandes.js';
import { creerRoutesPlans } from './routes/plans.js';
import { CoursIntrouvable, PlanifiumIndisponible, RequeteInvalide } from './planifium/erreurs.js';

/**
 * @param {object} deps
 * @param {import('./horloge.js').HorlogeSysteme} deps.horloge
 * @param {import('./planifium/ClientPlanifium.js').ClientPlanifium} deps.clientPlanifium
 * @param {string} [deps.dossierClient] dossier du frontend compilé (client/dist)
 */
export function creerApp(deps) {
  const app = express();
  app.use(express.json());

  const api = express.Router();
  api.use(creerRoutesSante(deps));

  // --- Routes des cas d'utilisation (une ligne par cas) ---------------------
  api.use('/cours', creerRoutesCours(deps));            // Chercher un cours
  if (deps.serviceEcheancesRetraits) api.use('/plans', creerRoutesPlans(deps)); // Plan de session, Retirer un cours
  if (deps.serviceReleves) api.use('/releves', creerRoutesReleves(deps)); // Importer un relevé
  if (deps.serviceDemandes) api.use('/demandes', creerRoutesDemandes(deps)); // Ajouter un cours, Postuler à une offre
  if (deps.depotProfils) api.use('/etudiants', creerRoutesProfils(deps)); // Profil
  if (deps.serviceSuggestions) api.use('/suggestions', creerRoutesSuggestions(deps)); // Suggérer des cours
  // --------------------------------------------------------------------------

  app.use('/api', api);
  app.use('/api', (req, res) => res.status(404).json({ erreur: 'Route inconnue.' }));

  // Frontend compilé (React). En développement, Vite le sert sur le port 5173.
  const dossierClient = deps.dossierClient;
  if (dossierClient && existsSync(path.join(dossierClient, 'index.html'))) {
    app.use(express.static(dossierClient));
    app.use((req, res, next) => (req.method === 'GET' ? res.sendFile(path.join(dossierClient, 'index.html')) : next()));
  }

  app.use(gererErreurs);
  return app;
}

/** Traduit les erreurs du domaine en réponses HTTP lisibles. */
export function gererErreurs(erreur, req, res, next) {
  if (res.headersSent) return next(erreur);
  if (erreur instanceof CoursIntrouvable) {
    return res.status(404).json({ erreur: erreur.message });
  }
  if (erreur instanceof RequeteInvalide) {
    return res.status(400).json({ erreur: erreur.message, details: erreur.details ?? null });
  }
  if (erreur instanceof PlanifiumIndisponible) {
    return res.status(503).json({
      erreur: "Le répertoire des cours (Planifium) ne répond pas et aucune copie locale n'est disponible. Réessayez plus tard.",
      motif: erreur.motif,
    });
  }
  if (erreur?.type === 'entity.parse.failed') {
    return res.status(400).json({ erreur: 'Corps JSON invalide.' });
  }
  console.error(erreur);
  return res.status(500).json({ erreur: 'Erreur interne du serveur.' });
}
