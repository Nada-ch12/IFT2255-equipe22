# Démonstration

**Vidéo (7 min) :** https://youtu.be/E_FzmjejvFE

**Dépôt :** https://github.com/Nada-ch12/IFT2255-equipe22 (release `phase-3`)

L'application aide une personne étudiante à planifier ses sessions. Elle interroge réellement l'API Planifium. Elle est formée d'une interface React, d'un serveur Node.js (Express) et d'une base PostgreSQL. Deux commandes suffisent, avec Docker seulement :

```
docker compose up --build                              (puis http://localhost:3000)
docker compose run --rm --no-deps app npm test
```

| Cas d'utilisation | Exemple de chemin d'échec |
|---|---|
| Chercher un cours et voir son détail (imposé) | Cours inconnu ; Planifium en panne : dernière copie datée, ou message |
| Ajouter un cours à une session, avec validation (imposé) | Préalable manquant, plus de 18 crédits, doublon |
| Importer un relevé de notes | Fichier vide, ligne invalide, sigle inconnu |
| Retirer un cours d'une session | Date limite d'abandon passée |
| Postuler à une offre | Offre fermée ou complète, échéance passée |
| Suggérer des cours selon le profil | Profil absent, Planifium en panne |

# Conception raffinée

Les artefacts complets et à jour sont dans le dossier `phase2/` du dépôt. Cette section présente ce que l'implémentation a changé.

## B1 — Composants

Le planificateur est la correction principale. La phase 2 le faisait passer par le routeur et le contrôle d'accès, sans préciser son identité. Il est maintenant une minuterie interne du serveur :

- il agit sous l'identité `SYSTEME`, inscrite dans l'historique de chaque demande ;
- son seul droit est de faire expirer les demandes dont l'échéance est passée ;
- aucune route HTTP ne permet de le déclencher.

Les connecteurs d'import sont aussi dans le même conteneur que l'API.

## B2 — Classes

Trois changements viennent directement du code :

- **Vérifier, puis agir.** Ajouter, postuler et retirer se font en deux étapes : une vérification qui ne modifie rien, puis l'action, qui revérifie tout. Une date limite peut passer entre les deux.
- **Un relevé absent n'est pas un relevé vide.** `Etudiant` a été séparé en `Profil` et `Releve`. Sans relevé, un préalable est « à vérifier », jamais « manquant ».
- **Des règles indépendantes.** Chaque règle est une sous-classe de `RegleProgramme`. Ajouter `RegleDoublon` et `RegleSessionOfferte` n'a pas demandé de modifier `ServiceDemandes`.

<!-- FIGURE phase2/diagrammes/B1-C4-Niveau3_Phase3.png | B1 révisé : composants réellement implémentés -->
<!-- FIGURE phase2/diagrammes/B2-Classes_Phase3.png | B2 révisé : classes réellement implémentées (en vert, les classes ajoutées) -->

## B3 — Tests

Les tests unitaires suivent le format Arrange, Act, Assert. Ils n'utilisent ni réseau, ni base de données, ni heure réelle : Planifium, les dépôts et l'horloge sont remplacés par des doublures. Il y a NB_TESTS tests, lancés par une seule commande.

Les scénarios T01, T10, T21 et T24, jugés trop larges en phase 2, visent maintenant une méthode précise. Par exemple, T10 vérifie `ServiceDemandes.repondre()`, puis `accepterOffre()`.

| État | Cas de B3 |
|---|---|
| Automatisés | T01 à T07, T10, T12, T14, T15 |
| Automatisés en partie | T08 (sans brouillon), T11 (sans notification), T13 (sans rappels), T21 (réponse d'un autre encadrant) |
| Non couverts, car non implémentés | T09, T16 à T20, T22 à T24 |

Le 21 décembre, nous avons aussi comparé `ReglePrealables` à la réponse de Planifium pour 100 cours, avec des relevés tirés au hasard. 92 résultats sont identiques ; pour les 8 autres, notre règle répond « à vérifier ». Une première comparaison avait révélé une erreur : un cours concomitant absent bloquait l'ajout. Elle a été corrigée et un test a été ajouté.

Le 22 décembre, Planifium a cessé de fournir ses préalables structurés : un préalable manquant ne bloquait plus l'ajout. `AnalyseurExigences` lit maintenant le texte officiel dans ce cas. Sur 1386 cours, il en interprète 262 avec exactement les mêmes sigles que Planifium ; 142 textes ambigus ou en mots restent « à vérifier », et les autres cours n'ont pas de préalable. Les 17 tests ajoutés expliquent l'écart avec la vidéo, tournée avant, qui en montre 159.

## B4 — Données

La phase 2 ne disait pas comment récupérer les données en cas de perte. La stratégie est maintenant la suivante :

- **sauvegarde quotidienne** de la base avec `pg_dump`, gardée 30 jours sur une autre machine : au plus 24 heures de données perdues ;
- **restauration** dans une base neuve avec `psql`, par les commandes données dans B4 ;
- les copies de Planifium peuvent aussi être recréées en consultant les cours ; les échéances et les offres sont des fichiers versionnés dans Git.

La sauvegarde et la restauration sont vérifiées sur GitHub Actions à chaque envoi de code : la base est effacée, restaurée, puis relue. La planification quotidienne reste à mettre en place.

# Tableau des écarts (D5)

<!-- INCLURE_D5 -->

# Diagrammes de séquence (D3)

Les diagrammes ont été dessinés après le code, avec Draw.io. Les sources sont dans `diagrammes/sequence/`. Les chemins d'échec sont en rouge.

<!-- FIGURE diagrammes/sequence/D3-1_Chercher_un_cours.png | Chercher un cours et voir son détail -->
<!-- FIGURE diagrammes/sequence/D3-2_Ajouter_un_cours.png | Ajouter un cours à une session (avec validation) -->
<!-- FIGURE diagrammes/sequence/D3-3_Retirer_un_cours.png | Retirer un cours d'une session -->

# Limites connues

| Limite | Ce que nous ferions ensuite |
|---|---|
| Aucune authentification : l'identifiant est saisi à l'écran. | Implémenter `ControleAcces` (jeton et droits par rôle), avec T21 et T24. C'est la priorité. |
| Les offres et les réponses des organisations sont simulées. | Un écran pour les organisations, avec leur propre compte. |
| Les conflits d'horaire ne sont pas vérifiés et les horaires ne sont pas affichés. | Demander les horaires à Planifium (`include_schedule`) et ajouter une `RegleHoraire`. |
| Un cours équivalent à un préalable n'est pas reconnu. | Lire les équivalences de Planifium dans `ReglePrealables`. |
| Les préalables exprimés en crédits (ex. 30 crédits IFT) sont toujours « à vérifier ». | Garder les crédits de chaque cours dans le relevé. |
| Sans Planifium, aucune suggestion n'est possible. | Garder une copie du catalogue. |
| Les dates d'abandon de l'hiver 2027 ne sont pas dans l'application : elle affiche « date non publiée ». | Importer le calendrier officiel. |
| Ni notifications, ni rappels, ni intentions, ni bilan. | Les ajouter dans cet ordre. |

# Outils d'assistance

L'énoncé recommande l'usage d'un assistant de code à cette phase. Voici l'usage qui en a été fait.

| Outil | Usage |
|---|---|
| Claude (Anthropic) | Base du projet, code, tests et écrans des cas Ajouter, Postuler, Retirer, Importer et Suggérer ; fusion des branches ; diagrammes ; premières versions de ce rapport, du tableau D5 et des révisions de B1 à B4 ; textes de départ, images et montage de la vidéo (les voix sont celles des membres). |
| ChatGPT (OpenAI) | Analyse de la conception et proposition de code, de tests et de documentation pour le cas « Chercher un cours ». |

Le système généré a été contrôlé par les tests automatisés, par des essais dans le navigateur avec le vrai Planifium, par la comparaison des préalables sur 100 cours et par l'exécution des commandes Docker sur une machine neuve.
