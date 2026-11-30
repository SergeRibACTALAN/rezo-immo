import { createHash, randomBytes, randomInt } from "node:crypto";

// Sans 0/O, 1/I/L : lisible et dictable au téléphone.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** Code du lien personnel d'un apporteur, par exemple « K7M2QX ». */
export function genererCodeLien(longueur = 6): string {
  let code = "";
  for (let i = 0; i < longueur; i++) code += ALPHABET[randomInt(ALPHABET.length)];
  return code;
}

/** Jeton secret remis au vendeur pour retirer son consentement. Seule son empreinte est stockée. */
export function genererJetonRetrait(): { jeton: string; empreinte: string } {
  const jeton = randomBytes(24).toString("base64url");
  return { jeton, empreinte: empreinteJeton(jeton) };
}

export function empreinteJeton(jeton: string): string {
  return createHash("sha256").update(jeton).digest("hex");
}

/** Jeton secret à usage unique pour activer un compte ou changer de mot de passe. */
export const genererJetonCompte = genererJetonRetrait;
