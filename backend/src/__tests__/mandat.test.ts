import { describe, expect, it } from "vitest";
import { anneeCivile, schemaActe, schemaMandat, verifierChronologie } from "../domaine/mandat";

describe("données de mandat et d'acte", () => {
  it("refuse des honoraires supérieurs au prix et une date future", () => {
    expect(schemaMandat.safeParse({ numeroMandat: "1", type: "EXCLUSIF", signeLe: "2026-10-01", prixAffiche: 1000, honorairesTTC: 2000 }).success).toBe(false);
    expect(schemaActe.safeParse({ acteAuthentiqueLe: "2999-01-01", prixVente: 500000, honorairesEncaissesTTC: 20000 }).success).toBe(false);
  });
  it("vérifie l'ordre mandat, compromis, acte", () => {
    const m = new Date("2026-10-01");
    expect(verifierChronologie(m, new Date("2026-09-01"))).not.toBeNull();
    expect(verifierChronologie(m, new Date("2026-10-15"), new Date("2026-10-10"))).not.toBeNull();
    expect(verifierChronologie(m, new Date("2026-10-15"), new Date("2026-11-20"))).toBeNull();
  });
  it("calcule l'année civile", () => {
    const { debut, fin } = anneeCivile(new Date("2026-06-15"));
    expect(debut.getFullYear()).toBe(2026);
    expect(fin.getFullYear()).toBe(2027);
  });
});
