// Règles des primes versées aux apporteurs.
import { SEUIL_PRIMES_OCCASIONNEL } from "./parametres";

export type EtatPrime = "EN_ATTENTE" | "DUE" | "BLOQUEE" | "PAYEE" | "ANNULEE";
export type StatutApporteur = "OCCASIONNEL" | "AGENT_COMMERCIAL";
export type RegimeSocial = "A_DETERMINER" | "NON_SALARIE" | "SALARIE_TIERS_COTISATIONS" | "CONTRIBUTION_LIBERATOIRE";

export interface ContextePrime {
  acteAuthentiqueLe: Date | null;
  statutApporteur: StatutApporteur;
  /** Primes déjà DUE ou PAYEE pour cet apporteur sur l'année civile de l'acte. */
  primesDejaDansLAnnee: number;
  estGardien: boolean;
  charteEmployeurSignee: boolean;
}

/**
 * État d'une prime à la signature de l'acte.
 * Aucune prime n'est due avant l'acte authentique.
 */
export function etatALActe(ctx: ContextePrime): { etat: EtatPrime; motif?: string } {
  if (!ctx.acteAuthentiqueLe) return { etat: "EN_ATTENTE" };
  if (ctx.estGardien && !ctx.charteEmployeurSignee) {
    return { etat: "BLOQUEE", motif: "Charte employeur non enregistrée pour ce gardien." };
  }
  if (ctx.statutApporteur === "OCCASIONNEL" && ctx.primesDejaDansLAnnee >= SEUIL_PRIMES_OCCASIONNEL) {
    return {
      etat: "BLOQUEE",
      motif: `Seuil d'apport occasionnel atteint (${SEUIL_PRIMES_OCCASIONNEL} par an) : l'apporteur doit devenir agent commercial habilité.`,
    };
  }
  return { etat: "DUE" };
}

/** Une prime ne peut être marquée payée que si elle est due et que son régime social est connu. */
export function peutPayer(etat: EtatPrime, regime: RegimeSocial): { ok: true } | { ok: false; raison: string } {
  if (etat !== "DUE") return { ok: false, raison: "Seule une prime due peut être payée." };
  if (regime === "A_DETERMINER") {
    return { ok: false, raison: "Régime social à déterminer avant paiement (voir rescrit Urssaf)." };
  }
  return { ok: true };
}

/** Part des honoraires qui revient à l'agence centrale quand le mandat est partagé. La prime de l'apporteur n'est pas réduite. */
export function partAgenceCentrale(honorairesTTC: number, partPartenairePct: number | null): number {
  const pct = partPartenairePct ?? 0;
  if (pct < 0 || pct > 100) throw new Error("Part partenaire hors bornes.");
  return Math.round((honorairesTTC * (100 - pct)) / 100);
}
