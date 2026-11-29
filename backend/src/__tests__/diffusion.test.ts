import { describe, expect, it } from "vitest";
import { controlerDescription, fourchettePrix } from "../domaine/diffusion";

describe("diffusion au réseau", () => {
  it("accepte une description sans donnée personnelle", () => {
    expect(controlerDescription("3 pièces lumineux, 4e étage avec ascenseur, proche Nation.")).toEqual([]);
  });

  it("détecte e-mail, téléphone, adresse et nom", () => {
    const r = controlerDescription("Contacter Mme Martin au 06 12 34 56 78 ou martin@mail.fr, 12 rue de Picpus");
    expect(r).toEqual(expect.arrayContaining(["adresse e-mail", "numéro de téléphone", "adresse précise", "nom de personne"]));
  });

  it("diffuse une fourchette et non le prix exact", () => {
    expect(fourchettePrix(500000)).toEqual({ prixMin: 475000, prixMax: 525000 });
  });
});
