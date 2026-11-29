import { describe, expect, it } from "vitest";
import { etatALActe, partAgenceCentrale, peutPayer, type ContextePrime } from "../domaine/primes";
import { SEUIL_PRIMES_OCCASIONNEL } from "../domaine/parametres";

const ctx: ContextePrime = {
  acteAuthentiqueLe: new Date("2027-03-15"),
  statutApporteur: "OCCASIONNEL",
  primesDejaDansLAnnee: 0,
  estGardien: true,
  charteEmployeurSignee: true,
};

describe("primes", () => {
  it("aucune prime avant l'acte authentique", () => {
    expect(etatALActe({ ...ctx, acteAuthentiqueLe: null }).etat).toBe("EN_ATTENTE");
  });

  it("prime due à l'acte", () => {
    expect(etatALActe(ctx).etat).toBe("DUE");
  });

  it("bloquée si le gardien n'a pas de charte employeur", () => {
    expect(etatALActe({ ...ctx, charteEmployeurSignee: false }).etat).toBe("BLOQUEE");
  });

  it("la charte ne concerne pas les voisins", () => {
    expect(etatALActe({ ...ctx, estGardien: false, charteEmployeurSignee: false }).etat).toBe("DUE");
  });

  it("bloquée au-delà du seuil d'apport occasionnel", () => {
    expect(etatALActe({ ...ctx, primesDejaDansLAnnee: SEUIL_PRIMES_OCCASIONNEL }).etat).toBe("BLOQUEE");
  });

  it("pas de seuil pour un agent commercial habilité", () => {
    expect(etatALActe({ ...ctx, statutApporteur: "AGENT_COMMERCIAL", primesDejaDansLAnnee: 10 }).etat).toBe("DUE");
  });

  it("paiement impossible sans régime social", () => {
    expect(peutPayer("DUE", "A_DETERMINER").ok).toBe(false);
    expect(peutPayer("DUE", "SALARIE_TIERS_COTISATIONS").ok).toBe(true);
    expect(peutPayer("BLOQUEE", "NON_SALARIE").ok).toBe(false);
  });

  it("partage des honoraires avec une agence partenaire", () => {
    expect(partAgenceCentrale(20000, 50)).toBe(10000);
    expect(partAgenceCentrale(20000, null)).toBe(20000);
    expect(() => partAgenceCentrale(20000, 120)).toThrow();
  });
});
