// Petit client pour l'API du serveur. Chaque écran l'utilise au lieu d'appeler fetch directement.

export async function appelerApi(chemin, options = {}) {
  const reponse = await fetch(`/api${chemin}`, {
    headers: { 'content-type': 'application/json' },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const corps = await reponse.json().catch(() => null);
  if (!reponse.ok) {
    const erreur = new Error(corps?.erreur ?? `Erreur ${reponse.status}`);
    erreur.statut = reponse.status;
    erreur.corps = corps;
    throw erreur;
  }
  return corps;
}
