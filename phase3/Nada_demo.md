# Démonstration et explication — Nada

1. Dans l'application, ouvrir « Chercher un cours et voir son détail ».
2. Saisir IFT2255 (ou "ift 2255"), puis Rechercher et Voir le détail.
3. Montrer les crédits, les préalables, les horaires s'ils sont publiés et la provenance datée.
4. Saisir ABC pour montrer le refus d'une saisie mal formée.
5. Lancer les tests à partir du README. Pour une panne réelle simulée avec Docker,
   suivre la procédure du README après avoir consulté un cours et gardé le volume de données.

## Explication orale proposée (environ 45–60 secondes)
Mon cas est la recherche d'un cours par son sigle et la consultation de son détail.
Le composant React ChercherCours appelle l'API REST du serveur via appelerApi.
La route GET /api/cours/:sigle délègue à ServiceCatalogue.chercherCours.
Ce service utilise le ClientPlanifium déjà prévu dans notre conception.
Le connecteur normalise le sigle, lit le cours externe et enregistre une copie datée.
Si Planifium ne répond pas, il utilise la dernière copie disponible ; le service
signale alors que la donnée est à vérifier. S'il n'y a pas de copie, le serveur
retourne une erreur 503. Les tests suivent Arrange, Act, Assert, et utilisent un
faux Planifium et une horloge fixe, sans accéder à l'API réelle.

## Trame pour le diagramme D3-1 (si attribué à Nada)
Dans Visual Paradigm / Draw.io, faire apparaître ServiceCatalogue,
ClientPlanifium et CopiePlanifium (instances/classes), et les dépôts selon
l'implémentation collective. Le navigateur est l'acteur/point d'entrée ;
annoter la route GET /api/cours/:sigle, sans inventer de classe contrôleur.

- L'acteur déclenche la recherche par sigle ; la route appelle chercherCours(sigle).
- ServiceCatalogue -> ClientPlanifium : lireCours(sigle).
- ClientPlanifium valide le sigle ; fragment alt [sigle invalide] :
  RequeteInvalide, traduite en HTTP 400.
- Sinon ClientPlanifium appelle sa propre méthode appeler(chemin, params).
- alt [Planifium répond] : CopiePlanifium.depuisReponse(json, instant),
  puis depot.enregistrer(copie) ; retour de la copie.
- else [404] : CoursIntrouvable, traduit en HTTP 404.
- else [Planifium indisponible] : depot.derniereCopie(sigle).
  alt [copie disponible] : copie.commeCopieLocale(motif) ; retour de la copie.
  else [aucune copie] : PlanifiumIndisponible, traduit en HTTP 503.
- En cas de succès : ServiceCatalogue -> CopiePlanifium : versJSON(),
  puis estCopieLocale() ; retour de l'objet de consultation, HTTP 200.
- Le clic Voir le détail affiche l'objet déjà reçu, sans nouvel appel HTTP.

Cette trame n'est pas un diagramme graphique remis ; la répartition D3 reste à confirmer.
