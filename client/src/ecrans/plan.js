// Libellés communs aux écrans du plan de session (Ajouter, Postuler, Retirer).

export const SESSIONS = [
  { valeur: 'H27', texte: 'Hiver 2027' },
  { valeur: 'E27', texte: 'Été 2027' },
];

export const ETATS = {
  EN_ATTENTE: 'En attente', OFFRE_RECUE: 'Offre reçue', CONFIRMEE: 'Confirmée', REFUSEE: 'Refusée',
  EXPIREE: 'Expirée', DECLINEE: 'Déclinée', ANNULEE: 'Annulée', RETIREE: 'Retirée',
};

export const TYPES = { COURS: 'Cours', PROJET: 'Projet', STAGE: 'Stage', POSTE_LABORATOIRE: 'Poste en laboratoire' };

export const formaterDate = (iso) => new Date(iso).toLocaleDateString('fr-CA');
