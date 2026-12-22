import { useEffect, useState } from 'react';
import { appelerApi } from '../api.js';
import ChoixSession from './ChoixSession.jsx';
import SuiviDemandes from './SuiviDemandes.jsx';
import VerificationAjout from './VerificationAjout.jsx';
import { TYPES } from './plan.js';
import { useDemandes } from './useDemandes.js';
import './ReleveSuggestions.css';
import './RetirerCours.css';
import './Demandes.css';

// Cas « Postuler à une offre » : candidature, réponse du tiers, puis décision de la personne.
export default function PostulerOffre() {
  const demandes = useDemandes();
  const { base, verifier, message, occupe, idValide } = demandes;
  const [offres, setOffres] = useState([]);

  useEffect(() => {
    let annule = false;
    if (!idValide) return undefined;
    appelerApi(`${base}/offres`)
      .then((o) => !annule && setOffres(o))
      .catch(() => !annule && setOffres([]));
    return () => { annule = true; };
  }, [base, idValide]);

  const postuler = (o) => verifier(`/offres/${encodeURIComponent(o.id)}/verification`, '/offres', { offreId: o.id });

  return (
    <section className="ecran-releve ecran-retrait ecran-demandes">
      <form onSubmit={(e) => e.preventDefault()}><ChoixSession demandes={demandes} /></form>

      {message && <div className={`message message-${message.type}`} role={message.type === 'erreur' ? 'alert' : 'status'}><p>{message.texte}</p></div>}
      <VerificationAjout demandes={demandes} />
      <SuiviDemandes demandes={demandes} />

      <h3>Offres (données simulées)</h3>
      <ul className="suggestions">
        {offres.map((o) => (
          <li key={o.id}>
            <h3>{TYPES[o.type] ?? o.type} — {o.titre} <small>({o.credits} cr., {o.chargeHebdo} h par semaine)</small></h3>
            <p>{o.description}</p>
            <p>{o.organisation}. Places : {o.places}. Date limite : {o.dateLimiteCandidature ?? 'non publiée'}.</p>
            {o.motifFermeture && <p className="avertissement">Fermée : {o.motifFermeture}</p>}
            <button type="button" disabled={occupe || Boolean(o.motifFermeture)} aria-label={`Postuler : ${o.titre}`} onClick={() => postuler(o)}>Postuler</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
