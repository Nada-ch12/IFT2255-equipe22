# D5 — Écarts : « Importer un relevé de notes » et « Suggérer des cours selon le profil »

Périmètre : cas au choix n° 3 et n° 6. À intégrer au tableau collectif.

| Conception prévue (phase 2) | Implémentation réelle | Raison | Correction / suivi |
|---|---|---|---|
| B4 : le relevé est un « fichier importé » conservé avec son fichier d'origine. Le format n'est pas précisé. | CSV `sigle,note,session` (ex. `IFT1015,A,A25`), analysé par `AnalyseurReleve`. Seules les données analysées sont gardées (tables `releve` et `releve_cours`) ; le fichier d'origine n'est pas conservé. | Un format simple et testable ; l'analyse d'un relevé PDF aurait coûté trop cher pour l'échéance. | **Conception corrigée :** B4 mis à jour (format CSV, pas de fichier d'origine conservé). |
| B2 : la classe `Etudiant` porte le profil, la disponibilité et le relevé connu ; B3 T05 utilise `Etudiant.estReleveComplet()`. | Deux classes : `Profil` (intérêts, disponibilité, programme, moyenne) et `Releve` (cours importés, avertissements). « Pas de relevé » = `ServiceReleves.obtenir()` renvoie `null`. | Le relevé est remplacé en entier à chaque import, le profil se modifie à part. Un `null` distingue « jamais importé » de « relevé vide ». | **Conception corrigée :** B2 mis à jour (`Etudiant` scindée en `Profil` et `Releve`) ; T05 réécrit avec `obtenir() == null`. |
| B2 : `ReglePrealables` (moteur de règles) évalue les préalables à partir des exigences copiées. | `ServiceSuggestions` envoie les cours réussis à `POST /courses/{id}/eligibility` de Planifium et reprend son résultat à trois valeurs (satisfait / non satisfait / inconnu). | L'API évalue déjà les arbres `all` / `any` / crédits / `manual` ; les réécrire dupliquerait la logique et risquerait des erreurs. | **Code gardé, conception corrigée :** B2 mis à jour pour ce cas (aucun `ReglePrealables`) ; à coordonner avec le cas « Ajouter un cours » si le moteur de règles y est implémenté. |
| B2 : `ClientPlanifium` expose `lireCours()`. | `ServiceSuggestions` utilise la méthode générale `appeler()` pour `GET /courses` (recherche) et `POST /courses/{id}/eligibility`. | Ces deux routes n'étaient pas enveloppées par le squelette. | **Conception corrigée :** ajouter `chercherCours()` et `evaluerEligibilite()` à `ClientPlanifium` dans B2. |
| B3 T03 : les suggestions suivent des « intérêts » choisis dans une liste (ex. « données », « robotique »). | Les intérêts sont des mots-clés libres (1 à 3), cherchés dans le titre et la description des cours (`GET /courses`, sans accent ni majuscule). | Planifium n'a pas de champ « intérêt ». | **Test corrigé :** T03 réécrit avec des mots-clés ; test unitaire de l'ordre selon l'intérêt principal. |
| B3 T22 (curseurs de préférence) et T23 (appréciations) ; E12. | Non implémentés. Le score utilise : intérêt, session offerte, disponibilité. | Hors de la portée du cas dans le temps disponible. | **Conception inchangée, écart assumé :** T22, T23 et E12 restent à couvrir ; indiqués dans les limites. |
| B3 T02 : en panne, Planifium cède la place à la dernière copie enregistrée. | Consulter un cours le fait (cas de Nada). Pour les suggestions, la **recherche** n'a pas de copie : réponse 503 avec un message. Seule l'éligibilité d'un cours est dégradée en « inconnu ». | Le dépôt ne garde que les cours déjà consultés, pas le catalogue complet. | **Limite connue :** voir ci-dessous. Piste : construire la liste à partir des copies. |
| Règle de charge : le prototype de la phase 1 utilisait des heures par activité. | Charge estimée à 3 h par semaine par crédit, comparée à la disponibilité. | Planifium ne publie aucune charge. | **Règle de démonstration**, à valider. |
| B4 : jeton d'identité (OpenID Connect), droits par rôle ; B3 T21 et T24. | L'identifiant de la personne (`etudiantId`) est envoyé par le client, sans authentification. | Hors portée de ces deux cas. | **Écart assumé :** T21 et T24 non couverts par ces cas ; à traiter collectivement ou à déclarer comme limite. |

## Raffinements à intégrer dans la conception
- B2 : remplacer `Etudiant` par `Profil` et `Releve` ; ajouter `AnalyseurReleve`, `ServiceReleves` et `ServiceSuggestions`.
- B2 : `ClientPlanifium` + `chercherCours()` et `evaluerEligibilite()`.
- B4 : tables `profil`, `releve`, `releve_cours` ; relevé CSV ; pas de fichier d'origine.

## Limites connues
- Sans Planifium, aucune suggestion (la recherche exige l'API).
- Mots-clés cherchés dans le titre et la description seulement ; pas de synonymes.
- Les 15 meilleurs cours seulement voient leurs préalables vérifiés.
- Pas d'authentification ; pas de curseurs ni d'appréciations.
- Relevé : un fichier CSV seulement ; une note inconnue ou une session mal écrite fait ignorer la ligne.
- La base PostgreSQL et Docker n'ont pas été testés par cette contribution : seuls les tests Vitest et un essai de bout en bout avec un faux Planifium l'ont été.

## Déclaration d'assistance
[À relire et ajuster par Hamza avant la remise : ne garder que ce qui est vrai.]
J'ai utilisé Claude (Anthropic) pour écrire le code des deux cas, leurs tests et ce document, à partir de la conception de la phase 2 et du guide de l'API Planifium. J'ai fourni l'énoncé, le dépôt et le guide, j'ai choisi les cas et validé les choix de conception. J'ai relu le code et j'en explique une partie dans la vidéo.
