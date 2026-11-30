import { prisma } from "../../config/db";

let compteur = 0;

export function creerAgenceCentrale() {
  return prisma.agence.create({ data: { nom: "Agence centrale", type: "CENTRALE", numeroCarteT: `CPI75012026000${Math.floor(Math.random() * 1e6)}`, cciDelivrance: "CCI Paris IDF", garantieFinanciere: "Galian, 120 000 €" } });
}

/** Corps d'une demande de passage au mandat. */
export function donneesMandat(extra: Record<string, unknown> = {}) {
  compteur += 1;
  return { cible: "MANDAT", mandat: { numeroMandat: `M-${Date.now()}-${compteur}`, type: "EXCLUSIF", signeLe: "2026-10-01", prixAffiche: 500000, honorairesTTC: 20000, ...extra } };
}
