# D5 — Écarts : « Retirer un cours d'une session » et base commune du plan

Périmètre : cas au choix n° 4 et classes partagées `Demande` et `PlanSession`. À intégrer au tableau collectif.

| Conception prévue (phase 2) | Implémentation réelle | Raison | Correction / suivi |
|---|---|---|---|
| B2 : `ServiceEcheancesRetraits.consequencesRetrait(p, d, le)` renvoie une `List<String>`. | La méthode renvoie un objet : `autorise`, `creditsAvant`, `creditsApres`, `frais`, `sousSeuilTempsPlein`, `avertissements`, `demarches`. | B4 décrit déjà un aperçu structuré ; l'écran doit distinguer un avertissement d'un refus. | **Conception corrigée :** type de retour de B2 aligné sur B4. |
| B2 : aucune méthode ne relie l'aperçu et le retrait. | `apercuRetrait()` (lecture seule) et `retirer()` (confirmation obligatoire, conditions revérifiées). | Garantir que rien n'est modifié avant la confirmation (E8), même si la date limite passe entre les deux. | **Conception corrigée :** deux méthodes ajoutées à B2. |
| B2 : `Demande.transitionner(vers, auteur)` et `PlanSession.retirer(d)`. | `transitionner(vers, auteur, le)` et `retirer(demande, auteur, le)`. | La date vient de l'horloge injectée (D2 : aucun test ne dépend de l'heure réelle). | **Conception corrigée :** paramètres ajoutés dans B2. |
| B2 : `MoteurRegles.evaluerRetrait()` applique les règles du programme. | `ServiceEcheancesRetraits` appelle directement `RegleTempsPlein.evaluerRetrait()`. | Une seule règle s'applique au retrait. | **Écart assumé.** `MoteurRegles` sert seulement aux ajouts. |
| B2 : `ChangementEtat` est une classe. | Simple objet `{ de, vers, le, auteur }` dans `Demande.historique`. | Aucun comportement propre. | **Code gardé.** |
| B2 : `Demande` vise une `Activite`, avec les sous-classes `Cours` et `OffreActivite`. | `Demande.activite` est une copie `{ id, titre, credits, type }`. | Le plan reste lisible sans Planifium ; `type` remplace les sous-classes. | **Écart limité :** `Cours` et `OffreActivite` existent dans `catalogue/` ; la demande garde une copie (`versResume()`). |
| B1/B4 : les échéances sont importées du calendrier et conservées en base. | Lues dans `serveur/donnees/echeances.json` par `CalendrierEcheances`. Une session absente donne « date non publiée ». | Aucune API ne publie ces dates ; un fichier versionné se relit et se corrige facilement. | **Écart assumé.** Seules les dates de l'automne 2026 y sont. |
| B3 T14 : parcours d'écran complet (demander, lire, annuler). | Tests unitaires de `apercuRetrait()` et `retirer()`, et tests de route. « Annuler » n'appelle pas le serveur : le test vérifie que l'aperçu ne modifie rien. | Viser une méthode précise (retour de la phase 2). | **Test corrigé.** Ajouts : jours limites exacts à l'heure de Montréal, double retrait, retrait sans confirmation. |
| B2 : `creerRappels()` et `ServiceNotifications` (T13). | Non implémentés. | Hors de la portée de ce cas. | **Limite connue.** |
| B4/R5 : identité vérifiée par jeton (T21, T24). | `etudiantId` est envoyé par le navigateur, sans authentification. | Même choix que les autres cas. | **Limite collective** à déclarer. |

## Limites connues
- Le bouton « Charger un plan d'exemple » crée des données simulées. Il sert à essayer le cas sans passer par « Ajouter un cours » et refuse de remplacer un plan réel.
- Le retrait ne change que le plan de l'application : la démarche officielle reste à faire au Registrariat, et l'écran le dit.
- Les cours qui dépendent du cours retiré (préalables) ne sont pas signalés.

## Déclaration d'assistance
Claude (Anthropic) a écrit le code de ce cas, ses tests, l'écran React et une première version de ce document. Mohamed doit relire, comprendre et valider le tout avant la remise.
