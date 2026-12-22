import { SESSIONS } from './plan.js';

/** Champs « personne étudiante » et « session », communs aux deux écrans de demandes. */
export default function ChoixSession({ demandes }) {
  const { etudiantId, setEtudiantId, session, setSession, occupe } = demandes;
  return (
    <>
      <label>Identifiant de la personne étudiante
        <input value={etudiantId} disabled={occupe} onChange={(e) => setEtudiantId(e.target.value)} />
      </label>
      <label>Session
        <select value={session} disabled={occupe} onChange={(e) => setSession(e.target.value)}>
          {SESSIONS.map((s) => <option key={s.valeur} value={s.valeur}>{s.texte}</option>)}
        </select>
      </label>
    </>
  );
}
