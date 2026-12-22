import { useEffect, useState } from 'react';
import { appelerApi } from '../api.js';
import { useEtudiantId } from './useEtudiantId.js';
import './ReleveSuggestions.css';
import './RetirerCours.css';

const SESSIONS = [
  { valeur: 'H27', texte: 'Hiver 2027' },
  { valeur: 'A26', texte: 'Automne 2026' },
];

const ETATS = {
  EN_ATTENTE: 'En attente', OFFRE_RECUE: 'Offre reçue', CONFIRMEE: 'Confirmée', REFUSEE: 'Refusée',
  EXPIREE: 'Expirée', DECLINEE: 'Déclinée', ANNULEE: 'Annulée', RETIREE: 'Retirée',
};

// Cas « Retirer un cours d'une session » : les conséquences sont montrées AVANT la
// confirmation ; « Annuler » ne modifie rien (E8).
export default function RetirerCours() {
  const [etudiantId, setEtudiantId] = useEtudiantId();
  const [session, setSession] = useState(SESSIONS[0].valeur);
  const [plan, setPlan] = useState(null);
  const [apercu, setApercu] = useState(null);
  const [message, setMessage] = useState(null); // { type, texte, demarches? }
  const [occupe, setOccupe] = useState(false);

  const base = `/plans/${encodeURIComponent(etudiantId)}/${session}`;
  const cheminRetrait = (id) => `${base}/demandes/${encodeURIComponent(id)}/retrait`;

  useEffect(() => {
    let annule = false;
    setPlan(null);
    setApercu(null);
    setMessage(null);
    if (!etudiantId.trim()) return undefined;
    appelerApi(base)
      .then((p) => !annule && setPlan(p))
      .catch((e) => !annule && setMessage({ type: 'erreur', texte: e.message }));
    return () => { annule = true; };
  }, [base, etudiantId]);

  async function executer(action) {
    setOccupe(true);
    setMessage(null);
    try {
      await action();
    } catch (e) {
      setApercu(null);
      setMessage({ type: 'erreur', texte: e.message, demarches: e.corps?.demarches });
    } finally {
      setOccupe(false);
    }
  }

  const chargerExemple = () => executer(async () => {
    setApercu(null);
    setPlan(await appelerApi(`${base}/demonstration`, { method: 'POST' }));
  });

  const demanderRetrait = (demande) => executer(async () => setApercu(await appelerApi(cheminRetrait(demande.id))));

  const confirmer = () => executer(async () => {
    const aJour = await appelerApi(cheminRetrait(apercu.demandeId), { method: 'POST', body: { confirme: true } });
    setPlan(aJour);
    setApercu(null);
    setMessage({ type: 'info', texte: `${apercu.activite.id} est retiré. Votre plan compte maintenant ${aJour.creditsConfirmes} crédits.` });
  });

  function annuler() {
    setApercu(null);
    setMessage({ type: 'info', texte: "Retrait annulé : votre plan n'a pas changé." });
  }

  return (
    <section className="ecran-releve ecran-retrait">
      <form onSubmit={(e) => e.preventDefault()}>
        <label>Identifiant de la personne étudiante
          <input value={etudiantId} disabled={occupe} onChange={(e) => setEtudiantId(e.target.value)} />
        </label>
        <label>Session
          <select value={session} disabled={occupe} onChange={(e) => setSession(e.target.value)}>
            {SESSIONS.map((s) => <option key={s.valeur} value={s.valeur}>{s.texte}</option>)}
          </select>
        </label>
      </form>

      {message && (
        <div className={`message message-${message.type}`} role={message.type === 'erreur' ? 'alert' : 'status'}>
          <p>{message.texte}</p>
          {message.demarches?.length > 0 && <ul>{message.demarches.map((d) => <li key={d}>{d}</li>)}</ul>}
        </div>
      )}

      {plan && (
        <div className="resultat">
          <h3>Plan de la session : {plan.creditsConfirmes} crédits confirmés</h3>
          {plan.demandes.length === 0 ? <p>Aucune activité dans ce plan.</p> : (
            <table>
              <thead><tr><th>Activité</th><th>Crédits</th><th>État</th><th>Action</th></tr></thead>
              <tbody>
                {plan.demandes.map((d) => (
                  <tr key={d.id} className={d.etat === 'RETIREE' ? 'ligne-retiree' : ''}>
                    <td>{d.activite.id} — {d.activite.titre}</td>
                    <td>{d.activite.credits}</td>
                    <td>{ETATS[d.etat] ?? d.etat}</td>
                    <td>{d.etat === 'CONFIRMEE' && (
                      <button type="button" disabled={occupe} aria-label={`Retirer ${d.activite.id}`} onClick={() => demanderRetrait(d)}>Retirer…</button>
                    )}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {apercu && (
        <div className="apercu" role="region" aria-label="Conséquences du retrait">
          <h3>{apercu.autorise ? `Avant de retirer ${apercu.activite.id}` : `Retrait de ${apercu.activite.id} refusé`}</h3>
          {apercu.autorise ? (
            <ul>
              <li><strong>{apercu.creditsApres} crédits après le retrait</strong> (au lieu de {apercu.creditsAvant})</li>
              <li>{apercu.frais.message}</li>
              {apercu.dateLimite.date && <li>Date limite d'abandon : {apercu.dateLimite.date}</li>}
            </ul>
          ) : <p>{apercu.motifRefus}</p>}
          {apercu.avertissements.map((a) => <p key={a} className="avertissement">⚠ {a}</p>)}
          {apercu.demarches.length > 0 && <><p><strong>Démarches</strong></p><ul>{apercu.demarches.map((d) => <li key={d}>{d}</li>)}</ul></>}
          <div className="barre">
            {apercu.autorise && <button type="button" disabled={occupe} onClick={confirmer}>Confirmer le retrait</button>}
            <button type="button" className="secondaire" disabled={occupe} onClick={apercu.autorise ? annuler : () => setApercu(null)}>
              {apercu.autorise ? 'Annuler' : 'Fermer'}
            </button>
          </div>
        </div>
      )}

      {plan && (
        <p><button type="button" className="secondaire" disabled={occupe} onClick={chargerExemple}>Charger un plan d'exemple (données simulées)</button></p>
      )}
    </section>
  );
}
