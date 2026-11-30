import { describe, expect, it } from "vitest";
import { etapePourApporteur } from "../domaine/etapesApporteur";

describe("avancement vu par l'apporteur", () => {
  it("simplifie les étapes", () => {
    expect(etapePourApporteur("NOUVEAU")).toBe("RECU");
    expect(etapePourApporteur("RENDEZ_VOUS")).toBe("EN_COURS");
    expect(etapePourApporteur("COMPROMIS")).toBe("MANDAT_SIGNE");
    expect(etapePourApporteur("VENDU")).toBe("VENDU");
  });
  it("ne révèle pas qu'un vendeur a retiré son accord", () => {
    expect(etapePourApporteur("RETIRE")).toBe(etapePourApporteur("PERDU"));
  });
});
