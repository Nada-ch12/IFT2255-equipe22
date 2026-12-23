# Cheminement — Plateforme de planification des études

**IFT2255 — Génie logiciel · Automne 2026 · Équipe 22 · Phase 3 (implémentation)**

Nada Chiki · Ismail Mohib · Hamza Khalil · Mohamed Driss

Application web (serveur Node.js + Express, interface React, base PostgreSQL) qui interroge
l'API **Planifium** et continue de fonctionner quand Planifium ne répond pas, grâce à la dernière
copie enregistrée de chaque cours.

Seul prérequis : **Docker** (avec Docker Compose).

## 1. Démarrer l'application

```bash
docker compose up --build
```

Puis ouvrir **http://localhost:3000**.

Pour arrêter : `Ctrl+C`, puis `docker compose down` (ajouter `-v` pour effacer la base).

## 2. Lancer les tests

```bash
docker compose run --rm --no-deps app npm test
```

Les tests n'utilisent ni la base de données, ni le réseau, ni l'heure réelle : Planifium et
l'horloge sont remplacés par des doublures (`serveur/tests/outils/`).

## 3. Variables d'environnement

Fichier d'exemple : **`.env.example`**. Aucune variable n'est obligatoire : les valeurs par défaut
fonctionnent. Pour en changer une, copier `.env.example` en `.env`.

| Variable | Rôle | Par défaut |
|---|---|---|
| `PORT` | Port de l'application sur le poste | `3000` |
| `PLANIFIUM_URL` | Adresse de l'API Planifium | `https://planifium-api.onrender.com/api/v1` |
| `PLANIFIUM_DELAI_MS` | Délai maximum d'un appel à Planifium avant d'utiliser la copie locale | `8000` |
| `DATABASE_URL` | Base PostgreSQL (fixée par `docker-compose.yml` ; hors Docker, mémoire si absente) | — |

## 4. Les six cas d'utilisation

| # | Cas | Responsable | État | Essayer en quelques étapes |
|---|---|---|---|---|
| 1 | Chercher un cours et voir son détail *(imposé)* | Nada | implémenté (tests automatisés) | Saisir IFT2255, cliquer Rechercher puis Voir le détail. Un sigle incorrect ou inconnu affiche une erreur. |
| 2 | Ajouter un cours à une session, avec validation *(imposé)* | Mohamed | fait | Importer d'abord un relevé avec `IFT1015,A,A25` (cas 3). Onglet « Ajouter un cours », Hiver 2027 : `IFT1025`, « Vérifier ce cours », lire les règles, envoyer, puis « Simuler : accepter » et « Accepter l'offre ». Échec : `IFT2015`, bloqué car des préalables manquent. |
| 3 | Importer un relevé de notes | Hamza | fait | Onglet « Importer un relevé de notes » : coller `sigle,note,session` puis `IFT1015,A,A25`, cliquer « Importer le relevé ». Essayer aussi un sigle inventé (`ZZZ9999`) ou une note invalide. |
| 4 | Retirer un cours d'une session | Mohamed | fait | Onglet « Retirer un cours d'une session », Hiver 2027 : « Charger un plan d'exemple », « Retirer… » sur un cours, lire les conséquences, puis « Annuler » ou « Confirmer le retrait ». Retirer un 2e cours affiche l'avertissement de temps plein. Échec : même essai en Automne 2026, refusé car la date limite du 6 novembre est passée. |
| 5 | Postuler à une offre | Mohamed | fait | Onglet « Postuler à une offre », Hiver 2027 : « Postuler » à Fondation Arpent, envoyer, « Simuler : accepter », puis « Accepter l'offre » ou « Décliner ». Échec : Coopérative Volta est fermée (date limite passée). |
| 6 | Suggérer des cours selon le profil | Hamza | fait | Onglet « Suggérer des cours » : entrer 1 à 3 intérêts (ex. `logiciel`), « Enregistrer le profil », puis « Suggérer des cours ». Importer d'abord un relevé pour voir les préalables vérifiés. |

**Simuler une panne de Planifium** (chemin d'échec) : démarrer avec une adresse invalide,
`PLANIFIUM_URL=http://planifium.invalide docker compose up --build`. Les cours déjà consultés
s'affichent depuis la copie locale, avec leur date ; les autres affichent un message d'indisponibilité.

## 5. Diagrammes de séquence

Sources et images dans **`diagrammes/sequence/`** (sources Draw.io `.drawio`, images PNG) :
D3-1 Chercher un cours, D3-2 Ajouter un cours, D3-3 Retirer un cours.

## 6. Vérification automatique, sauvegarde et rapport

- **GitHub Actions** (`.github/workflows/docker.yml`) lance les deux commandes ci-dessus sur une machine neuve, puis efface et restaure la base.
- **Sauvegarder et restaurer la base** : commandes dans `phase2/B4_Modele_Donnees.md`, section 6.
- **Vidéo de démonstration** (7 min) : https://youtu.be/E_FzmjejvFE
- **Rapport** : `phase3/rapport/IFT2255_Phase3_Equipe22.pdf`. **Tableau des écarts (D5)** : `phase3/D5_tableau_des_ecarts.md`.

---

## Développer sans Docker

Node.js 22 requis.

```bash
npm install                 # dépendances du serveur et des tests
npm --prefix client install # dépendances de l'interface
npm test                    # tests (Vitest)
npm run dev                 # serveur sur http://localhost:3000 (données en mémoire)
npm run dev:client          # interface sur http://localhost:5173 (dans un 2e terminal)
```

## Structure du dépôt

| Dossier / fichier | Contenu |
|---|---|
| `serveur/src/app.js` | Application Express : routes `/api/...` et gestion des erreurs |
| `serveur/src/server.js` | Point d'entrée : crée les vraies dépendances (horloge, base, Planifium) |
| `serveur/src/planifium/` | `ClientPlanifium` (délai max + copie de secours), `CopiePlanifium`, erreurs |
| `serveur/src/depots/` | Accès aux données (PostgreSQL et version en mémoire pour les tests) |
| `serveur/src/routes/` | Un fichier de routes par cas d'utilisation |
| `serveur/tests/` | Tests unitaires (Vitest, style AAA) |
| `client/` | Interface React (Vite) |
| `db/init.sql` | Schéma de la base |
| `Dockerfile`, `docker-compose.yml` | Conteneurs de l'application et de la base |
| `diagrammes/sequence/` | Diagrammes de séquence (D3) |
| `phase2/` | Conception (B1 à B4), avec les révisions de la phase 3 |
| `phase3/` | Rapport, tableau des écarts (D5), scénario de la vidéo |
| `prototype/`, `diagrammes/A1..A3`, `traces/`, `rapport/` | Phase 1 (voir `README_phase1.md`) |

## Règles pour ajouter un cas d'utilisation

1. **Une branche par cas** (`cas/chercher-cours`, `cas/retirer-cours`…), fusionnée par *pull request*.
2. Les classes reprennent les **noms du diagramme de classes B2** (ex. `ServiceEcheancesRetraits.retirer()`).
   Tout écart va dans le tableau D5.
3. **Dépendances injectées** : jamais de `new Date()` ni d'appel direct à `fetch` dans un service.
   On reçoit `horloge` et `clientPlanifium` en paramètres ; dans les tests, `HorlogeFixe` et `fauxFetch`.
4. Les routes vont dans `serveur/src/routes/<cas>.js` (modèle : `routes/sante.js`) et sont montées
   dans `serveur/src/app.js`.
5. Chaque test indique le cas de B3 qu'il couvre (ex. `T14 — …`) et suit le format **Arrange / Act / Assert**.
6. Chaque cas a son déroulement normal **et au moins un chemin d'échec**.
