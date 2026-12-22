// ServiceDemandes (B2) : cas « Ajouter un cours à une session » et « Postuler à une offre ».
//
// 1. verifierCours() / verifierOffre() montrent le résultat des règles SANS rien créer.
// 2. demanderCours() / postuler() revérifient tout, puis créent une demande EN_ATTENTE :
//    - règle bloquante           -> AjoutRefuse, rien n'est enregistré ;
//    - avertissement non accepté -> AvertissementsNonLus, rien n'est enregistré.
// 3. repondre() (le tiers), puis accepterOffre() ou declinerOffre() (la personne étudiante).
//    Les crédits ne sont « confirmés » qu'à l'étape accepterOffre() (E6, T10).
// 4. expirerEchues() est appelée régulièrement par le serveur (T11).

import { Cours } from '../catalogue/Cours.js';
import { DemandeIntrouvable } from '../echeances/erreurs.js';
import { Etudiant } from '../profils/Etudiant.js';
import { MoteurRegles } from '../regles/MoteurRegles.js';
import { StatutVerification } from '../regles/ResultatRegle.js';
import { Demande, EtatDemande } from './Demande.js';
import { AjoutRefuse, AvertissementsNonLus, DemandeExpiree, InterlocuteurNonAutorise, OffreFermee, OffreIntrouvable } from './erreurs.js';

export const DELAI_REPONSE_JOURS = 10; // hypothèse de l'équipe : aucune source officielle
export const AUTEUR_SYSTEME = 'SYSTEME';
const INTERLOCUTEUR_COURS = 'Registrariat';
const MS_PAR_JOUR = 24 * 60 * 60 * 1000;
const DEMARCHE_CONSEIL = 'Contactez la personne responsable de la gestion de votre dossier (TGDE) pour connaître vos options.';

export class ServiceDemandes {
  #clientPlanifium;
  #catalogueOffres;
  #depotPlans;
  #depotProfils;
  #serviceReleves;
  #moteurRegles;
  #horloge;

  constructor({ clientPlanifium, catalogueOffres, depotPlans, depotProfils, serviceReleves, horloge, moteurRegles = new MoteurRegles() }) {
    this.#clientPlanifium = clientPlanifium;
    this.#catalogueOffres = catalogueOffres;
    this.#depotPlans = depotPlans;
    this.#depotProfils = depotProfils;
    this.#serviceReleves = serviceReleves;
    this.#horloge = horloge;
    this.#moteurRegles = moteurRegles;
  }

  // --- Ajouter un cours -----------------------------------------------------

  async verifierCours(etudiantId, session, sigle) {
    const copie = await this.#clientPlanifium.lireCours(sigle);
    const { verification } = await this.#evaluer(etudiantId, session, Cours.depuisCopie(copie));
    return { ...verification, donnees: { source: copie.source, importeLe: copie.importeLe.toISOString() } };
  }

  async demanderCours(etudiantId, session, sigle, options) {
    const copie = await this.#clientPlanifium.lireCours(sigle);
    return this.soumettre(etudiantId, session, Cours.depuisCopie(copie), { ...options, interlocuteur: INTERLOCUTEUR_COURS });
  }

  // --- Postuler à une offre -------------------------------------------------

  /** Offres avec, pour chacune, la raison éventuelle de sa fermeture. */
  listerOffres(session) {
    const maintenant = this.#horloge.maintenant();
    return this.#catalogueOffres.lister().map((o) => ({ ...o.versJSON(), motifFermeture: o.motifFermeture(session, maintenant) }));
  }

  async verifierOffre(etudiantId, session, offreId) {
    const { verification } = await this.#evaluer(etudiantId, session, this.#offreOuverte(session, offreId));
    return verification;
  }

  async postuler(etudiantId, session, offreId, options) {
    const offre = this.#offreOuverte(session, offreId);
    return this.soumettre(etudiantId, session, offre, { ...options, interlocuteur: offre.interlocuteur, delaiJours: DELAI_REPONSE_JOURS });
  }

  // --- Cycle de vie commun --------------------------------------------------

  /** Vérifie les règles, puis ajoute au plan une demande EN_ATTENTE. */
  async soumettre(etudiantId, session, activite, { avertissementsLus = false, interlocuteur = null, delaiJours = null } = {}) {
    const { plan, verification } = await this.#evaluer(etudiantId, session, activite);
    if (!verification.autorise) throw new AjoutRefuse(verification);
    if (verification.avertissements.length > 0 && avertissementsLus !== true) throw new AvertissementsNonLus(verification);

    const maintenant = this.#horloge.maintenant();
    const demande = new Demande({
      id: identifiantLibre(plan, activite.id),
      activite: activite.versResume(),
      creeLe: maintenant,
      echeanceReponse: delaiJours === null ? null : ajouterJours(maintenant, delaiJours),
      interlocuteur,
      historique: [{ de: null, vers: EtatDemande.EN_ATTENTE, le: maintenant, auteur: etudiantId }],
    });
    plan.ajouter(demande);
    await this.#depotPlans.enregistrer(plan);
    return { demande, plan };
  }

  /** Réponse du tiers : une acceptation devient une offre, que la personne doit encore accepter. */
  async repondre(etudiantId, session, demandeId, accepte, auteur) {
    return this.#changer(etudiantId, session, demandeId, (demande, maintenant) => {
      if (auteur !== demande.interlocuteur) throw new InterlocuteurNonAutorise();
      demande.transitionner(accepte ? EtatDemande.OFFRE_RECUE : EtatDemande.REFUSEE, auteur, maintenant);
      // L'offre reçue ouvre un nouveau délai, cette fois pour la personne étudiante.
      if (accepte && demande.echeanceReponse) demande.echeanceReponse = ajouterJours(maintenant, DELAI_REPONSE_JOURS);
    });
  }

  async accepterOffre(etudiantId, session, demandeId) {
    return this.#changer(etudiantId, session, demandeId, (d, le) => d.transitionner(EtatDemande.CONFIRMEE, etudiantId, le));
  }

  async declinerOffre(etudiantId, session, demandeId) {
    return this.#changer(etudiantId, session, demandeId, (d, le) => d.transitionner(EtatDemande.DECLINEE, etudiantId, le));
  }

  async annuler(etudiantId, session, demandeId) {
    return this.#changer(etudiantId, session, demandeId, (d, le) => d.transitionner(EtatDemande.ANNULEE, etudiantId, le));
  }

  /** Fait expirer les demandes échues. Relancer ne change rien de plus (T11). @returns {Promise<number>} */
  async expirerEchues(maintenant = this.#horloge.maintenant()) {
    let total = 0;
    for (const plan of await this.#depotPlans.plansAvecEcheancePassee(maintenant)) {
      const echues = plan.demandes.filter((d) => d.estEchue(maintenant));
      if (echues.length === 0) continue;
      echues.forEach((d) => d.transitionner(EtatDemande.EXPIREE, AUTEUR_SYSTEME, maintenant));
      await this.#depotPlans.enregistrer(plan);
      total += echues.length;
    }
    return total;
  }

  // --- Interne --------------------------------------------------------------

  #offreOuverte(session, offreId) {
    const offre = this.#catalogueOffres.obtenir(offreId);
    if (!offre) throw new OffreIntrouvable();
    const motif = offre.motifFermeture(session, this.#horloge.maintenant());
    if (motif) throw new OffreFermee(motif);
    return offre;
  }

  async #evaluer(etudiantId, session, activite) {
    const [plan, releve, profil] = await Promise.all([
      this.#depotPlans.obtenir(etudiantId, session),
      this.#serviceReleves.obtenir(etudiantId),
      this.#depotProfils.obtenir(etudiantId),
    ]);
    const etudiant = new Etudiant({ matricule: etudiantId, releve, profil });
    const resultats = this.#moteurRegles.evaluerAjout(etudiant, plan, activite);
    const autorise = !this.#moteurRegles.estBloquant(resultats);
    return {
      plan,
      verification: {
        activite: activite.versResume(),
        autorise,
        resultats,
        avertissements: resultats.filter((r) => !r.bloquant && r.statut !== StatutVerification.SATISFAIT).map((r) => r.message),
        demarches: autorise ? [] : [DEMARCHE_CONSEIL],
      },
    };
  }

  /** Charge la demande, vérifie son échéance, applique `action`, puis enregistre. */
  async #changer(etudiantId, session, demandeId, action) {
    const plan = await this.#depotPlans.obtenir(etudiantId, session);
    const demande = plan.trouver(demandeId);
    if (!demande) throw new DemandeIntrouvable(demandeId);
    const maintenant = this.#horloge.maintenant();
    if (demande.estEchue(maintenant)) {
      demande.transitionner(EtatDemande.EXPIREE, AUTEUR_SYSTEME, maintenant);
      await this.#depotPlans.enregistrer(plan);
      throw new DemandeExpiree();
    }
    action(demande, maintenant);
    await this.#depotPlans.enregistrer(plan);
    return { demande, plan };
  }
}

/** « IFT2255-1 », puis « IFT2255-2 » si le cours est redemandé après un retrait. */
function identifiantLibre(plan, activiteId) {
  let n = 1;
  while (plan.trouver(`${activiteId}-${n}`)) n += 1;
  return `${activiteId}-${n}`;
}

function ajouterJours(date, jours) {
  return new Date(date.getTime() + jours * MS_PAR_JOUR);
}
