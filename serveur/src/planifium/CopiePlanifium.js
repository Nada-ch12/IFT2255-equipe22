// CopiePlanifium (B2, annexe) : copie datée d'une réponse de Planifium.
// Le ClientPlanifium la produit et l'enregistre ; elle sert de secours
// quand Planifium ne répond pas (B4, « préservation »).

import { exigencesDuCours } from './AnalyseurExigences.js';

export const StatutAnalyse = Object.freeze({
  EXACT: 'EXACT',
  MANUEL: 'MANUEL',
  NON_INTERPRETE: 'NON_INTERPRETE',
});

export const Source = Object.freeze({
  PLANIFIUM: 'planifium',
  COPIE_LOCALE: 'copie-locale',
});

/**
 * Traduit `requirements.status` de Planifium en StatutAnalyse.
 * exact / none -> EXACT ; manual -> MANUEL ; partial ou absent -> NON_INTERPRETE.
 */
export function statutDepuisPlanifium(status) {
  switch (status) {
    case 'exact':
    case 'none':
      return StatutAnalyse.EXACT;
    case 'manual':
      return StatutAnalyse.MANUEL;
    default:
      return StatutAnalyse.NON_INTERPRETE;
  }
}

export class CopiePlanifium {
  constructor({
    sigle,
    jsonBrut,
    updatedAt = null,
    importeLe,
    statutAnalyse,
    aVerifier,
    source = Source.PLANIFIUM,
    motifCopieLocale = null,
  }) {
    this.sigle = sigle;
    this.jsonBrut = jsonBrut;
    this.updatedAt = updatedAt ? new Date(updatedAt) : null;
    this.importeLe = new Date(importeLe);
    this.statutAnalyse = statutAnalyse;
    this.aVerifier = aVerifier;
    this.source = source;
    this.motifCopieLocale = motifCopieLocale;
  }

  /** Construit une copie à partir d'une réponse de GET /courses/{id}. */
  static depuisReponse(json, importeLe) {
    const statutAnalyse = statutDepuisPlanifium(exigencesDuCours(json)?.status);
    return new CopiePlanifium({
      sigle: json.id,
      jsonBrut: json,
      updatedAt: json.updated_at ?? null,
      importeLe,
      statutAnalyse,
      aVerifier: statutAnalyse !== StatutAnalyse.EXACT,
    });
  }

  estCopieLocale() {
    return this.source === Source.COPIE_LOCALE;
  }

  /** Même copie, signalée comme lue dans la base parce que Planifium a fait défaut. */
  commeCopieLocale(motif) {
    return new CopiePlanifium({ ...this, source: Source.COPIE_LOCALE, motifCopieLocale: motif });
  }

  /** Forme envoyée au navigateur : la date des données est toujours visible. */
  versJSON() {
    return {
      sigle: this.sigle,
      donnees: this.jsonBrut,
      importeLe: this.importeLe.toISOString(),
      updatedAt: this.updatedAt ? this.updatedAt.toISOString() : null,
      statutAnalyse: this.statutAnalyse,
      aVerifier: this.aVerifier,
      source: this.source,
      motifCopieLocale: this.motifCopieLocale,
    };
  }
}
