# D5 — Tableau des écarts

Tableau collectif. Le détail par cas est dans `Nada_D5_recherche.md`, `D5_ajouter_postuler.md`, `D5_importer_suggerer.md` et `D5_retirer.md`.

| N° | Ce que la conception prévoyait | Ce que le code fait | Raison | Corrigé |
|---|---|---|---|---|
| 1 | B1 : le planificateur passe par le routeur et le contrôle d'accès, sans identité précisée. | Minuterie interne, auteur `SYSTEME`, aucune route. | Personne ne doit pouvoir déclencher les expirations de l'extérieur. | Conception (B1) |
| 2 | B1 : les connecteurs d'import sont un conteneur à part. | Ils sont dans l'API. | Un seul déploiement suffit à cette taille. | Conception (B1) |
| 3 | B2 : aucune classe n'orchestre la recherche d'un cours. | `ServiceCatalogue.chercherCours()`. | Méthode testable sans HTTP. | Conception (B2) |
| 4 | B2 : `Etudiant` porte le profil et le relevé. | `Profil` et `Releve` séparés, réunis dans `Etudiant` pour les règles. | Un relevé absent n'est pas un relevé vide. | Conception (B2) |
| 5 | B2 : `soumettre(e, a)`. | Vérification sans modification (`verifierCours`, `verifierOffre`), puis envoi (`demanderCours`, `postuler`). | Montrer les contraintes avant l'envoi (E4). | Conception (B2) |
| 6 | B2 : une seule méthode de conséquences pour le retrait. | `apercuRetrait()`, puis `retirer()` avec confirmation. | Rien ne change avant la confirmation (E8). | Conception (B2) |
| 7 | B2 : `transitionner(vers, auteur)`. | `transitionner(vers, auteur, le)`. | La date vient de l'horloge injectée : tests indépendants de l'heure. | Conception (B2) |
| 8 | B2 : préalables, plafond, blocs, charge, temps plein. | `RegleDoublon` et `RegleSessionOfferte` ajoutées ; `RegleBloc` absente. | Deux oublis trouvés en codant ; le relevé ne donne pas les crédits par bloc. | Conception (B2) ; blocs : limite |
| 9 | B2 : `ReglePrealables` partout. | Utilisée pour « Ajouter » ; « Suggérer » demande le résultat à Planifium, sauf si l'arbre des préalables manque (n° 22). | Les deux cas ont été écrits en parallèle. Résultats comparés sur 100 cours : aucun oui/non contradictoire. | Conception (B2) |
| 10 | Un cours concomitant absent : non précisé. | Avertissement, sans blocage. | Sinon, deux cours à suivre ensemble ne pourraient jamais être ajoutés. | Code, puis conception |
| 11 | Session habituelle d'un cours : non précisé. | Avertissement, sans refus. | Planifium indique IFT2255 « non offert l'hiver », mais publie un horaire pour l'hiver 2027. | Conception |
| 12 | B3 : `schedules` vide signifie « aucun horaire publié ». | L'écran dit que l'horaire n'est pas chargé. | Planifium n'envoie les horaires que sur demande (`include_schedule`). | Code (texte) et B3 ; horaires : limite |
| 13 | B3 : T01, T10, T21, T24 sont des parcours complets. | Tests unitaires qui visent une méthode, avec des doublures ; T24 non implémenté. | Retour de la phase 2. | Tests (B3) |
| 14 | B3 T08 : garder la demande en brouillon. | Refus expliqué, rien n'est enregistré. | Temps disponible. | Test réduit (B3) |
| 15 | B3 T11, T13 : notifications et rappels. | L'état change une seule fois ; aucune notification. | `ServiceNotifications` n'est pas implémenté. | Test réduit (B3) |
| 16 | B3 : aucune erreur de recherche décrite. | Réponses 400, 404 et 503, testées. | Rendre les échecs visibles. | Tests ajoutés (B3) |
| 17 | B4 : aucune stratégie de sauvegarde. | `pg_dump` et restauration, vérifiés sur GitHub Actions. | Retour de la phase 2. | Conception (B4) |
| 18 | B4 : relevé conservé avec son fichier d'origine. | CSV analysé ; fichier non conservé. | Format simple et testable. | Conception (B4) |
| 19 | B4 : échéances et offres en base. | Fichiers JSON versionnés ; offres simulées. | Aucune API ne les publie. | Conception (B4) |
| 20 | R5 : jetons et droits par rôle. | Identifiant envoyé par le navigateur, sans authentification. | Temps disponible. | Aucun : limite |
| 21 | E5, E10, E11, E12, E14 : catégories, intentions, appréciations, bilan. | Non implémentés. | Hors des six cas choisis. | Aucun : limite |
| 22 | B2 : les préalables viennent de l'arbre `requirements` de Planifium. | Si l'arbre manque, `AnalyseurExigences` interprète le texte officiel ; ce qui est ambigu reste « à vérifier ». | Le 22 décembre, Planifium renvoyait cet arbre vide pour les 1386 cours consultés : un préalable manquant ne bloquait plus l'ajout. | Code, puis conception (B2) et tests (B3) |

## Classes des diagrammes de séquence

Toutes les classes des trois diagrammes sont dans B2 révisé (`phase2/diagrammes/B2-Classes_Phase3.png`), sauf : `ChercherCours`, `AjouterCours` et `RetirerCours` (écrans React), `creerRoutesCours`, `creerRoutesDemandes` et `creerRoutesPlans` (fonctions de routage Express), et `DepotCopiesPg` (dépôt, même modèle que `DepotPlansPg`).
