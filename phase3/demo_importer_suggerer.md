# Démonstration et explication — « Importer un relevé » et « Suggérer des cours »

## Pas à pas pour la vidéo
1. Ouvrir l'onglet « Importer un relevé de notes ». Coller :
   `sigle,note,session` puis `IFT1015,A,A25`, `ZZZ9999,A,A25`, `MAT1978,B+,H26x`. Cliquer « Importer le relevé ».
2. Montrer : IFT1015 est réussi ; deux avertissements (sigle inconnu de Planifium, session invalide).
3. Ouvrir « Suggérer des cours ». Entrer les intérêts `logiciel` et `données`, une disponibilité, « Enregistrer le profil », puis « Suggérer des cours ».
4. Montrer les badges (préalables satisfaits, à vérifier, manquant) et les raisons de chaque suggestion.
5. Montrer le chemin d'échec : une autre personne (identifiant `E8`) sans relevé : « préalables impossibles à vérifier ».
6. Lancer les tests avec la commande du README.

## Explication orale proposée (environ 90 secondes)
Mes deux cas sont l'import d'un relevé et la suggestion de cours.
Pour l'import, la route `POST /api/releves` appelle `ServiceReleves.importer`. L'analyseur `AnalyseurReleve` lit le CSV ligne par ligne et garde les lignes valides. Pour chaque sigle, le service demande à `ClientPlanifium.lireCours` s'il existe : un sigle inconnu est ignoré avec un avertissement, et si Planifium ne répond pas, la ligne est gardée et marquée « à vérifier ». Le relevé est ensuite enregistré dans le dépôt, qui remplace l'ancien.
Pour les suggestions, la route `GET /api/suggestions` appelle `ServiceSuggestions.suggerer`. Le service cherche dans Planifium les cours qui correspondent aux intérêts du profil, retire les cours déjà réussis, puis calcule un score avec des raisons : intérêt, session offerte, disponibilité. Pour les meilleurs cours, il demande à Planifium si les préalables sont satisfaits, à partir du relevé. Sans relevé, le résultat est « inconnu », jamais « satisfait ».
Les tests suivent Arrange, Act, Assert, avec un faux Planifium, des dépôts en mémoire et une horloge fixe : aucun ne dépend du réseau ni de l'heure réelle.

## Trame du diagramme de séquence « Suggérer des cours » (si attribué)
À dessiner avec Visual Paradigm, StarUML ou Draw.io, **après** avoir relu le code. Lignes de vie : Navigateur (acteur), `ServiceSuggestions`, `DepotProfils`, `ServiceReleves`, `ClientPlanifium`. La route `GET /api/suggestions` est une annotation sur la première flèche (pas de classe contrôleur).
- Navigateur → ServiceSuggestions : `suggerer(etudiantId, {session, limite})`.
- ServiceSuggestions → DepotProfils : `obtenir(etudiantId)`. **alt** [aucun profil] : retourne `null` (HTTP 404).
- ServiceSuggestions → ServiceReleves : `obtenir(etudiantId)` ; retourne le `Releve` ou `null`.
- **loop** [pour chaque intérêt] ServiceSuggestions → ClientPlanifium : `appeler('/courses', params)`. **alt** [Planifium indisponible] : `PlanifiumIndisponible` (HTTP 503).
- ServiceSuggestions : calcule le score et retire les cours réussis (message à soi-même).
- **loop** [pour chacun des 15 meilleurs cours] : **alt** [aucun relevé] : statut « inconnu » ; **else** ServiceSuggestions → ClientPlanifium : `appeler('/courses/{id}/eligibility', POST)` ; **alt** [réponse yes / no / unknown] ; **alt** [Planifium indisponible] : statut « inconnu ».
- ServiceSuggestions → Navigateur : suggestions triées, avec leurs raisons (HTTP 200).

Cette trame n'est pas un diagramme remis ; la répartition de D3 reste à confirmer.
