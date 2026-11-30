-- CreateEnum
CREATE TYPE "TypeJeton" AS ENUM ('ACTIVATION', 'REINITIALISATION');

-- AlterTable
ALTER TABLE "Apporteur" ADD COLUMN     "charteAccepteeLe" TIMESTAMP(3),
ADD COLUMN     "charteVersion" TEXT,
ADD COLUMN     "employeurDeclare" TEXT,
ADD COLUMN     "inscriptionLibre" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "JetonCompte" (
    "id" TEXT NOT NULL,
    "utilisateurId" TEXT NOT NULL,
    "type" "TypeJeton" NOT NULL,
    "empreinte" TEXT NOT NULL,
    "expireLe" TIMESTAMP(3) NOT NULL,
    "utiliseLe" TIMESTAMP(3),
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JetonCompte_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "JetonCompte_empreinte_key" ON "JetonCompte"("empreinte");

-- CreateIndex
CREATE INDEX "JetonCompte_utilisateurId_idx" ON "JetonCompte"("utilisateurId");

-- AddForeignKey
ALTER TABLE "JetonCompte" ADD CONSTRAINT "JetonCompte_utilisateurId_fkey" FOREIGN KEY ("utilisateurId") REFERENCES "Utilisateur"("id") ON DELETE CASCADE ON UPDATE CASCADE;
