// Profil de la personne étudiante (utilisé par « Suggérer des cours »).
//   PUT /api/etudiants/:id/profil   { interets[1..3], disponibilite, programId?, gpa? }
//   GET /api/etudiants/:id/profil

import { Router } from 'express';
import { Profil, ProfilInvalide } from '../profils/Profil.js';

export function creerRoutesProfils({ depotProfils }) {
  const routeur = Router();

  routeur.put('/:id/profil', async (req, res, next) => {
    try {
      const profil = Profil.creer(req.params.id, req.body);
      await depotProfils.enregistrer(profil);
      res.json(profil.versJSON());
    } catch (erreur) {
      if (erreur instanceof ProfilInvalide) return res.status(400).json({ erreur: erreur.message, details: erreur.details });
      next(erreur);
    }
  });

  routeur.get('/:id/profil', async (req, res, next) => {
    try {
      const profil = await depotProfils.obtenir(req.params.id);
      if (!profil) return res.status(404).json({ erreur: 'Aucun profil : configurez d’abord votre profil.' });
      res.json(profil.versJSON());
    } catch (erreur) {
      next(erreur);
    }
  });

  return routeur;
}
