# Journal

## 01/12/2026 — Déploiement en test privé

- Site servi sous un préfixe configurable (`VITE_BASE`, ici `/rezo/`) ; l'API sert aussi les écrans en production.
- Session envoyée dans l'en-tête `X-Session`, pour laisser l'en-tête `Authorization` au mot de passe d'accès du test privé.
- Proxys de confiance réglables (`TRUST_PROXY`) : la limite anti-abus compte bien par visiteur derrière nginx et Docker.
- Image Docker unique (API + écrans), composition avec PostgreSQL, bloc nginx et notice dans `deploiement/`.

## 30/11/2026 — Lot 3 : primes et conformité

- Agence centrale : carte professionnelle, CCI, garantie financière, date de validité. Sans elle (ou carte expirée), aucun mandat.
- Étapes avec saisie : mandat (n° du registre, unique par agence, type, date, prix, honoraires), compromis (date), acte authentique (date, prix, honoraires encaissés). Dates non futures et dans l'ordre.
- La prime de l'apporteur naît au mandat (en attente), devient due à l'acte ou bloquée (charte employeur absente pour un gardien, plus de 2 primes dans l'année civile de l'acte pour un apporteur occasionnel), et est annulée si le dossier est perdu après le mandat.
- Déblocage automatique quand la charte de l'employeur est signée ou quand l'apporteur devient agent commercial (SIRET, RSAC, attestation exigés).
- Page Primes (administrateur) : montant, régime social, paiement (impossible sans régime social ni avant l'acte), réévaluation, annulation, export CSV des primes payées par année (formules neutralisées). E-mail à l'apporteur quand sa prime est versée.
- 74 tests, parcours complet vérifié dans un navigateur (agence, mandat, vente, prime bloquée puis débloquée, paiement, export).

## 30/11/2026 — Lot 2 : espace apporteur et e-mails

- Comptes apporteurs : invitation par e-mail à la création (lien valable 7 jours, à usage unique), activation avec choix du mot de passe et acceptation de la charte de l'apporteur (version et date conservées).
- Mot de passe oublié pour tous les comptes (lien valable 1 heure). Réponse identique que l'adresse existe ou non.
- Inscription libre (`/devenir-apporteur`) : compte inactif jusqu'à la validation par l'agence, employeur obligatoire pour un gardien. L'agence est prévenue par e-mail.
- Espace apporteur : son lien (partage, SMS, WhatsApp), ses recommandations avec un avancement simplifié et sans coordonnées du vendeur, ses primes, son profil (téléphone, employeur déclaré).
- Espace agence : inscriptions à valider, rattachement de l'employeur déclaré, renvoi d'invitation, état du compte.
- E-mails : confirmation au vendeur avec son lien de retrait, nouveau dossier à l'agence, invitation, mot de passe, inscription à valider, mandat signé et vente signée à l'apporteur. Sans serveur d'envoi configuré, ils sont seulement journalisés.
- 58 tests, parcours complet vérifié dans un navigateur (inscription, activation, validation, recommandation, notification, mot de passe oublié).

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
