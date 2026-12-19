// Routes du plan de session et du cas « Retirer un cours d'une session ».
//   GET  /api/plans/:etudiantId/:session                              -> plan (vide s'il n'y a rien)
//   POST /api/plans/:etudiantId/:session/demonstration                -> plan d'exemple (simulation)
//   GET  /api/plans/:etudiantId/:session/demandes/:demandeId/retrait  -> conséquences, rien n'est modifié
//   POST /api/plans/:etudiantId/:session/demandes/:demandeId/retrait  { confirme: true } -> plan à jour

import { Router } from 'express';
import { TransitionInterdite } from '../demandes/Demande.js';
import { ConfirmationRequise, DemandeIntrouvable, RetraitRefuse } from '../echeances/erreurs.js';
import { creerPlanDemonstration, estPlanDemonstration } from '../plans/planDemonstration.js';

export function creerRoutesPlans({ depotPlans, serviceEcheancesRetraits, horloge }) {
  const routeur = Router();

  routeur.param('session', (req, res, next, session) => {
    if (!/^[AHE]\d{2}$/.test(session)) return res.status(400).json({ erreur: 'Session invalide (exemple : H27).' });
    next();
  });

  routeur.get('/:etudiantId/:session', async (req, res) => {
    const { etudiantId, session } = req.params;
    res.json((await depotPlans.obtenir(etudiantId, session)).versJSON());
  });

  routeur.post('/:etudiantId/:session/demonstration', async (req, res) => {
    const { etudiantId, session } = req.params;
    // Ne jamais mélanger les données simulées avec un vrai plan.
    if (!estPlanDemonstration(await depotPlans.obtenir(etudiantId, session))) {
      return res.status(409).json({ erreur: 'Un plan réel existe déjà pour cette session : il ne sera pas remplacé.' });
    }
    const plan = creerPlanDemonstration(etudiantId, session, horloge.maintenant());
    await depotPlans.enregistrer(plan);
    res.status(201).json(plan.versJSON());
  });

  routeur.get('/:etudiantId/:session/demandes/:demandeId/retrait', async (req, res) => {
    const { etudiantId, session, demandeId } = req.params;
    res.json(await serviceEcheancesRetraits.apercuRetrait(etudiantId, session, demandeId));
  });

  routeur.post('/:etudiantId/:session/demandes/:demandeId/retrait', async (req, res) => {
    const { etudiantId, session, demandeId } = req.params;
    const plan = await serviceEcheancesRetraits.retirer(etudiantId, session, demandeId, { confirme: req.body?.confirme });
    res.json(plan.versJSON());
  });

  routeur.use((erreur, req, res, next) => {
    if (erreur instanceof DemandeIntrouvable) return res.status(404).json({ erreur: erreur.message });
    if (erreur instanceof ConfirmationRequise) return res.status(400).json({ erreur: erreur.message });
    if (erreur instanceof RetraitRefuse) return res.status(409).json({ erreur: erreur.message, demarches: erreur.demarches });
    if (erreur instanceof TransitionInterdite) return res.status(409).json({ erreur: erreur.message });
    next(erreur);
  });

  return routeur;
}
