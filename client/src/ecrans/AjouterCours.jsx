import { useState } from 'react';
import ChoixSession from './ChoixSession.jsx';
import SuiviDemandes from './SuiviDemandes.jsx';
import VerificationAjout from './VerificationAjout.jsx';
import { useDemandes } from './useDemandes.js';
import './ReleveSuggestions.css';
import './RetirerCours.css';
import './Demandes.css';

// Cas « Ajouter un cours à une session » : les règles sont vérifiées et montrées AVANT l'envoi.
export default function AjouterCours() {
  const demandes = useDemandes();
  const [sigle, setSigle] = useState('');
  const { verifier, message, occupe, idValide } = demandes;

  function soumettre(evenement) {
    evenement.preventDefault();
    const s = sigle.trim();
    verifier(`/cours/${encodeURIComponent(s)}/verification`, '/cours', { sigle: s });
  }

  return (
    <section className="ecran-releve ecran-retrait ecran-demandes">
      <form onSubmit={soumettre}>
        <ChoixSession demandes={demandes} />
        <label>Sigle du cours
          <input value={sigle} disabled={occupe} placeholder="ex. IFT1025" onChange={(e) => { setSigle(e.target.value); demandes.fermerVerification(); }} />
        </label>
        <button type="submit" disabled={occupe || !idValide || !sigle.trim()}>{occupe ? 'Un instant…' : 'Vérifier ce cours'}</button>
      </form>

      {message && <div className={`message message-${message.type}`} role={message.type === 'erreur' ? 'alert' : 'status'}><p>{message.texte}</p></div>}
      <VerificationAjout demandes={demandes} />
      <SuiviDemandes demandes={demandes} />
    </section>
  );
}
