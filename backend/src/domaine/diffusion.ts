// Diffusion d'un bien au réseau : aucune donnée personnelle du vendeur.

export interface BienADiffuser {
  quartier: string;
  codePostal: string;
  typeBien: string;
  surfaceM2: number;
  nombrePieces: number;
  prixAffiche: number;
  description: string;
}

const MOTIFS_INTERDITS: { motif: RegExp; libelle: string }[] = [
  { motif: /[\w.+-]+@[\w-]+\.[\w.]+/, libelle: "adresse e-mail" },
  { motif: /(?:\+33|0)\s*[1-9](?:[\s.-]*\d{2}){4}/, libelle: "numéro de téléphone" },
  { motif: /\b\d{1,4}\s*(bis|ter)?\s*,?\s*(rue|avenue|av\.|boulevard|bd|place|impasse|allée|quai|villa|passage)\b/i, libelle: "adresse précise" },
  { motif: /\b(M\.|Mme|Mlle|Monsieur|Madame)\s+[A-ZÉÈ][a-zéèêëàâîïôöûüç-]+/, libelle: "nom de personne" },
];

/** Vérifie que la description ne contient pas de donnée personnelle évidente. */
export function controlerDescription(description: string): string[] {
  return MOTIFS_INTERDITS.filter((m) => m.motif.test(description)).map((m) => m.libelle);
}

/** Fourchette de prix diffusée (± 5 %, arrondie à 5 000 €) pour ne pas exposer le prix exact. */
export function fourchettePrix(prix: number): { prixMin: number; prixMax: number } {
  const arrondi = (v: number) => Math.round(v / 5000) * 5000;
  return { prixMin: arrondi(prix * 0.95), prixMax: arrondi(prix * 1.05) };
}
