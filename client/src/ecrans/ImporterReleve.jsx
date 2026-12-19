import { useEffect, useState } from 'react';
import { appelerApi } from '../api.js';
import { useEtudiantId } from './useEtudiantId.js';
import './ReleveSuggestions.css';

const EXEMPLE = 'sigle,note,session\nIFT1015,A,A25\nMAT1978,B+,H26\n';

// Cas « Importer un relevé de notes » : POST /api/releves, GET /api/releves/:etudiantId.
export default function ImporterReleve() {
  const [etudiantId, setEtudiantId] = useEtudiantId();
  const [contenu, setContenu] = useState('');
  const [releve, setReleve] = useState(null);
  const [message, setMessage] = useState(null); // { type: 'erreur' | 'info', texte, details? }

  useEffect(() => {
    let annule = false;
    setMessage(null);
    appelerApi(`/releves/${encodeURIComponent(etudiantId)}`)
      .then((r) => !annule && setReleve(r))
      .catch((e) => {
        if (annule) return;
        setReleve(null);
        if (e.statut === 404) setMessage({ type: 'info', texte: e.message });
        else setMessage({ type: 'erreur', texte: e.message });
      });
    return () => { annule = true; };
  }, [etudiantId]);

  async function lireFichier(evenement) {
    const fichier = evenement.target.files?.[0];
    if (fichier) setContenu(await fichier.text());
  }

  async function importer(evenement) {
    evenement.preventDefault();
    setMessage(null);
    try {
      setReleve(await appelerApi('/releves', { method: 'POST', body: { etudiantId, contenu } }));
    } catch (e) {
      setMessage({ type: 'erreur', texte: e.message, details: e.corps?.details });
    }
  }

  return (
    <section className="ecran-releve">
      <p>Importez un fichier CSV avec les colonnes <code>sigle,note,session</code> (exemple : <code>IFT1015,A,A25</code>).
        Ce relevé sert à vérifier les préalables des cours suggérés.</p>

      <form onSubmit={importer}>
        <label>Identifiant de la personne étudiante
          <input value={etudiantId} onChange={(e) => setEtudiantId(e.target.value)} />
        </label>
        <label>Fichier CSV
          <input type="file" accept=".csv,text/csv,text/plain" onChange={lireFichier} />
        </label>
        <label>Ou collez le contenu
          <textarea rows={6} value={contenu} onChange={(e) => setContenu(e.target.value)} placeholder={EXEMPLE} />
        </label>
        <button type="submit">Importer le relevé</button>
      </form>

      {message && (
        <div className={`message message-${message.type}`} role={message.type === 'erreur' ? 'alert' : 'status'}>
          <p>{message.texte}</p>
          {message.details?.length > 0 && (
            <ul>{message.details.map((d, i) => <li key={i}>{d.ligne ? `Ligne ${d.ligne} : ` : d.sigle ? `${d.sigle} : ` : ''}{d.motif}</li>)}</ul>
          )}
        </div>
      )}

      {releve && (
        <div className="resultat">
          <h3>Relevé importé le {new Date(releve.importeLe).toLocaleString('fr-CA')}</h3>
          <table>
            <thead><tr><th>Sigle</th><th>Note</th><th>Session</th><th>Résultat</th></tr></thead>
            <tbody>
              {releve.cours.map((c) => (
                <tr key={c.sigle}>
                  <td>{c.sigle}</td><td>{c.note}</td><td>{c.session}</td>
                  <td>{c.reussi ? 'Réussi' : 'Échec'}{c.aVerifier ? ' (sigle à vérifier)' : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {releve.avertissements.length > 0 && (
            <div className="message message-info">
              <p>Avertissements :</p>
              <ul>{releve.avertissements.map((a, i) => <li key={i}>{a.ligne ? `Ligne ${a.ligne} : ` : a.sigle ? `${a.sigle} : ` : ''}{a.motif}</li>)}</ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
