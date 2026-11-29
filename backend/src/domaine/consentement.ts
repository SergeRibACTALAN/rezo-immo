// Formulaire vendeur : le vendeur saisit lui-même ses coordonnées et donne un accord explicite.
import { createHash } from "node:crypto";
import { z } from "zod";
import { VERSION_CONSENTEMENT } from "./parametres";

export const TEXTE_CONSENTEMENT =
  "J'accepte d'être contacté(e) par l'agence au sujet de mon projet de vente, par téléphone et par e-mail. " +
  "Je sais que la personne qui m'a transmis ce lien pourra recevoir une prime de l'agence si la vente se fait. " +
  "Je peux retirer mon accord à tout moment.";

export const schemaFormulaireVendeur = z
  .object({
    codeLien: z.string().min(4).max(32),
    vendeurNom: z.string().trim().min(1).max(120),
    vendeurEmail: z.string().trim().email().max(200).optional(),
    vendeurTelephone: z.string().trim().min(6).max(30).optional(),
    codePostalBien: z.string().regex(/^\d{5}$/, "Code postal à 5 chiffres"),
    typeBien: z.string().max(40).optional(),
    surfaceM2: z.number().int().positive().max(10000).optional(),
    nombrePieces: z.number().int().positive().max(50).optional(),
    delaiVente: z.enum(["MOINS_3_MOIS", "3_A_6_MOIS", "6_A_12_MOIS", "PLUS_12_MOIS"]).optional(),
    profil: z.enum(["STANDARD", "SENIOR", "ETRANGER"]).default("STANDARD"),
    message: z.string().max(2000).optional(),
    consentement: z.literal(true, { message: "L'accord du vendeur est obligatoire." }),
    versionConsentement: z.string(),
  })
  .refine((v) => v.vendeurEmail || v.vendeurTelephone, {
    message: "Un e-mail ou un téléphone est nécessaire pour être recontacté.",
    path: ["vendeurEmail"],
  })
  .refine((v) => v.versionConsentement === VERSION_CONSENTEMENT, {
    message: "Le texte de consentement a changé : merci de recharger la page.",
    path: ["versionConsentement"],
  });

export type FormulaireVendeur = z.infer<typeof schemaFormulaireVendeur>;

/** Empreinte de l'adresse IP : prouve le consentement sans conserver l'adresse en clair. */
export function empreinteIp(ip: string, sel: string): string {
  return createHash("sha256").update(`${sel}:${ip}`).digest("hex");
}

/** Données à effacer quand le vendeur retire son consentement. */
export function anonymiser<T extends Record<string, unknown>>(dossier: T): T {
  return {
    ...dossier,
    vendeurNom: null,
    vendeurEmail: null,
    vendeurTelephone: null,
    adresseBien: null,
    message: null,
  };
}
