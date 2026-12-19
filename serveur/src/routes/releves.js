// Routes du cas « Importer un relevé de notes ».
//   POST /api/releves            { etudiantId, contenu }  -> 201 + relevé et avertissements
//   GET  /api/releves/:etudiantId                         -> 200 relevé, ou 404 s'il n'y en a pas

import { Router } from 'express';
import { ReleveInvalide } from '../releves/erreurs.js';

export function creerRoutesReleves({ serviceReleves }) {
  const routeur = Router();

  routeur.post('/', async (req, res, next) => {
    try {
      const { etudiantId, contenu } = req.body ?? {};
      const releve = await serviceReleves.importer(etudiantId, contenu);
      res.status(201).json(releve.versJSON());
    } catch (erreur) {
      if (erreur instanceof ReleveInvalide) {
        return res.status(400).json({ erreur: erreur.message, details: erreur.details });
      }
      next(erreur);
    }
  });

  routeur.get('/:etudiantId', async (req, res, next) => {
    try {
      const releve = await serviceReleves.obtenir(req.params.etudiantId);
      if (!releve) return res.status(404).json({ erreur: 'Aucun relevé importé : les préalables sont impossibles à vérifier.' });
      res.json(releve.versJSON());
    } catch (erreur) {
      next(erreur);
    }
  });

  return routeur;
}
