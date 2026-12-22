// Analyse du texte d'un relevé CSV : sigle,note,session
//   IFT1015,A,A25
// Ne fait aucun appel externe : il produit des lignes valides et des erreurs de ligne.
// Session : A = automne, H = hiver, E = été, suivi de l'année sur 2 chiffres (A25 = automne 2025).

export const NOTES_VALIDES = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'E', 'F'];
const NOTES_ECHEC = ['E', 'F'];
const EN_TETE = ['sigle', 'note', 'session'];

export function normaliserSigle(sigle) {
  return String(sigle ?? '').replace(/\s+/g, '').toUpperCase();
}

export function estReussie(note) {
  return !NOTES_ECHEC.includes(note);
}

/**
 * @param {string} texte contenu du fichier
 * @returns {{ lignes: {sigle:string, note:string, session:string, reussi:boolean}[], erreurs: {ligne:number, motif:string}[] }}
 */
export function analyserReleve(texte) {
  const lignes = [];
  const erreurs = [];
  const brut = String(texte ?? '').replace(/^\uFEFF/, '');
  const morceaux = brut.split(/\r?\n/);

  let enTeteVu = false;
  morceaux.forEach((contenu, index) => {
    const numero = index + 1;
    if (contenu.trim() === '') return;
    const colonnes = contenu.split(/[,;]/).map((c) => c.trim());

    if (!enTeteVu) {
      enTeteVu = true;
      if (colonnes.map((c) => c.toLowerCase()).join(',') === EN_TETE.join(',')) return;
      erreurs.push({ ligne: numero, motif: 'En-tête attendu : sigle,note,session' });
      return;
    }

    if (colonnes.length !== 3) {
      erreurs.push({ ligne: numero, motif: 'Il faut exactement 3 colonnes : sigle,note,session' });
      return;
    }
    const sigle = normaliserSigle(colonnes[0]);
    const note = colonnes[1].toUpperCase();
    const session = colonnes[2].toUpperCase();

    if (!/^[A-Z]{3}\d{4}[A-Z]?$/.test(sigle)) {
      erreurs.push({ ligne: numero, motif: `Sigle invalide : « ${colonnes[0]} »` });
    } else if (!NOTES_VALIDES.includes(note)) {
      erreurs.push({ ligne: numero, motif: `Note inconnue : « ${colonnes[1]} »` });
    } else if (!/^[AHE]\d{2}$/.test(session)) {
      erreurs.push({ ligne: numero, motif: `Session invalide : « ${colonnes[2]} » (exemple : A25)` });
    } else {
      lignes.push({ sigle, note, session, reussi: estReussie(note) });
    }
  });

  return { lignes, erreurs };
}
