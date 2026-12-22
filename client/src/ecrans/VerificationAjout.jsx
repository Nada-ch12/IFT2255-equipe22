import { formaterDate } from './plan.js';

const LIBELLES = { SATISFAIT: 'Respecté', NON_SATISFAIT: 'Attention', INCONNU: 'À vérifier' };
const BADGES = { SATISFAIT: 'badge-satisfait', NON_SATISFAIT: 'badge-inconnu', INCONNU: 'badge-inconnu' };

/** Résultat de chaque règle AVANT l'envoi. Une règle bloquante retire le bouton d'envoi. */
export default function VerificationAjout({ demandes }) {
  const { verification: v, envoyer, fermerVerification, occupe } = demandes;
  if (!v) return null;
  const avecAvertissements = v.avertissements.length > 0;
  return (
    <div className="apercu" role="region" aria-label="Vérification avant l'envoi">
      <h3>{v.autorise ? 'Avant de demander' : 'Demande impossible'} : {v.activite.titre} ({v.activite.credits} cr.)</h3>
      {v.donnees && (
        <p>{v.donnees.source === 'copie-locale'
          ? `⚠ Planifium ne répond pas : vérification faite avec la copie du ${formaterDate(v.donnees.importeLe)}.`
          : `Données de Planifium du ${formaterDate(v.donnees.importeLe)}.`}</p>
      )}
      <ul className="regles">
        {v.resultats.map((r) => (
          <li key={r.regle}>
            <span className={`badge ${r.bloquant ? 'badge-non-satisfait' : BADGES[r.statut]}`}>{r.bloquant ? 'Bloquant' : LIBELLES[r.statut]}</span>
            <span><strong>{r.regle}</strong> — {r.message}</span>
          </li>
        ))}
      </ul>
      {v.demarches.map((d) => <p key={d}>{d}</p>)}
      <div className="barre">
        {v.autorise && (
          <button type="button" disabled={occupe} onClick={envoyer}>
            {avecAvertissements ? "J'ai lu les avertissements : envoyer" : 'Envoyer la demande'}
          </button>
        )}
        <button type="button" className="secondaire" disabled={occupe} onClick={fermerVerification}>{v.autorise ? 'Annuler' : 'Fermer'}</button>
      </div>
    </div>
  );
}
