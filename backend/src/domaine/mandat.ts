// Données saisies par l'agence aux étapes clés : mandat, compromis, acte authentique.
import { z } from "zod";

const date = z.coerce.date();
const euros = z.number().int().positive().max(100_000_000);

function pasDansLeFutur(d: Date) {
  const fin = new Date();
  fin.setHours(23, 59, 59, 999);
  return d <= fin;
}

export const schemaMandat = z.object({
  numeroMandat: z.string().trim().min(1).max(40),
  type: z.enum(["SIMPLE", "EXCLUSIF", "SEMI_EXCLUSIF"]),
  signeLe: date.refine(pasDansLeFutur, "La date de signature ne peut pas être dans le futur."),
  prixAffiche: euros,
  honorairesTTC: euros,
}).refine((m) => m.honorairesTTC < m.prixAffiche, { message: "Les honoraires doivent être inférieurs au prix.", path: ["honorairesTTC"] });

export const schemaCompromis = z.object({
  compromisLe: date.refine(pasDansLeFutur, "La date du compromis ne peut pas être dans le futur."),
});

export const schemaActe = z.object({
  acteAuthentiqueLe: date.refine(pasDansLeFutur, "La date de l'acte ne peut pas être dans le futur."),
  prixVente: euros,
  honorairesEncaissesTTC: euros,
}).refine((a) => a.honorairesEncaissesTTC < a.prixVente, { message: "Les honoraires doivent être inférieurs au prix de vente.", path: ["honorairesEncaissesTTC"] });

/** Les dates doivent se suivre : mandat, puis compromis, puis acte. */
export function verifierChronologie(signeLe: Date, compromisLe: Date | null, acteLe?: Date): string | null {
  if (compromisLe && compromisLe < signeLe) return "Le compromis ne peut pas précéder la signature du mandat.";
  if (acteLe && compromisLe && acteLe < compromisLe) return "L'acte authentique ne peut pas précéder le compromis.";
  if (acteLe && acteLe < signeLe) return "L'acte authentique ne peut pas précéder la signature du mandat.";
  return null;
}

/** Bornes de l'année civile d'une date (pour le plafond d'apport occasionnel). */
export function anneeCivile(d: Date): { debut: Date; fin: Date } {
  const a = d.getFullYear();
  return { debut: new Date(a, 0, 1), fin: new Date(a + 1, 0, 1) };
}
