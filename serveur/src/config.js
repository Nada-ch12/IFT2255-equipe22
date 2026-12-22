// Lecture des variables d'environnement (voir .env.example).

import { URL_PLANIFIUM_DEFAUT } from './planifium/ClientPlanifium.js';

export function lireConfig(env = process.env) {
  return {
    port: Number(env.PORT ?? 3000),
    databaseUrl: env.DATABASE_URL || null,
    planifiumUrl: env.PLANIFIUM_URL || URL_PLANIFIUM_DEFAUT,
    planifiumDelaiMs: Number(env.PLANIFIUM_DELAI_MS ?? 8000),
  };
}
