import { useState } from 'react';
import { appelerApi } from '../api.js';
import './ChercherCours.css';

const sessions = { autumn: 'Automne', winter: 'Hiver', summer: 'Été' };

function FicheCours({ resultat }) {
  const cours = resultat.donnees;
  const termes = Object.entries(sessions)
    .filter(([cle]) => cours.available_terms?.[cle] === true)
    .map(([, label]) => label);
  const horaires = cours.schedules;
  const prealables = cours.requirement_text?.trim() ||
    (cours.prerequisite_courses?.length ? 'Sigles associés : ' + cours.prerequisite_courses.join(', ') + ' (voir les exigences officielles pour leur combinaison)' : null);
  return (
    <section className="fiche-cours" aria-label="Détail du cours">
      <h3>{resultat.sigle} — {cours.name ?? 'Titre inconnu'}</h3>
      {resultat.aVerifier && <p className="cours-avertissement" role="status">
        À vérifier{resultat.source === 'copie-locale' ? ' : Planifium est indisponible, dernière copie conservée.' : ' : exigences à interpréter.'}
      </p>}
      <dl>
        <dt>Type</dt><dd>Cours</dd>
        <dt>Crédits</dt><dd>{cours.credits ?? 'Inconnus'}</dd>
        <dt>Charge hebdomadaire</dt><dd>Inconnue (non fournie)</dd>
        <dt>Préalables et exigences</dt><dd>{prealables ?? (cours.requirements?.status === 'none' ? 'Aucune exigence' : 'Inconnus')}</dd>
        <dt>Sessions offertes</dt><dd>{termes.length ? termes.join(', ') : 'Non renseignées'}</dd>
        <dt>Horaires et places</dt><dd>
          {Array.isArray(horaires) && horaires.length === 0 ? 'Non chargés par cette application' :
            Array.isArray(horaires) ? <ul>{horaires.map((h, i) =>
              <li key={i}>Section {h.section ?? h.id ?? i + 1} — {Number.isFinite(h.capacity) && Number.isFinite(h.enrolled) ? Math.max(0, h.capacity - h.enrolled) + ' place(s) selon les données disponibles' : 'Places inconnues'}</li>
            )}</ul> : 'Inconnus'}
        </dd>
        <dt>Statut d'analyse</dt><dd>{({ EXACT: 'Exact', MANUEL: 'Manuel', NON_INTERPRETE: 'Non interprété' })[resultat.statutAnalyse] ?? 'Inconnu'}</dd>
        <dt>Provenance</dt><dd>{resultat.source === 'copie-locale' ? 'Planifium — copie locale' : 'Planifium'}</dd>
        <dt>Copie importée le</dt><dd>{resultat.importeLe.slice(0, 10)}</dd>
        <dt>Dernière mise à jour de la source</dt><dd>{resultat.updatedAt?.slice(0, 10) ?? 'Inconnue'}</dd>
      </dl>
      {cours.description && <><h4>Description</h4><p>{cours.description}</p></>}
    </section>
  );
}

export default function ChercherCours() {
  const [sigle, setSigle] = useState('');
  const [resultat, setResultat] = useState(null);
  const [detail, setDetail] = useState(false);
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(false);

  async function rechercher(event) {
    event.preventDefault();
    setResultat(null);
    setDetail(false);
    setErreur('');
    const saisie = sigle.trim();
    if (!saisie) {
      setErreur('Veuillez saisir un sigle de cours.');
      return;
    }
    setChargement(true);
    try {
      setResultat(await appelerApi('/cours/' + encodeURIComponent(saisie)));
    } catch (e) {
      setErreur(e.statut === 400 ? (typeof e.corps?.details === 'string' ? e.corps.details : 'Sigle invalide. Exemple : IFT2255.') :
        e.message || 'La recherche a échoué.');
    } finally {
      setChargement(false);
    }
  }

  return (
    <div className="chercher-cours">
      <form onSubmit={rechercher}>
        <label htmlFor="sigle-cours">Sigle du cours</label>
        <div className="cours-recherche">
          <input id="sigle-cours" placeholder="Ex. IFT2255" value={sigle}
            onChange={e => setSigle(e.target.value)} disabled={chargement} />
          <button type="submit" disabled={chargement}>{chargement ? 'Recherche…' : 'Rechercher'}</button>
        </div>
      </form>
      {chargement && <p role="status">Consultation de Planifium en cours…</p>}
      {erreur && <p role="alert" className="cours-erreur">{erreur}</p>}
      {resultat && (
        <div className="cours-resultat">
          <h3>Résultat de la recherche</h3>
          <p><strong>{resultat.sigle}</strong> — {resultat.donnees.name ?? 'Titre inconnu'}</p>
          <p>{resultat.donnees.credits ?? 'Crédits inconnus'}{resultat.donnees.credits != null ? ' crédit(s)' : ''} · {resultat.source === 'copie-locale' ? 'Copie locale, à vérifier' : 'Planifium'}</p>
          <p>Copie importée le {resultat.importeLe.slice(0, 10)}</p>
          <button type="button" aria-expanded={detail} onClick={() => setDetail(!detail)}>
            {detail ? 'Masquer le détail' : 'Voir le détail'}
          </button>
          {detail && <FicheCours resultat={resultat} />}
        </div>
      )}
    </div>
  );
}
