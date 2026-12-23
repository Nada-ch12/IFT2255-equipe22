// AnalyseurExigences : préalables d'un cours, lus dans la réponse de Planifium.
//
// Planifium fournit normalement un arbre déjà interprété (`requirements`). Depuis le 22 décembre
// 2026, ce champ est vide pour tous les cours consultés : il ne reste que le texte officiel, ex.
// « prerequisite_courses : IFT1025 et (MAT1978 ou STT1700) ». On lit alors ce texte, et on produit
// un arbre de la même forme.
//
// Règle de prudence : ce qui n'est pas une combinaison claire de sigles n'est jamais deviné.
// Cela devient un nœud « manual », que ReglePrealables traite comme INCONNU (à vérifier).

const SECTIONS = { prerequisite_courses: 'prerequisites', concomitant_courses: 'concomitants', equivalent_courses: null };
const SIGLE = /^[A-Z]{3} ?\d{4}[A-Z]?$/;
const CONTIENT_SIGLE = /[A-Z]{3} ?\d{4}/;

/** Exigences d'un cours : l'arbre de Planifium s'il existe, sinon le texte interprété, sinon null. */
export function exigencesDuCours(json) {
  return json?.requirements ?? exigencesDepuisTexte(json?.requirement_text, json?.prerequisite_courses);
}

export function exigencesDepuisTexte(texte, sigles = []) {
  if (typeof texte !== 'string') return null;
  // Des sigles sont associés au cours, mais aucun texte ne dit comment les combiner.
  if (texte.trim() === '') return sigles?.length ? null : { status: 'none', prerequisites: null, concomitants: null, unparsed: [] };

  const morceaux = texte.split(/(prerequisite_courses|concomitant_courses|equivalent_courses)\s*:/);
  if (morceaux[0].trim() !== '') return null; // format inconnu
  const exigences = { status: 'none', prerequisites: null, concomitants: null, unparsed: [] };
  for (let i = 1; i < morceaux.length; i += 2) {
    const champ = SECTIONS[morceaux[i]];
    const contenu = morceaux[i + 1].replace(/\s+/g, ' ').trim().replace(/\.$/, '');
    if (champ && contenu) exigences[champ] = analyser(contenu);
  }
  const arbres = [exigences.prerequisites, exigences.concomitants].filter(Boolean);
  if (arbres.length) exigences.status = arbres.some(contientManuel) ? 'manual' : 'exact';
  return exigences;
}

function analyser(contenu) {
  return analyserGroupe(contenu) ?? { type: 'manual', text: contenu };
}

/** Renvoie l'arbre, ou null si le texte est ambigu (parenthèses, « et » et « ou » mélangés, prose). */
function analyserGroupe(contenu) {
  const parties = decouper(contenu);
  if (!parties) return null;
  const { membres, liens } = parties;
  if (membres.some((m) => m === '') || new Set(liens).size > 1) return null;
  if (membres.length > 1) {
    const items = membres.map(analyserGroupe);
    return items.includes(null) ? null : { type: liens[0] === 'et' ? 'all' : 'any', items };
  }
  if (/^\(.*\)$/.test(contenu)) return analyserGroupe(contenu.slice(1, -1).trim());
  if (SIGLE.test(contenu)) return { type: 'course', id: contenu.replace(' ', '') };
  // Une condition en mots (« 12 crédits ») est gardée à part. Si elle contient un sigle ou une
  // parenthèse, son sens dépend de la phrase entière : on n'interprète rien.
  return CONTIENT_SIGLE.test(contenu) || /[():]/.test(contenu) ? null : { type: 'manual', text: contenu };
}

/** Coupe aux « et » / « ou » qui sont hors des parenthèses. Null si les parenthèses sont mal fermées. */
function decouper(contenu) {
  const membres = [];
  const liens = [];
  let profondeur = 0;
  let courant = '';
  for (const jeton of contenu.split(/([()]|(?<=[\s)])(?:et|ou)(?=[\s(]))/i)) {
    if (jeton === '(') profondeur += 1;
    if (jeton === ')') profondeur -= 1;
    if (profondeur < 0) return null;
    if (profondeur === 0 && /^(et|ou)$/i.test(jeton)) {
      membres.push(courant.trim());
      liens.push(jeton.toLowerCase());
      courant = '';
    } else {
      courant += jeton;
    }
  }
  membres.push(courant.trim());
  return profondeur === 0 ? { membres, liens } : null;
}

function contientManuel(noeud) {
  return noeud.type === 'manual' || (noeud.items ?? []).some(contientManuel);
}
