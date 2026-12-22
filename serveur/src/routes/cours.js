import express from 'express';
import { ServiceCatalogue } from '../catalogue/ServiceCatalogue.js';

export function creerRoutesCours(deps) {
  const routeur = express.Router();
  const catalogue = new ServiceCatalogue(deps);

  // Le sigle est normalisé et validé par ClientPlanifium.
  // Express 5 transmet les erreurs asynchrones à gererErreurs.
  routeur.get('/:sigle', async (req, res) => {
    res.json(await catalogue.chercherCours(req.params.sigle));
  });

  return routeur;
}
