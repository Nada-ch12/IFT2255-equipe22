// Routes des cas « Ajouter un cours à une session » et « Postuler à une offre ».
// Préfixe : /api/demandes/:etudiantId/:session
//   GET  /cours/:sigle/verification    résultat des règles, rien n'est créé
//   POST /cours                        { sigle, avertissementsLus }   -> 201
//   GET  /offres                       offres et motif de fermeture éventuel
//   GET  /offres/:offreId/verification
//   POST /offres                       { offreId, avertissementsLus } -> 201
//   POST /:demandeId/reponse           { accepte, auteur }  réponse du tiers (simulée dans l'écran)
//   POST /:demandeId/acceptation | declin | annulation      décision de la personne étudiante

import { Router } from 'express';
import { TransitionInterdite } from '../demandes/Demande.js';
import { AjoutRefuse, AvertissementsNonLus, DemandeExpiree, InterlocuteurNonAutorise, OffreFermee, OffreIntrouvable } from '../demandes/erreurs.js';
import { DemandeIntrouvable } from '../echeances/erreurs.js';

const versJSON = ({ demande, plan }) => ({ demande: demande.versJSON(), plan: plan.versJSON() });

export function creerRoutesDemandes({ serviceDemandes }) {
  const routeur = Router();
  const base = '/:etudiantId/:session';

  routeur.param('session', (req, res, next, session) => {
    if (!/^[AHE]\d{2}$/.test(session)) return res.status(400).json({ erreur: 'Session invalide (exemple : H27).' });
    next();
  });

  routeur.get(`${base}/cours/:sigle/verification`, async (req, res) => {
    const { etudiantId, session, sigle } = req.params;
    res.json(await serviceDemandes.verifierCours(etudiantId, session, sigle));
  });

  routeur.post(`${base}/cours`, async (req, res) => {
    const { etudiantId, session } = req.params;
    const { sigle, avertissementsLus } = req.body ?? {};
    res.status(201).json(versJSON(await serviceDemandes.demanderCours(etudiantId, session, sigle, { avertissementsLus })));
  });

  routeur.get(`${base}/offres`, (req, res) => {
    res.json(serviceDemandes.listerOffres(req.params.session));
  });

  routeur.get(`${base}/offres/:offreId/verification`, async (req, res) => {
    const { etudiantId, session, offreId } = req.params;
    res.json(await serviceDemandes.verifierOffre(etudiantId, session, offreId));
  });

  routeur.post(`${base}/offres`, async (req, res) => {
    const { etudiantId, session } = req.params;
    const { offreId, avertissementsLus } = req.body ?? {};
    res.status(201).json(versJSON(await serviceDemandes.postuler(etudiantId, session, offreId, { avertissementsLus })));
  });

  routeur.post(`${base}/:demandeId/reponse`, async (req, res) => {
    const { etudiantId, session, demandeId } = req.params;
    const { accepte, auteur } = req.body ?? {};
    if (typeof accepte !== 'boolean') return res.status(400).json({ erreur: 'accepte doit valoir true ou false.' });
    res.json(versJSON(await serviceDemandes.repondre(etudiantId, session, demandeId, accepte, auteur)));
  });

  const decisions = { acceptation: 'accepterOffre', declin: 'declinerOffre', annulation: 'annuler' };
  for (const [chemin, methode] of Object.entries(decisions)) {
    routeur.post(`${base}/:demandeId/${chemin}`, async (req, res) => {
      const { etudiantId, session, demandeId } = req.params;
      res.json(versJSON(await serviceDemandes[methode](etudiantId, session, demandeId)));
    });
  }

  routeur.use((erreur, req, res, next) => {
    const corps = { erreur: erreur.message };
    if (erreur instanceof AjoutRefuse || erreur instanceof AvertissementsNonLus) {
      return res.status(409).json({ ...corps, verification: erreur.verification });
    }
    if (erreur instanceof OffreIntrouvable || erreur instanceof DemandeIntrouvable) return res.status(404).json(corps);
    if (erreur instanceof InterlocuteurNonAutorise) return res.status(403).json(corps);
    if (erreur instanceof OffreFermee || erreur instanceof DemandeExpiree || erreur instanceof TransitionInterdite) return res.status(409).json(corps);
    next(erreur);
  });

  return routeur;
}
