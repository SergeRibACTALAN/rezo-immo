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
| `docs/` | Cadre juridique, feuille de route, modèle de données, journal |

## Démarrer (backend)

```bash
cd backend
npm install
cp .env.example .env   # renseigner DATABASE_URL
npx prisma generate
npm test
npm run dev
```

## Documents

- [Feuille de route](docs/FEUILLE-DE-ROUTE.md)
- [Cadre juridique et règles produit](docs/CADRE-JURIDIQUE.md)
- [Modèle de données](docs/MODELE-DE-DONNEES.md)
- [Journal](docs/JOURNAL.md)
