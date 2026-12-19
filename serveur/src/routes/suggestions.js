// Routes du cas « Suggérer des cours selon le profil ».
//   GET /api/suggestions?etudiantId=E30&session=winter&limite=10

import { Router } from 'express';

export function creerRoutesSuggestions({ serviceSuggestions }) {
  const routeur = Router();

  routeur.get('/', async (req, res, next) => {
    try {
      const { etudiantId, session } = req.query;
      if (!etudiantId) return res.status(400).json({ erreur: 'Le paramètre etudiantId est obligatoire.' });
      if (session !== undefined && !['autumn', 'winter', 'summer'].includes(session)) {
        return res.status(400).json({ erreur: 'session doit valoir autumn, winter ou summer.' });
      }
      const limite = req.query.limite === undefined ? 10 : Number(req.query.limite);
      if (!Number.isInteger(limite) || limite < 1 || limite > 50) {
        return res.status(400).json({ erreur: 'limite doit être un entier entre 1 et 50.' });
      }

      const resultat = await serviceSuggestions.suggerer(String(etudiantId), { session, limite });
      if (!resultat) return res.status(404).json({ erreur: 'Aucun profil : configurez d’abord votre profil.' });
      res.json(resultat);
    } catch (erreur) {
      next(erreur);
    }
  });

  return routeur;
}
