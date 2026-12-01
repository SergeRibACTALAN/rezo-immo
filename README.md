# Rezo-immo

Réseau immobilier de gardiens d'immeubles et de voisins, avec au centre une agence titulaire de la carte professionnelle (carte T).

Le gardien ou le voisin **recommande** : il transmet à un propriétaire qui veut vendre un lien personnel. Le propriétaire laisse **lui-même** ses coordonnées et donne son accord. L'agence prend le mandat et vend. L'apporteur touche une prime forfaitaire **après la signature chez le notaire**.

## Principes non négociables

Ces règles sont inscrites dans le code (dossier `backend/src/domaine`) et détaillées dans [docs/CADRE-JURIDIQUE.md](docs/CADRE-JURIDIQUE.md).

1. **Le vendeur saisit lui-même ses coordonnées**, avec un accord explicite et horodaté. L'apporteur ne saisit jamais les données d'un tiers.
2. **Aucune prime avant l'acte authentique.** La prime est versée par l'agence, jamais par le vendeur ou l'acheteur.
3. **L'apporteur ne négocie pas** : ni visite, ni prix. Il met en relation.
4. **Apport occasionnel surveillé** : au-delà d'un seuil de primes par an, l'apporteur doit passer agent commercial habilité.
5. **Personnes vulnérables** : un proche ou le notaire est associé avant toute signature de mandat.
6. **Aucune donnée personnelle de vendeur** ne circule entre apporteurs.

## Organisation

| Dossier | Contenu |
|---|---|
| `backend/` | API Node.js + Express + TypeScript, Prisma, PostgreSQL |
| `frontend/` | Écrans React (Vite) : formulaire vendeur public, espace agence, espace apporteur |
| `docs/` | Cadre juridique, feuille de route, modèle de données, journal |

## Démarrer en local

```bash
# Base PostgreSQL de développement (conteneur isolé)
docker run -d --name rezo-dev-db -e POSTGRES_USER=rezo -e POSTGRES_PASSWORD=… -e POSTGRES_DB=rezo_immo -p 127.0.0.1:55432:5432 postgres:16-alpine
docker exec rezo-dev-db psql -U rezo -d rezo_immo -c "CREATE DATABASE rezo_immo_test"

cd backend
npm install
cp .env.example .env            # renseigner DATABASE_URL, SEL_IP, JWT_SECRET
npx prisma migrate deploy && npx prisma generate
npm test                        # tests unitaires et d'intégration (base rezo_immo_test)
MOT_DE_PASSE=… npm run creer-admin -- email prénom nom
npm run dev                     # API sur http://127.0.0.1:3100

cd ../frontend
npm install
npm run dev                     # écrans sur http://localhost:5173
```

Première chose à faire dans l'espace agence : renseigner l'agence centrale et sa carte professionnelle (menu Agence), sans quoi aucun mandat ne peut être enregistré.

Le lien d'un apporteur a la forme `/r/CODE`. L'espace agence et l'espace apporteur sont sur `/connexion`. Inscription libre des apporteurs : `/devenir-apporteur`.

Sans `SMTP_URL`, aucun e-mail ne part : ils sont écrits dans le journal de l'API (liens compris en développement).

## Déploiement

Voir [deploiement/LISEZ-MOI.md](deploiement/LISEZ-MOI.md).

## Documents

- [Feuille de route](docs/FEUILLE-DE-ROUTE.md)
- [Cadre juridique et règles produit](docs/CADRE-JURIDIQUE.md)
- [Modèle de données](docs/MODELE-DE-DONNEES.md)
- [Journal](docs/JOURNAL.md)
