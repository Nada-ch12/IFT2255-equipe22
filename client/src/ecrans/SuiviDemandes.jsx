import { ETATS, TYPES, formaterDate } from './plan.js';

/** Demandes du plan, avec les actions permises à chaque état. */
export default function SuiviDemandes({ demandes }) {
  const { plan, agir, occupe } = demandes;
  if (!plan) return null;
  return (
    <div className="resultat">
      <h3>Mes demandes : {plan.creditsConfirmes} crédits confirmés, {plan.creditsEnDemande} en demande</h3>
      {plan.demandes.length === 0 ? <p>Aucune demande pour cette session.</p> : (
        <table>
          <thead><tr><th>Activité</th><th>Crédits</th><th>État</th><th>Interlocuteur</th><th>Actions</th></tr></thead>
          <tbody>
            {plan.demandes.map((d) => (
              <tr key={d.id}>
                <td>{d.activite.type === 'COURS' ? `${d.activite.id} — ` : `${TYPES[d.activite.type] ?? d.activite.type} — `}{d.activite.titre}</td>
                <td>{d.activite.credits}</td>
                <td>{ETATS[d.etat] ?? d.etat}{dernierChangement(d)}</td>
                <td>{d.interlocuteur ?? '—'}</td>
                <td><Actions demande={d} agir={agir} occupe={occupe} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="note">« Simuler » remplace la réponse que l'interlocuteur donnerait. Une demande confirmée ici n'est pas une inscription officielle.</p>
    </div>
  );
}

function dernierChangement(demande) {
  const dernier = demande.historique.at(-1);
  const echeance = ['EN_ATTENTE', 'OFFRE_RECUE'].includes(demande.etat) && demande.echeanceReponse;
  return (
    <small>
      {dernier && <> depuis le {formaterDate(dernier.le)}</>}
      {echeance && <>, réponse avant le {formaterDate(echeance)}</>}
    </small>
  );
}

function Actions({ demande, agir, occupe }) {
  const bouton = (texte, action, corps, secondaire = false) => (
    <button type="button" className={secondaire ? 'secondaire' : ''} disabled={occupe}
      aria-label={`${texte} (${demande.activite.titre})`} onClick={() => agir(demande, action, corps)}>{texte}</button>
  );
  const auteur = demande.interlocuteur;
  if (demande.etat === 'EN_ATTENTE') {
    return (
      <div className="actions">
        {bouton('Simuler : accepter', 'reponse', { accepte: true, auteur }, true)}
        {bouton('Simuler : refuser', 'reponse', { accepte: false, auteur }, true)}
        {bouton('Annuler ma demande', 'annulation', {}, true)}
      </div>
    );
  }
  if (demande.etat === 'OFFRE_RECUE') {
    return <div className="actions">{bouton("Accepter l'offre", 'acceptation')}{bouton('Décliner', 'declin', {}, true)}</div>;
  }
  return null;
}
