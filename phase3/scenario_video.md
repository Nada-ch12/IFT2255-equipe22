# Scénario de la vidéo (10 minutes au maximum)

Exigé : le démarrage avec la commande du README, les trois cas des diagrammes de séquence, et **une partie du code expliquée par chaque membre**.

| Temps | Qui | À montrer | À dire |
|---|---|---|---|
| 0:00 | Mohamed | `docker compose up --build`, puis http://localhost:3000 | Trois parties : interface React, serveur Express, base PostgreSQL. |
| 0:45 | Mohamed | `docker compose run --rm --no-deps app npm test` | Les tests n'utilisent ni réseau, ni base, ni heure réelle. |
| 1:15 | Nada | Chercher `IFT2255`, puis `ZZZ9999` | Cours trouvé avec sa date ; cours inconnu : message clair. |
| 2:15 | Nada | Code : `ServiceCatalogue.js` et `ClientPlanifium.lireCours()` | Si Planifium est en panne, on donne la dernière copie, marquée « à vérifier ». |
| 3:15 | Hamza | Importer `sigle,note,session` puis `IFT1015,A,A25` | Ce relevé sert à vérifier les préalables. |
| 3:45 | Hamza | Code : `ServiceReleves.importer()` | Une mauvaise ligne est signalée, les autres sont gardées. |
| 4:45 | Ismail | Ajouter `IFT2015` (bloqué), puis `IFT1025` : envoyer, « Simuler : accepter », « Accepter l'offre » | Les règles s'affichent avant l'envoi ; un préalable manquant bloque. |
| 6:00 | Ismail | Code : `ReglePrealables.js` et `MoteurRegles.js` | Trois réponses : satisfait, non satisfait, inconnu. Une nouvelle règle = une nouvelle classe. |
| 7:15 | Mohamed | Retirer, Hiver 2027 : `IFT1025`, « Annuler », puis confirmer. Automne 2026 : charger l'exemple, retirer : refusé | Les conséquences sont montrées avant ; après le 6 novembre, c'est refusé. |
| 8:30 | Mohamed | Code : `ServiceEcheancesRetraits.js` et son test T14 | `apercuRetrait()` ne modifie rien ; `retirer()` revérifie la date. |
| 9:30 | Tous | — | Limite principale : pas d'authentification. Fin. |

**Avant d'enregistrer :** lancer Docker une première fois (la construction prend plusieurs minutes) et ouvrir Planifium une fois (son premier appel peut être lent). Chacun peut enregistrer sa partie sur son ordinateur, puis on assemble.
