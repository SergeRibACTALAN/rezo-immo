-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'NEGOCIATEUR', 'APPORTEUR', 'AGENCE_PARTENAIRE');

-- CreateEnum
CREATE TYPE "TypeAgence" AS ENUM ('CENTRALE', 'PARTENAIRE');

-- CreateEnum
CREATE TYPE "TypeApporteur" AS ENUM ('GARDIEN', 'VOISIN', 'PRESCRIPTEUR');

-- CreateEnum
CREATE TYPE "StatutApporteur" AS ENUM ('OCCASIONNEL', 'AGENT_COMMERCIAL');

-- CreateEnum
CREATE TYPE "TypeEmployeur" AS ENUM ('SYNDIC', 'BAILLEUR_PRIVE', 'BAILLEUR_SOCIAL');

-- CreateEnum
CREATE TYPE "ProfilVendeur" AS ENUM ('STANDARD', 'SENIOR', 'ETRANGER');

-- CreateEnum
CREATE TYPE "EtapeRecommandation" AS ENUM ('NOUVEAU', 'QUALIFIE', 'RENDEZ_VOUS', 'MANDAT', 'COMPROMIS', 'VENDU', 'PERDU', 'RETIRE');

-- CreateEnum
CREATE TYPE "TypeMandat" AS ENUM ('SIMPLE', 'EXCLUSIF', 'SEMI_EXCLUSIF');

-- CreateEnum
CREATE TYPE "CoteApport" AS ENUM ('VENDEUR', 'ACQUEREUR');

-- CreateEnum
CREATE TYPE "EtatPrime" AS ENUM ('EN_ATTENTE', 'DUE', 'BLOQUEE', 'PAYEE', 'ANNULEE');

-- CreateEnum
CREATE TYPE "RegimeSocial" AS ENUM ('A_DETERMINER', 'NON_SALARIE', 'SALARIE_TIERS_COTISATIONS', 'CONTRIBUTION_LIBERATOIRE');

-- CreateEnum
CREATE TYPE "LienConfiance" AS ENUM ('PROCHE', 'NOTAIRE', 'MANDATAIRE_JUDICIAIRE');

-- CreateTable
CREATE TABLE "Agence" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "type" "TypeAgence" NOT NULL,
    "numeroCarteT" TEXT NOT NULL,
    "cciDelivrance" TEXT NOT NULL,
    "garantieFinanciere" TEXT NOT NULL,
    "carteValideJusquau" TIMESTAMP(3),
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Agence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Utilisateur" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "motDePasse" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "prenom" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "agenceId" TEXT,

    CONSTRAINT "Utilisateur_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Employeur" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "type" "TypeEmployeur" NOT NULL,
    "charteSigneeLe" TIMESTAMP(3),
    "charteDocument" TEXT,
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Employeur_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Apporteur" (
    "id" TEXT NOT NULL,
    "utilisateurId" TEXT NOT NULL,
    "type" "TypeApporteur" NOT NULL,
    "statut" "StatutApporteur" NOT NULL DEFAULT 'OCCASIONNEL',
    "codeLien" TEXT NOT NULL,
    "telephone" TEXT,
    "siret" TEXT,
    "numeroRsac" TEXT,
    "attestationHabilitationLe" TIMESTAMP(3),
    "employeurId" TEXT,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Apporteur_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Immeuble" (
    "id" TEXT NOT NULL,
    "adresse" TEXT NOT NULL,
    "codePostal" TEXT NOT NULL,
    "ville" TEXT NOT NULL,
    "nombreLots" INTEGER,
    "employeurId" TEXT,
    "gardienId" TEXT,
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Immeuble_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Recommandation" (
    "id" TEXT NOT NULL,
    "apporteurId" TEXT NOT NULL,
    "immeubleId" TEXT,
    "negociateurId" TEXT,
    "vendeurNom" TEXT,
    "vendeurEmail" TEXT,
    "vendeurTelephone" TEXT,
    "adresseBien" TEXT,
    "codePostalBien" TEXT NOT NULL,
    "typeBien" TEXT,
    "surfaceM2" INTEGER,
    "nombrePieces" INTEGER,
    "delaiVente" TEXT,
    "message" TEXT,
    "profil" "ProfilVendeur" NOT NULL DEFAULT 'STANDARD',
    "consentementLe" TIMESTAMP(3) NOT NULL,
    "consentementVersion" TEXT NOT NULL,
    "consentementIpHash" TEXT NOT NULL,
    "consentementRetireLe" TIMESTAMP(3),
    "jetonRetraitHash" TEXT NOT NULL,
    "etape" "EtapeRecommandation" NOT NULL DEFAULT 'NOUVEAU',
    "vulnerabilitePossible" BOOLEAN NOT NULL DEFAULT false,
    "estimationIndependante" TEXT,
    "motifPerte" TEXT,
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "majLe" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Recommandation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContactConfiance" (
    "id" TEXT NOT NULL,
    "recommandationId" TEXT NOT NULL,
    "lien" "LienConfiance" NOT NULL,
    "nom" TEXT NOT NULL,
    "telephone" TEXT,
    "email" TEXT,
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContactConfiance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Mandat" (
    "id" TEXT NOT NULL,
    "recommandationId" TEXT NOT NULL,
    "agencePorteuseId" TEXT NOT NULL,
    "agencePartenaireId" TEXT,
    "partPartenairePct" INTEGER,
    "numeroMandat" TEXT NOT NULL,
    "type" "TypeMandat" NOT NULL,
    "signeLe" TIMESTAMP(3) NOT NULL,
    "prixAffiche" INTEGER NOT NULL,
    "honorairesTTC" INTEGER NOT NULL,
    "compromisLe" TIMESTAMP(3),
    "acteAuthentiqueLe" TIMESTAMP(3),
    "prixVente" INTEGER,
    "honorairesEncaissesTTC" INTEGER,

    CONSTRAINT "Mandat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Diffusion" (
    "id" TEXT NOT NULL,
    "mandatId" TEXT NOT NULL,
    "quartier" TEXT NOT NULL,
    "codePostal" TEXT NOT NULL,
    "typeBien" TEXT NOT NULL,
    "surfaceM2" INTEGER NOT NULL,
    "nombrePieces" INTEGER NOT NULL,
    "prixMin" INTEGER NOT NULL,
    "prixMax" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "publieeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "retireeLe" TIMESTAMP(3),

    CONSTRAINT "Diffusion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Prime" (
    "id" TEXT NOT NULL,
    "mandatId" TEXT NOT NULL,
    "apporteurId" TEXT NOT NULL,
    "cote" "CoteApport" NOT NULL,
    "montant" INTEGER NOT NULL,
    "etat" "EtatPrime" NOT NULL DEFAULT 'EN_ATTENTE',
    "motifBlocage" TEXT,
    "regimeSocial" "RegimeSocial" NOT NULL DEFAULT 'A_DETERMINER',
    "dueLe" TIMESTAMP(3),
    "payeeLe" TIMESTAMP(3),
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Prime_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Evenement" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "detail" JSONB,
    "auteurId" TEXT,
    "recommandationId" TEXT,
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Evenement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Agence_numeroCarteT_key" ON "Agence"("numeroCarteT");

-- CreateIndex
CREATE UNIQUE INDEX "Utilisateur_email_key" ON "Utilisateur"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Apporteur_utilisateurId_key" ON "Apporteur"("utilisateurId");

-- CreateIndex
CREATE UNIQUE INDEX "Apporteur_codeLien_key" ON "Apporteur"("codeLien");

-- CreateIndex
CREATE UNIQUE INDEX "Recommandation_jetonRetraitHash_key" ON "Recommandation"("jetonRetraitHash");

-- CreateIndex
CREATE INDEX "Recommandation_apporteurId_idx" ON "Recommandation"("apporteurId");

-- CreateIndex
CREATE INDEX "Recommandation_etape_idx" ON "Recommandation"("etape");

-- CreateIndex
CREATE UNIQUE INDEX "Mandat_recommandationId_key" ON "Mandat"("recommandationId");

-- CreateIndex
CREATE UNIQUE INDEX "Diffusion_mandatId_key" ON "Diffusion"("mandatId");

-- CreateIndex
CREATE INDEX "Prime_apporteurId_idx" ON "Prime"("apporteurId");

-- CreateIndex
CREATE UNIQUE INDEX "Prime_mandatId_cote_key" ON "Prime"("mandatId", "cote");

-- CreateIndex
CREATE INDEX "Evenement_recommandationId_idx" ON "Evenement"("recommandationId");

-- AddForeignKey
ALTER TABLE "Utilisateur" ADD CONSTRAINT "Utilisateur_agenceId_fkey" FOREIGN KEY ("agenceId") REFERENCES "Agence"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Apporteur" ADD CONSTRAINT "Apporteur_utilisateurId_fkey" FOREIGN KEY ("utilisateurId") REFERENCES "Utilisateur"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Apporteur" ADD CONSTRAINT "Apporteur_employeurId_fkey" FOREIGN KEY ("employeurId") REFERENCES "Employeur"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Immeuble" ADD CONSTRAINT "Immeuble_employeurId_fkey" FOREIGN KEY ("employeurId") REFERENCES "Employeur"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Immeuble" ADD CONSTRAINT "Immeuble_gardienId_fkey" FOREIGN KEY ("gardienId") REFERENCES "Apporteur"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Recommandation" ADD CONSTRAINT "Recommandation_apporteurId_fkey" FOREIGN KEY ("apporteurId") REFERENCES "Apporteur"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Recommandation" ADD CONSTRAINT "Recommandation_immeubleId_fkey" FOREIGN KEY ("immeubleId") REFERENCES "Immeuble"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Recommandation" ADD CONSTRAINT "Recommandation_negociateurId_fkey" FOREIGN KEY ("negociateurId") REFERENCES "Utilisateur"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContactConfiance" ADD CONSTRAINT "ContactConfiance_recommandationId_fkey" FOREIGN KEY ("recommandationId") REFERENCES "Recommandation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mandat" ADD CONSTRAINT "Mandat_recommandationId_fkey" FOREIGN KEY ("recommandationId") REFERENCES "Recommandation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mandat" ADD CONSTRAINT "Mandat_agencePorteuseId_fkey" FOREIGN KEY ("agencePorteuseId") REFERENCES "Agence"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mandat" ADD CONSTRAINT "Mandat_agencePartenaireId_fkey" FOREIGN KEY ("agencePartenaireId") REFERENCES "Agence"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Diffusion" ADD CONSTRAINT "Diffusion_mandatId_fkey" FOREIGN KEY ("mandatId") REFERENCES "Mandat"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prime" ADD CONSTRAINT "Prime_mandatId_fkey" FOREIGN KEY ("mandatId") REFERENCES "Mandat"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prime" ADD CONSTRAINT "Prime_apporteurId_fkey" FOREIGN KEY ("apporteurId") REFERENCES "Apporteur"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evenement" ADD CONSTRAINT "Evenement_auteurId_fkey" FOREIGN KEY ("auteurId") REFERENCES "Utilisateur"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evenement" ADD CONSTRAINT "Evenement_recommandationId_fkey" FOREIGN KEY ("recommandationId") REFERENCES "Recommandation"("id") ON DELETE SET NULL ON UPDATE CASCADE;
