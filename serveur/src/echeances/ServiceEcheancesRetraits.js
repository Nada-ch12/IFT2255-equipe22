// ServiceEcheancesRetraits (B2) : cas d'utilisation « Retirer un cours d'une session ».
//
// 1. apercuRetrait() calcule les conséquences SANS rien modifier (E8) :
//    crédits après le retrait, frais, temps plein, démarches.
// 2. retirer() n'agit qu'avec une confirmation explicite, et revérifie tout
//    au moment de la confirmation (la date limite a pu passer entre-temps).
//
// Après la date limite, le retrait est refusé et la personne est orientée vers le
// Registrariat (T14, cas B). Si la date n'est pas publiée, on le dit : on n'invente rien.
// Ce service n'appelle pas Planifium : il fonctionne même quand Planifium est en panne.

import { RegleTempsPlein } from '../regles/RegleTempsPlein.js';
import { StatutVerification } from '../regles/ResultatRegle.js';
import { ConfirmationRequise, DemandeIntrouvable, RetraitRefuse } from './erreurs.js';

const DEMARCHE_OFFICIELLE = 'Faites aussi la démarche officielle auprès du Registrariat : cette plateforme ne modifie pas votre inscription.';
const DEMARCHE_REFUS = 'Contactez le Registrariat pour connaître les options possibles après la date limite.';
const DEMARCHE_DATE = 'Vérifiez la date limite et les frais auprès du Registrariat.';
const DEMARCHE_TEMPS_PLEIN = 'Parlez-en à la personne responsable de la gestion de votre dossier (TGDE) avant de confirmer.';

export class ServiceEcheancesRetraits {
  #depotPlans;
  #calendrier;
  #horloge;
  #regleTempsPlein;

  constructor({ depotPlans, calendrier, horloge, regleTempsPlein = new RegleTempsPlein() }) {
    this.#depotPlans = depotPlans;
    this.#calendrier = calendrier;
    this.#horloge = horloge;
    this.#regleTempsPlein = regleTempsPlein;
  }

  /** Conséquences du retrait, sans aucune modification du plan. */
  async apercuRetrait(etudiantId, session, demandeId) {
    const { plan, demande } = await this.#charger(etudiantId, session, demandeId);
    return this.consequencesRetrait(plan, demande, this.#horloge.maintenant());
  }

  /** Retire l'activité et renvoie le plan à jour. */
  async retirer(etudiantId, session, demandeId, { confirme = false } = {}) {
    if (confirme !== true) throw new ConfirmationRequise();
    const { plan, demande } = await this.#charger(etudiantId, session, demandeId);
    const maintenant = this.#horloge.maintenant();

    const apercu = this.consequencesRetrait(plan, demande, maintenant);
    if (!apercu.autorise) throw new RetraitRefuse(apercu.motifRefus, apercu.demarches);

    plan.retirer(demande, etudiantId, maintenant);
    await this.#depotPlans.enregistrer(plan);
    return plan;
  }

  /** Calcul pur (B2) : même plan, même demande, même instant -> même résultat. */
  consequencesRetrait(plan, demande, le) {
    const { abandonSansFrais, abandonAvecFrais } = this.#calendrier.pour(plan.session);
    const creditsAvant = plan.creditsTotaux(false);
    const base = { demandeId: demande.id, activite: demande.activite, creditsAvant, dateLimite: abandonAvecFrais.versJSON() };

    if (!demande.estComptee()) {
      return refus(base, `Seule une activité confirmée peut être retirée (état actuel : ${demande.etat}).`, []);
    }
    if (abandonAvecFrais.estPassee(le)) {
      return refus(base, `La date limite d'abandon est passée (${abandonAvecFrais.date}, source : ${abandonAvecFrais.source}).`, [DEMARCHE_REFUS]);
    }

    const tempsPlein = this.#regleTempsPlein.evaluerRetrait(plan, demande);
    const sousSeuilTempsPlein = tempsPlein.statut === StatutVerification.NON_SATISFAIT;
    const datesConnues = abandonSansFrais.estConnue() && abandonAvecFrais.estConnue();
    return {
      ...base,
      autorise: true,
      motifRefus: null,
      creditsApres: creditsAvant - demande.activite.credits,
      frais: calculerFrais(abandonSansFrais, le),
      sousSeuilTempsPlein,
      avertissements: [
        ...(sousSeuilTempsPlein ? [tempsPlein.message] : []),
        ...(abandonAvecFrais.estConnue() ? [] : ["Date limite d'abandon : date non publiée pour cette session."]),
      ],
      demarches: [
        DEMARCHE_OFFICIELLE,
        ...(datesConnues ? [] : [DEMARCHE_DATE]),
        ...(sousSeuilTempsPlein ? [DEMARCHE_TEMPS_PLEIN] : []),
      ],
    };
  }

  async #charger(etudiantId, session, demandeId) {
    const plan = await this.#depotPlans.obtenir(etudiantId, session);
    const demande = plan.trouver(demandeId);
    if (!demande) throw new DemandeIntrouvable(demandeId);
    return { plan, demande };
  }
}

function refus(base, motifRefus, demarches) {
  return { ...base, autorise: false, motifRefus, creditsApres: base.creditsAvant, frais: null, sousSeuilTempsPlein: false, avertissements: [], demarches };
}

/** avecFrais : true, false, ou null quand la date n'est pas publiée. */
function calculerFrais(abandonSansFrais, le) {
  if (!abandonSansFrais.estConnue()) return { avecFrais: null, message: 'Frais inconnus : date non publiée.' };
  return abandonSansFrais.estPassee(le)
    ? { avecFrais: true, message: `Abandon avec frais (source : ${abandonSansFrais.source}).` }
    : { avecFrais: false, message: `Retrait sans frais jusqu'au ${abandonSansFrais.date} (source : ${abandonSansFrais.source}).` };
}
