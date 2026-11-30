// Calcul de l'état des primes à partir de la base.
import type { Prisma } from "@prisma/client";
import { anneeCivile } from "../domaine/mandat";
import { etatALActe } from "../domaine/primes";

type Tx = Prisma.TransactionClient;

/** (Ré)évalue une prime non payée et non annulée. Renvoie le nouvel état. */
export async function evaluerPrime(tx: Tx, primeId: string) {
  const p = await tx.prime.findUniqueOrThrow({
    where: { id: primeId },
    include: { mandat: true, apporteur: { include: { employeur: true } } },
  });
  if (p.etat === "PAYEE" || p.etat === "ANNULEE") return p;
  const acte = p.mandat.acteAuthentiqueLe;
  let deja = 0;
  if (acte) {
    const { debut, fin } = anneeCivile(acte);
    deja = await tx.prime.count({
      where: {
        apporteurId: p.apporteurId, id: { not: p.id }, etat: { in: ["DUE", "PAYEE"] },
        mandat: { acteAuthentiqueLe: { gte: debut, lt: fin } },
      },
    });
  }
  const verdict = etatALActe({
    acteAuthentiqueLe: acte,
    statutApporteur: p.apporteur.statut,
    primesDejaDansLAnnee: deja,
    estGardien: p.apporteur.type === "GARDIEN",
    charteEmployeurSignee: Boolean(p.apporteur.employeur?.charteSigneeLe),
  });
  return tx.prime.update({
    where: { id: p.id },
    data: { etat: verdict.etat, motifBlocage: verdict.motif ?? null, dueLe: verdict.etat === "DUE" ? acte : null },
  });
}

/** Annule les primes non payées d'un mandat (dossier perdu après la signature). */
export async function annulerPrimesDuMandat(tx: Tx, mandatId: string, motif: string) {
  await tx.prime.updateMany({
    where: { mandatId, etat: { in: ["EN_ATTENTE", "DUE", "BLOQUEE"] } },
    data: { etat: "ANNULEE", annuleeLe: new Date(), motifAnnulation: motif },
  });
}
