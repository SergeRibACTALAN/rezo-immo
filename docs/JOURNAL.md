# Journal

## 30/11/2026 — Lot 1 : recommandation

- Lien personnel par apporteur (`/r/CODE`, 6 caractères sans ambiguïté). Le vendeur ne voit que le prénom et le rôle de l'apporteur.
- Formulaire vendeur public : coordonnées saisies par le vendeur, accord non coché par défaut, preuve du consentement (date, version du texte, empreinte de l'IP), limite anti-abus.
- Retrait du consentement par lien secret (seule son empreinte est stockée) : coordonnées et contacts de confiance effacés. Refusé une fois le mandat signé.
- Vendeur senior signalé « vigilance » par défaut. Mandat bloqué sans contact de confiance ni estimation indépendante.
- Espace agence : connexion, liste des dossiers par étape, fiche dossier (étapes, perte avec motif, vigilance, contacts de confiance, historique), gestion des apporteurs et des employeurs (bailleurs sociaux exclus).
- Journal d'audit sans coordonnée du vendeur.
- 44 tests (unitaires et intégration sur une base de test dédiée) et parcours complet vérifié dans un navigateur.

## 29/11/2026 — Lot 0 : fondations

- Création du projet : documents (cadre juridique, feuille de route, modèle de données).
- Modèle de données complet (Prisma, PostgreSQL).
- Règles métier testées : étapes d'un dossier, consentement vendeur, primes (acte, seuil d'apport occasionnel, régime social), personnes vulnérables, diffusion sans donnée personnelle.
- API minimale : état de santé.
