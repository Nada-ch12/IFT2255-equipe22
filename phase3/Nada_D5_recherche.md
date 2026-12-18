# Contribution de Nada — chercher un cours et voir son détail (D5)

Périmètre : cas imposé n° 1 uniquement. Les éléments ci-dessous documentent cette
contribution, pas le reste du système. À intégrer au tableau collectif.

| Conception prévue (phase 2) | Implémentation réelle | Raison | Correction / suivi |
|---|---|---|---|
| B1/B2 : Service Catalogue réunit cours et offres. B2 détaille les classes du domaine, mais pas une classe de service qui orchestre la recherche. | Classe ServiceCatalogue avec chercherCours(sigle), délégation à ClientPlanifium.lireCours et sérialisation de la copie. | Isoler une méthode testable et réutiliser le connecteur commun. | Raffinement B2 proposé : ajouter ServiceCatalogue et sa dépendance vers ClientPlanifium. |
| B2 : Cours / Activite alimentent le catalogue commun. | Cette tranche de consultation transmet le JSON de CopiePlanifium avec type COURS ; aucune instanciation de Cours ou Activite dans ce flux. | Le cas est une lecture seule et le connecteur fournit déjà les détails conservés. | Documenter cette représentation dans B2/B4 ; conserver Cours/Activite pour les autres fonctionnalités si utilisés. Le catalogue mixte et la recherche des offres ne sont pas implémentés dans cette contribution. |
| B3 T01 : scénario d'ensemble du catalogue commun (cours + offres). | Test unitaire de ServiceCatalogue.chercherCours pour le volet cours et test HTTP de la route GET /api/cours/:sigle ; affichage des informations disponibles. | Le professeur demande une méthode précise et des dépendances simulées ; le cas attribué concerne la recherche d'un cours. | Scinder T01 : volet cours testé ici ; conserver le volet offres/catalogue commun comme couverture collective restante, ne pas le considérer satisfait par ce seul test. |
| B3 T02 : copie datée « à vérifier » en cas de panne. | ServiceCatalogue ajoute le signal aVerifier à la réponse si la source est copie-locale, indépendamment du statut d'analyse des préalables. | Une copie périmée doit être signalée sans altérer la copie source. | Code et test complètent le comportement ; conservation de la date originale et de l'historique vérifiée. |
| B3 ne décrit pas séparément les erreurs de recherche. | 400 pour sigle mal formé, 404 pour cours introuvable, 503 si Planifium est en panne sans copie. | Rendre le chemin d'échec observable et distinguer saisie incorrecte, absence et indisponibilité. | Ajouter ces trois cas à B3 ; tests HTTP exécutables. |

## Raffinement ciblé à intégrer dans B2
- ServiceCatalogue : +chercherCours(sigle : String) : objet de consultation
- ServiceCatalogue dépend de ClientPlanifium (déjà dans B2).
- Le flux de lecture utilise CopiePlanifium.versJSON() et estCopieLocale(),
  méthodes présentes dans le squelette, à faire figurer si le diagramme les expose.
- Les adaptateurs de dépôt (DepotCopiesMemoire et DepotCopiesPg) sont déjà dans le
  squelette ; préciser leur interface de persistance dans la conception collective.

## Limites
- Recherche par sigle complet uniquement, pas par intitulé ou sigle partiel.
- Les données absentes restent inconnues ; aucun horaire n'est fabriqué.
- Les règles de disponibilité / d'inscription ne sont pas évaluées par cet écran.
- La couverture du catalogue commun et la validation réelle de Planifium/Docker
  dépendent de l'intégration et des vérifications collectives.

## Déclaration d'assistance
ChatGPT a été utilisé pour analyser le squelette et la conception, générer une
proposition d'implémentation, les tests et cette documentation. Nada doit relire,
comprendre et valider les changements avant la remise.
