# D5 — Écarts : « Ajouter un cours à une session » et « Postuler à une offre »

À intégrer au tableau collectif.

| Conception prévue (phase 2) | Implémentation réelle | Raison | Correction / suivi |
|---|---|---|---|
| B2 : `ServiceDemandes.soumettre(e, a)` renvoie une `Demande`. | `soumettre(etudiantId, session, activite, options)` renvoie `{ demande, plan }`. Points d'entrée : `demanderCours()` et `postuler()`. | Il faut la session visée, et l'écran affiche le plan à jour. | **Conception corrigée :** signature de B2. |
| B2 : rien ne montre le résultat des règles avant l'envoi. | `verifierCours()` et `verifierOffre()` (lecture seule). Les règles sont revérifiées à l'envoi. | E4 : afficher les contraintes **avant** la modification. | **Conception corrigée :** deux méthodes ajoutées. |
| B2 : l'étudiant annule ou décline (modèle d'états), sans méthode correspondante. | `annuler()` et `declinerOffre()`. | Le modèle d'états les prévoit. | **Conception corrigée.** |
| B2 : deux règles bloquantes, plus la charge et le temps plein. | `RegleDoublon` et `RegleSessionOfferte` ajoutées à `MoteurRegles`. | Un cours pouvait être demandé deux fois ; la session habituelle n'était pas vérifiée. | **Conception corrigée :** deux sous-classes de `RegleProgramme`. |
| B2 : `RegleBloc` et `Programme`. | Non implémentées ; le plafond (18) est un paramètre de `ReglePlafondCredits`. | Le relevé ne contient pas les crédits par bloc. | **Limite connue.** T09 n'est pas couvert. |
| B2 : `MoteurRegles.evaluerRetrait()`. | Le retrait appelle directement `RegleTempsPlein`. | Une seule règle s'applique. | **Écart assumé.** |
| B3 T05 : au moins une alternative est proposée. | Le message nomme les cours manquants et une personne à contacter (TGDE). | E13 accepte « une alternative **ou** un interlocuteur ». | **Test corrigé.** |
| B3 T06 : la demande peut être envoyée avec un avertissement. | L'accord est obligatoire (`avertissementsLus`), sinon 409. | Garantir que l'avertissement a été vu. | **Test précisé.** |
| B3 T08 : « garder en brouillon ». | Non implémenté : la demande est refusée et rien n'est enregistré. | Priorité au refus expliqué. | **Test réduit** à l'étape 1. |
| B3 T11 : une seule notification « demande expirée ». | `expirerEchues()` change l'état une seule fois (auteur `SYSTEME`), sans notification. | `ServiceNotifications` n'est pas implémenté. | **Limite connue.** Le test vérifie un seul changement d'état. |
| B1 : le planificateur passe par le routeur et le contrôle d'accès. | Minuterie d'une heure dans le serveur. Aucune route ne la déclenche. | Répond au retour sur l'identité du planificateur : personne ne peut l'appeler de l'extérieur. | **Conception corrigée :** B1 à mettre à jour. |
| B2 : `OffreActivite` saisie par une organisation. | Offres simulées dans `serveur/donnees/offres.json`, lues par `CatalogueOffres`. | Aucune API ne publie ces offres. | **Écart assumé** (provenance `SIMULATION`). |
| B4/R5 : le tiers répond avec son propre compte. | Boutons « Simuler » dans l'écran. Le serveur vérifie seulement que l'auteur est l'interlocuteur (403 sinon), sans authentification. | Même choix que les autres cas. | **Limite collective.** |

## Règles et résultats

| Règle | Bloque | Avertit |
|---|---|---|
| `RegleDoublon` | activité déjà active dans le plan | cours déjà réussi |
| `ReglePrealables` | préalable manquant | relevé absent, condition manuelle, crédits exigés, cours concomitant à suivre en même temps |
| `ReglePlafondCredits` | plus de 18 crédits, demandes en attente comprises | crédits inconnus |
| `RegleChargeHebdo` | — | charge au-dessus de la disponibilité, ou profil absent |
| `RegleSessionOfferte` | — | session non habituelle selon Planifium |

`ReglePrealables` a été comparée au point d'accès `eligibility` de Planifium sur 100 cours
(21 décembre 2026, relevés tirés au hasard) : 92 résultats identiques. Dans les 8 autres, notre règle
répond « à vérifier » : crédits exigés (5) et cours concomitants (3).

## Limites connues
- Un cours **équivalent** à un préalable n'est pas reconnu : le préalable est alors déclaré manquant.
- Les **conflits d'horaire** ne sont pas vérifiés.
- Les places d'une offre ne diminuent pas quand une candidature est confirmée.
- Le délai de réponse de 10 jours est une hypothèse de l'équipe.
- Le serveur ne vérifie pas la date limite d'inscription à une session : aucune source ne la fournit à l'application.

## Démonstration
1. « Importer un relevé de notes » : `sigle,note,session` puis `IFT1015,A,A25`.
2. « Ajouter un cours », Hiver 2027 : `IFT2015` est **bloqué** (préalables manquants) ; `IFT1025` est permis. Envoyer.
3. « Simuler : accepter », puis « Accepter l'offre » : les crédits passent de « en demande » à « confirmés ».
4. « Postuler à une offre » : Coopérative Volta est **fermée** (date limite passée) ; postuler à Fondation Arpent.

## Déclaration d'assistance
Claude (Anthropic) a écrit le code de ces deux cas, leurs tests, les écrans React et une première version de ce document. L'équipe doit relire, comprendre et valider le tout avant la remise.
