import { describe, expect, it } from "vitest";
import { empreinteJeton, genererCodeLien, genererJetonRetrait } from "../domaine/codes";

describe("codes", () => {
  it("génère un code lisible sans caractères ambigus", () => {
    for (let i = 0; i < 200; i++) expect(genererCodeLien()).toMatch(/^[2-9A-HJKMNP-Z]{6}$/);
  });
  it("ne stocke que l'empreinte du jeton de retrait", () => {
    const { jeton, empreinte } = genererJetonRetrait();
    expect(empreinte).toBe(empreinteJeton(jeton));
    expect(empreinte).not.toContain(jeton);
  });
});
