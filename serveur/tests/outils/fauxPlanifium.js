// Outils de test partagés : un faux `fetch` qui imite Planifium.
// Aucun test n'appelle le vrai Planifium (exigence D2).

/** Réponse HTTP minimale compatible avec ce qu'utilise ClientPlanifium. */
export function reponseJson(statut, corps) {
  return {
    status: statut,
    ok: statut >= 200 && statut < 300,
    json: async () => corps,
  };
}

/**
 * Faux fetch piloté par une table « chemin -> réponse ».
 * Chaque valeur peut être une réponse, une fonction (url) => réponse, ou 'panne' / 'lent'.
 * Les URL demandées sont gardées dans `fetch.appels`.
 */
export function fauxFetch(routes = {}) {
  const fetch = async (url, options = {}) => {
    const u = new URL(url);
    fetch.appels.push({ url: u, options });
    const regle = routes[u.pathname.replace(/^\/api\/v1/, '')];
    if (regle === undefined) return reponseJson(404, { detail: 'Not Found' });
    if (regle === 'panne') throw new TypeError('fetch failed');
    if (regle === 'lent') return attendreAnnulation(options.signal);
    return typeof regle === 'function' ? regle(u) : regle;
  };
  fetch.appels = [];
  return fetch;
}

/** Ne répond jamais ; rejette quand le ClientPlanifium annule l'appel (délai dépassé). */
function attendreAnnulation(signal) {
  return new Promise((_, rejeter) => {
    signal?.addEventListener('abort', () => rejeter(new DOMException('aborted', 'AbortError')));
  });
}

/** Cours IFT2255 tel que renvoyé par GET /courses/IFT2255?response_level=full. */
export function coursIFT2255(surcharges = {}) {
  return {
    id: 'IFT2255',
    name: 'Génie logiciel',
    credits: 3.0,
    available_terms: { autumn: true, winter: false, summer: true },
    schedules: [],
    prerequisite_courses: ['IFT1025'],
    requirements: { prerequisites: { type: 'course', id: 'IFT1025' }, status: 'exact', unparsed: [] },
    ...surcharges,
  };
}
