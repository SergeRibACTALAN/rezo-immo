-- AlterTable
ALTER TABLE "Prime" ADD COLUMN     "annuleeLe" TIMESTAMP(3),
ADD COLUMN     "motifAnnulation" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Mandat_agencePorteuseId_numeroMandat_key" ON "Mandat"("agencePorteuseId", "numeroMandat");

