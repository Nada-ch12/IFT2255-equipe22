// Routes techniques : état du serveur et de Planifium.
// Modèle à suivre pour les routes des cas d'utilisation : une fonction qui
// reçoit les dépendances et renvoie un Router Express.

import { Router } from 'express';

export function creerRoutesSante({ horloge, clientPlanifium }) {
  const routeur = Router();

  // GET /api/sante
  routeur.get('/sante', (req, res) => {
    res.json({ statut: 'ok', heure: horloge.maintenant().toISOString() });
  });

  // GET /api/planifium/etat
  routeur.get('/planifium/etat', async (req, res) => {
    res.json({ disponible: await clientPlanifium.estDisponible() });
  });

  return routeur;
}
