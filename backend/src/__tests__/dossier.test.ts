import { describe, expect, it } from "vitest";
import { peutPasser, type DossierPourTransition } from "../domaine/dossier";

const base: DossierPourTransition = {
  etape: "RENDEZ_VOUS",
  vulnerabilitePossible: false,
  nombreContactsConfiance: 0,
  estimationIndependante: null,
};

describe("avancement d'un dossier", () => {
  it("suit l'ordre des étapes", () => {
    expect(peutPasser(base, "MANDAT").ok).toBe(true);
    expect(peutPasser({ ...base, etape: "NOUVEAU" }, "MANDAT").ok).toBe(false);
    expect(peutPasser({ ...base, etape: "VENDU" }, "PERDU").ok).toBe(false);
  });

  it("bloque le mandat d'un vendeur vulnérable sans contact de confiance", () => {
    const r = peutPasser({ ...base, vulnerabilitePossible: true }, "MANDAT");
    expect(r.ok).toBe(false);
  });

  it("bloque le mandat d'un vendeur vulnérable sans estimation indépendante", () => {
    const r = peutPasser({ ...base, vulnerabilitePossible: true, nombreContactsConfiance: 1 }, "MANDAT");
    expect(r.ok).toBe(false);
  });

  it("autorise le mandat d'un vendeur vulnérable bien accompagné", () => {
    const r = peutPasser(
      { ...base, vulnerabilitePossible: true, nombreContactsConfiance: 1, estimationIndependante: "Estimation notaire 480 k€" },
      "MANDAT",
    );
    expect(r.ok).toBe(true);
  });

  it("exige un motif de perte", () => {
    expect(peutPasser(base, "PERDU").ok).toBe(false);
    expect(peutPasser({ ...base, motifPerte: "Vendu par une autre agence" }, "PERDU").ok).toBe(true);
  });

  it("autorise le retrait de consentement jusqu'au rendez-vous, pas après le mandat", () => {
    expect(peutPasser(base, "RETIRE").ok).toBe(true);
    expect(peutPasser({ ...base, etape: "MANDAT" }, "RETIRE").ok).toBe(false);
    expect(peutPasser({ ...base, etape: "COMPROMIS" }, "RETIRE").ok).toBe(false);
  });
});
