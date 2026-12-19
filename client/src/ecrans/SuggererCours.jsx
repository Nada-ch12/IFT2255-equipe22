import { useEffect, useState } from 'react';
import { appelerApi } from '../api.js';
import { useEtudiantId } from './useEtudiantId.js';
import './ReleveSuggestions.css';

const SESSIONS = [
  { valeur: '', texte: 'Toutes les sessions' },
  { valeur: 'autumn', texte: 'Automne' },
  { valeur: 'winter', texte: 'Hiver' },
  { valeur: 'summer', texte: 'Été' },
];

const LIBELLES = { satisfait: 'Préalables satisfaits', 'non satisfait': 'Préalable manquant', inconnu: 'Préalables à vérifier' };

// Cas « Suggérer des cours selon le profil » : profil (PUT/GET /api/etudiants/:id/profil)
// puis suggestions (GET /api/suggestions).
export default function SuggererCours() {
  const [etudiantId, setEtudiantId] = useEtudiantId();
  const [interets, setInterets] = useState(['', '', '']);
  const [disponibilite, setDisponibilite] = useState('30');
  const [programId, setProgramId] = useState('');
  const [gpa, setGpa] = useState('');
  const [session, setSession] = useState('');
  const [message, setMessage] = useState(null);
  const [resultat, setResultat] = useState(null);

  useEffect(() => {
    let annule = false;
    setResultat(null);
    appelerApi(`/etudiants/${encodeURIComponent(etudiantId)}/profil`)
      .then((p) => {
        if (annule) return;
        setInterets([...p.interets, '', '', ''].slice(0, 3));
        setDisponibilite(String(p.disponibilite));
        setProgramId(p.programId ?? '');
        setGpa(p.gpa ?? '');
        setMessage(null);
      })
      .catch((e) => !annule && setMessage({ type: e.statut === 404 ? 'info' : 'erreur', texte: e.message }));
    return () => { annule = true; };
  }, [etudiantId]);

  async function enregistrerProfil(evenement) {
    evenement.preventDefault();
    setMessage(null);
    try {
      await appelerApi(`/etudiants/${encodeURIComponent(etudiantId)}/profil`, {
        method: 'PUT',
        body: {
          interets: interets.filter((i) => i.trim() !== ''),
          disponibilite: Number(disponibilite),
          programId: programId || undefined,
          gpa: gpa === '' ? undefined : Number(gpa),
        },
      });
      setMessage({ type: 'info', texte: 'Profil enregistré.' });
    } catch (e) {
      setMessage({ type: 'erreur', texte: e.message, details: e.corps?.details });
    }
  }

  async function suggerer() {
    setMessage(null);
    setResultat(null);
    try {
      const params = new URLSearchParams({ etudiantId });
      if (session) params.set('session', session);
      setResultat(await appelerApi(`/suggestions?${params}`));
    } catch (e) {
      setMessage({ type: 'erreur', texte: e.message });
    }
  }

  return (
    <section className="ecran-releve">
      <form onSubmit={enregistrerProfil}>
        <label>Identifiant de la personne étudiante
          <input value={etudiantId} onChange={(e) => setEtudiantId(e.target.value)} />
        </label>
        <fieldset>
          <legend>Intérêts (1 à 3, le premier est le principal)</legend>
          {interets.map((valeur, i) => (
            <input key={i} value={valeur} placeholder={i === 0 ? 'ex. logiciel' : 'facultatif'} aria-label={`Intérêt ${i + 1}`}
              onChange={(e) => setInterets(interets.map((x, j) => (j === i ? e.target.value : x)))} />
          ))}
        </fieldset>
        <label>Disponibilité (heures par semaine)
          <input type="number" min="1" max="60" value={disponibilite} onChange={(e) => setDisponibilite(e.target.value)} />
        </label>
        <label>Programme (facultatif)
          <input value={programId} onChange={(e) => setProgramId(e.target.value)} placeholder="ex. 117510" />
        </label>
        <label>Moyenne cumulative (facultatif, 0 à 4,3)
          <input type="number" step="0.1" min="0" max="4.3" value={gpa} onChange={(e) => setGpa(e.target.value)} />
        </label>
        <button type="submit">Enregistrer le profil</button>
      </form>

      <div className="barre">
        <label>Session
          <select value={session} onChange={(e) => setSession(e.target.value)}>
            {SESSIONS.map((s) => <option key={s.valeur} value={s.valeur}>{s.texte}</option>)}
          </select>
        </label>
        <button type="button" onClick={suggerer}>Suggérer des cours</button>
      </div>

      {message && (
        <div className={`message message-${message.type}`} role={message.type === 'erreur' ? 'alert' : 'status'}>
          <p>{message.texte}</p>
          {message.details?.length > 0 && <ul>{message.details.map((d, i) => <li key={i}>{d}</li>)}</ul>}
        </div>
      )}

      {resultat && (
        <div className="resultat">
          {!resultat.releveImporte && (
            <div className="message message-info">Aucun relevé importé : les préalables sont impossibles à vérifier. Importez un relevé pour les vérifier.</div>
          )}
          {resultat.suggestions.length === 0 && <p>Aucun cours trouvé pour ces intérêts.</p>}
          <ul className="suggestions">
            {resultat.suggestions.map((s) => (
              <li key={s.sigle}>
                <h3>{s.sigle} — {s.titre} <small>({s.credits} cr.)</small></h3>
                <span className={`badge badge-${s.eligibilite.statut.replace(' ', '-')}`}>{LIBELLES[s.eligibilite.statut]}</span>
                <ul>{s.raisons.map((r, i) => <li key={i}>{r}</li>)}</ul>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
