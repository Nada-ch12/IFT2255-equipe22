// Point d'entrée : assemble les vraies dépendances et démarre le serveur.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { creerApp } from './app.js';
import { lireConfig } from './config.js';
import { HorlogeSysteme } from './horloge.js';
import { ClientPlanifium } from './planifium/ClientPlanifium.js';
import { DepotCopiesMemoire } from './depots/DepotCopiesMemoire.js';
import { DepotCopiesPg } from './depots/DepotCopiesPg.js';
import { DepotRelevesMemoire } from './depots/DepotRelevesMemoire.js';
import { DepotRelevesPg } from './depots/DepotRelevesPg.js';
import { ServiceReleves } from './releves/ServiceReleves.js';
import { DepotProfilsMemoire } from './depots/DepotProfilsMemoire.js';
import { DepotProfilsPg } from './depots/DepotProfilsPg.js';
import { ServiceSuggestions } from './suggestions/ServiceSuggestions.js';
import { DepotPlansMemoire } from './depots/DepotPlansMemoire.js';
import { DepotPlansPg } from './depots/DepotPlansPg.js';
import { CalendrierEcheances } from './echeances/CalendrierEcheances.js';
import { ServiceEcheancesRetraits } from './echeances/ServiceEcheancesRetraits.js';
import { CatalogueOffres } from './catalogue/CatalogueOffres.js';
import { ServiceDemandes } from './demandes/ServiceDemandes.js';

const config = lireConfig();
const horloge = new HorlogeSysteme();

let depotCopies;
let depotReleves;
let depotProfils;
let depotPlans;
if (config.databaseUrl) {
  const pool = new pg.Pool({ connectionString: config.databaseUrl });
  depotCopies = new DepotCopiesPg(pool);
  depotReleves = new DepotRelevesPg(pool);
  depotProfils = new DepotProfilsPg(pool);
  depotPlans = new DepotPlansPg(pool);
  console.log('Base de données : PostgreSQL');
} else {
  depotCopies = new DepotCopiesMemoire();
  depotReleves = new DepotRelevesMemoire();
  depotProfils = new DepotProfilsMemoire();
  depotPlans = new DepotPlansMemoire();
  console.log('Base de données : mémoire (DATABASE_URL absent, données perdues à l\'arrêt)');
}

const clientPlanifium = new ClientPlanifium({
  urlBase: config.planifiumUrl,
  delaiMaxMs: config.planifiumDelaiMs,
  horloge,
  depotCopies,
});

const serviceReleves = new ServiceReleves({ clientPlanifium, depotReleves, horloge });
const serviceSuggestions = new ServiceSuggestions({ clientPlanifium, depotProfils, serviceReleves });
const lireDonnees = (fichier) => JSON.parse(readFileSync(new URL(`../donnees/${fichier}`, import.meta.url), 'utf8'));
const calendrier = new CalendrierEcheances(lireDonnees('echeances.json'));
const serviceEcheancesRetraits = new ServiceEcheancesRetraits({ depotPlans, calendrier, horloge });
const serviceDemandes = new ServiceDemandes({
  clientPlanifium, depotPlans, depotProfils, serviceReleves, horloge,
  catalogueOffres: new CatalogueOffres(lireDonnees('offres.json')),
});

// Planificateur : fait expirer les demandes sans réponse, toutes les heures.
// Il agit dans le processus du serveur (auteur « SYSTEME ») : aucune route ne permet de le déclencher.
const UNE_HEURE_MS = 60 * 60 * 1000;
setInterval(() => {
  serviceDemandes.expirerEchues().catch((e) => console.error('Expiration des demandes :', e.message));
}, UNE_HEURE_MS).unref();

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const app = creerApp({ horloge, clientPlanifium, depotCopies, serviceReleves, depotProfils, serviceSuggestions, depotPlans, serviceEcheancesRetraits, serviceDemandes, dossierClient: path.join(racine, 'client', 'dist') });

app.listen(config.port, () => {
  console.log(`Cheminement est démarré : http://localhost:${config.port}`);
});
