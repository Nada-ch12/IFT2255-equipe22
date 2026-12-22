import { useCallback, useEffect, useState } from 'react';
import { appelerApi } from '../api.js';
import { SESSIONS } from './plan.js';
import { useEtudiantId } from './useEtudiantId.js';

/**
 * État commun à « Ajouter un cours » et « Postuler à une offre » :
 * personne, session, plan, vérification en cours et message.
 */
export function useDemandes() {
  const [etudiantId, setEtudiantId] = useEtudiantId();
  const [session, setSession] = useState(SESSIONS[0].valeur);
  const [plan, setPlan] = useState(null);
  const [verification, setVerification] = useState(null); // { ...résultat, envoyer }
  const [message, setMessage] = useState(null);
  const [occupe, setOccupe] = useState(false);

  const idValide = etudiantId.trim() !== '';
  const base = `/demandes/${encodeURIComponent(etudiantId)}/${session}`;
  const cheminPlan = `/plans/${encodeURIComponent(etudiantId)}/${session}`;

  const chargerPlan = useCallback(() => appelerApi(cheminPlan).then(setPlan), [cheminPlan]);

  useEffect(() => {
    let annule = false;
    setPlan(null);
    setVerification(null);
    setMessage(null);
    if (!idValide) return undefined;
    appelerApi(cheminPlan)
      .then((p) => !annule && setPlan(p))
      .catch((e) => !annule && setMessage({ type: 'erreur', texte: e.message }));
    return () => { annule = true; };
  }, [cheminPlan, idValide]);

  async function executer(action) {
    setOccupe(true);
    setMessage(null);
    try {
      await action();
    } catch (e) {
      setMessage({ type: 'erreur', texte: e.message });
      // Les règles ont pu changer depuis la vérification : on montre le nouveau résultat.
      setVerification((v) => (e.corps?.verification && v ? { ...v, ...e.corps.verification } : null));
      await chargerPlan().catch(() => {}); // ex. demande devenue « expirée »
    } finally {
      setOccupe(false);
    }
  }

  /** Montre le résultat des règles. L'envoi se fera avec `chemin` et `corps`. */
  const verifier = (cheminVerification, chemin, corps) => executer(async () => {
    setVerification(null);
    const resultat = await appelerApi(`${base}${cheminVerification}`);
    setVerification({ ...resultat, chemin, corps });
  });

  const envoyer = () => executer(async () => {
    const { demande, plan: aJour } = await appelerApi(`${base}${verification.chemin}`, {
      method: 'POST', body: { ...verification.corps, avertissementsLus: true },
    });
    setPlan(aJour);
    setVerification(null);
    setMessage({ type: 'info', texte: `Demande envoyée pour « ${demande.activite.titre} ». Elle est en attente de réponse (${demande.interlocuteur}).` });
  });

  const agir = (demande, action, corps = {}) => executer(async () => {
    setVerification(null);
    const { plan: aJour } = await appelerApi(`${base}/${encodeURIComponent(demande.id)}/${action}`, { method: 'POST', body: corps });
    setPlan(aJour);
  });

  return {
    etudiantId, setEtudiantId, session, setSession, idValide, base, plan, message, occupe,
    verification, fermerVerification: () => setVerification(null), verifier, envoyer, agir,
  };
}
