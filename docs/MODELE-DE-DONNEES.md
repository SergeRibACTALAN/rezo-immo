# Modèle de données

Source de vérité : `backend/prisma/schema.prisma`.

| Entité | Rôle |
|---|---|
| `Agence` | Agence centrale ou partenaire. Carte T, CCI, garantie financière |
| `Utilisateur` | Compte de connexion : admin, négociateur, apporteur, agence partenaire |
| `Apporteur` | Gardien, voisin ou prescripteur. Statut (occasionnel ou agent commercial), code de lien personnel |
| `Employeur` | Syndic ou bailleur qui emploie un gardien. Charte signée ou non |
| `Immeuble` | Copropriété suivie par un gardien : adresse, nombre de lots |
| `Recommandation` | Dossier vendeur créé **par le vendeur** via le lien d'un apporteur. Consentement, profil (standard, senior, étranger), étape |
| `ContactConfiance` | Proche ou notaire associé à un dossier sensible |
| `Mandat` | Mandat de vente : agence porteuse, prix, honoraires, partage éventuel |
| `Diffusion` | Bien diffusé au réseau, sans donnée personnelle |
| `Prime` | Prime due à un apporteur (côté vendeur ou acheteur), versée après l'acte |
| `Evenement` | Journal d'audit : qui a fait quoi, quand |

## Étapes d'un dossier

`NOUVEAU` → `QUALIFIE` → `RENDEZ_VOUS` → `MANDAT` → `COMPROMIS` → `VENDU`, avec `PERDU` possible à tout moment avant la vente et `RETIRE` si le vendeur retire son consentement (possible jusqu'au rendez-vous, plus après la signature du mandat).

## Cycle d'une prime

`EN_ATTENTE` (mandat signé) → `DUE` (acte authentique signé) → `PAYEE`, ou `BLOQUEE` (seuil d'apport occasionnel dépassé, régime social non renseigné) ou `ANNULEE`.
