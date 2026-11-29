import { describe, expect, it } from "vitest";
import { anonymiser, empreinteIp, schemaFormulaireVendeur } from "../domaine/consentement";
import { VERSION_CONSENTEMENT } from "../domaine/parametres";

const valide = {
  codeLien: "GARD-1234",
  vendeurNom: "Dupont",
  vendeurTelephone: "06 12 34 56 78",
  codePostalBien: "75012",
  consentement: true,
  versionConsentement: VERSION_CONSENTEMENT,
};

describe("formulaire vendeur", () => {
  it("accepte un formulaire complet", () => {
    expect(schemaFormulaireVendeur.safeParse(valide).success).toBe(true);
  });

  it("refuse sans accord explicite", () => {
    expect(schemaFormulaireVendeur.safeParse({ ...valide, consentement: false }).success).toBe(false);
  });

  it("refuse sans moyen de contact", () => {
    const { vendeurTelephone: _t, ...sansContact } = valide;
    expect(schemaFormulaireVendeur.safeParse(sansContact).success).toBe(false);
  });

  it("refuse un texte de consentement périmé", () => {
    expect(schemaFormulaireVendeur.safeParse({ ...valide, versionConsentement: "ancienne" }).success).toBe(false);
  });
});

describe("protection des données", () => {
  it("ne conserve pas l'adresse IP en clair", () => {
    const h = empreinteIp("203.0.113.7", "sel");
    expect(h).not.toContain("203.0.113.7");
    expect(h).toHaveLength(64);
    expect(empreinteIp("203.0.113.7", "sel")).toBe(h);
  });

  it("efface les données du vendeur au retrait du consentement", () => {
    const d = anonymiser({ id: "x", vendeurNom: "Dupont", vendeurEmail: "a@b.fr", vendeurTelephone: "06", adresseBien: "1 rue X", message: "m", codePostalBien: "75012" });
    expect(d.vendeurNom).toBeNull();
    expect(d.vendeurEmail).toBeNull();
    expect(d.codePostalBien).toBe("75012");
  });
});
