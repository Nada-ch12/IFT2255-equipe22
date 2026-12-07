// Point d'entrée : assemble les vraies dépendances et démarre le serveur.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { creerApp } from './app.js';
import { lireConfig } from './config.js';
import { HorlogeSysteme } from './horloge.js';
import { ClientPlanifium } from './planifium/ClientPlanifium.js';
import { DepotCopiesMemoire } from './depots/DepotCopiesMemoire.js';
import { DepotCopiesPg } from './depots/DepotCopiesPg.js';

const config = lireConfig();
const horloge = new HorlogeSysteme();

let depotCopies;
if (config.databaseUrl) {
  const pool = new pg.Pool({ connectionString: config.databaseUrl });
  depotCopies = new DepotCopiesPg(pool);
  console.log('Base de données : PostgreSQL');
} else {
  depotCopies = new DepotCopiesMemoire();
  console.log('Base de données : mémoire (DATABASE_URL absent, données perdues à l\'arrêt)');
}

const clientPlanifium = new ClientPlanifium({
  urlBase: config.planifiumUrl,
  delaiMaxMs: config.planifiumDelaiMs,
  horloge,
  depotCopies,
});

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const app = creerApp({ horloge, clientPlanifium, depotCopies, dossierClient: path.join(racine, 'client', 'dist') });

app.listen(config.port, () => {
  console.log(`Cheminement est démarré : http://localhost:${config.port}`);
});
