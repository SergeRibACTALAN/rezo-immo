# Cadre juridique et règles produit

Ce document traduit les contraintes juridiques identifiées le 29/11/2026 en règles de fonctionnement de la plateforme. **Il ne remplace pas l'avis d'un avocat** (droit immobilier et droit social), à obtenir avant toute mise en service.

## 1. Loi Hoguet (loi n° 70-9 du 2 janvier 1970)

**Contrainte.** Seul le titulaire de la carte T, ou une personne habilitée par lui, peut se livrer de façon habituelle à l'entremise immobilière. Un apporteur d'affaires sans statut ne peut faire que de la mise en relation occasionnelle, sans négociation. Un apport répété peut être requalifié en exercice illégal. Par ailleurs, une agence qui a rémunéré plusieurs fois le même apporteur peut se voir opposer un usage l'obligeant à continuer (Institut des Usages, *Revue de jurisprudence commerciale*, mars-avril 2017).

**Règles produit.**
- L'agence porteuse des mandats est obligatoirement titulaire d'une carte T (numéro, CCI de délivrance et garantie financière enregistrés).
- L'apporteur a deux statuts possibles : `OCCASIONNEL` ou `AGENT_COMMERCIAL` (habilité, immatriculé au RSAC).
- Chaque mandat porte le numéro du registre des mandats de l'agence porteuse, unique pour cette agence.
- Un apporteur occasionnel ne peut pas dépasser un **seuil annuel de primes** (paramètre `SEUIL_PRIMES_OCCASIONNEL`, provisoirement 2 par année civile, à valider par l'avocat). Le seuil se compte par année civile de l'acte authentique. Au-delà, la prime est bloquée tant que l'apporteur n'a pas changé de statut. Le passage au statut d'agent commercial exige un SIRET, un numéro RSAC et la date de l'attestation d'habilitation ; il débloque aussitôt les primes concernées.
- L'interface apporteur ne propose aucune action de négociation : pas de prix, pas de prise de rendez-vous de visite.

## 2. Employeur du gardien

**Contrainte.** Le gardien est salarié du syndicat des copropriétaires (le syndic agit pour son compte) ou d'un bailleur. Il doit loyauté et discrétion à son employeur. Une commission cachée en échange d'informations obtenues par sa fonction peut relever de la corruption privée (art. 445-1 et 445-2 du Code pénal).

**Règles produit.**
- Un gardien déclare son employeur (syndic ou bailleur) à l'inscription.
- Sa participation n'est **active** qu'une fois la **charte employeur** enregistrée : accord du syndic, ou information écrite de l'employeur, selon ce que l'avocat validera.
- Les gardiens des bailleurs sociaux sont exclus au lancement.

## 3. Cotisations sociales sur les primes

**Contrainte.** Une somme versée à un salarié par une entreprise qui n'est pas son employeur est une rémunération soumise à cotisations (art. L242-1-4 du Code de la sécurité sociale). La circulaire n° 2012-56 du 5 mars 2012 ne range pas les gardiens d'immeubles parmi les cas de contribution libératoire forfaitaire : elle invite l'entreprise à interroger l'Urssaf, par exemple par rescrit social.

**Règles produit.**
- Chaque prime porte un **régime social** (`A_DETERMINER` par défaut) et ne peut pas passer à l'état `PAYEE` tant que ce régime n'est pas renseigné.
- Un export des primes versées par apporteur et par année est prévu pour la comptabilité et les déclarations.
- **Préalable à la mise en service : rescrit Urssaf.**

## 4. Données personnelles (RGPD) et démarchage

**Contrainte.** L'intention de vendre est une donnée personnelle. Depuis le 11 août 2026, le démarchage téléphonique d'un consommateur exige son consentement préalable, libre, spécifique, éclairé, univoque et prouvable (loi du 30 juin 2025, décret n° 2026-662 du 23 juillet 2026). Un contrat obtenu sans ce consentement n'est pas valable.

**Règles produit.**
- Le vendeur remplit **lui-même** le formulaire, via le lien de l'apporteur.
- Le consentement est une case **non cochée par défaut**. On enregistre la date, la version du texte affiché et une empreinte (hachage) de l'adresse IP.
- Le vendeur peut retirer son consentement en ligne, avec le lien secret reçu après l'envoi du formulaire, tant qu'aucun mandat n'est signé. Ses coordonnées sont alors effacées. Une fois le mandat signé, les données servent à l'exécuter : le vendeur s'adresse à l'agence.
- Le journal d'audit ne contient aucune coordonnée du vendeur, pour rester valable après un retrait.
- Les biens diffusés au réseau ne contiennent **aucune donnée personnelle** : quartier, surface, nombre de pièces, fourchette de prix.

## 5. Personnes vulnérables

**Contrainte.** Abus de faiblesse (art. 223-15-2 du Code pénal).

**Règles produit.**
- Le parcours « senior » demande un **contact de confiance** (proche ou notaire).
- Un dossier marqué « vulnérabilité possible » ne peut pas passer à l'état `MANDAT` sans contact de confiance renseigné et sans estimation indépendante jointe.
- Les primes ne récompensent jamais le fait d'avoir convaincu quelqu'un de vendre : elles rémunèrent une mise en relation consentie.

## Points à faire valider par l'avocat

1. Le seuil annuel de primes compatible avec le caractère occasionnel.
2. La forme de la charte employeur (accord du syndic ou simple information).
3. Le montant forfaitaire ou en pourcentage, et le moment du versement.
4. Le texte du consentement vendeur.
5. Le régime social des primes, avec un rescrit Urssaf.
