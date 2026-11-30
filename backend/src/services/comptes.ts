import type { Prisma } from "@prisma/client";
import { prisma } from "../config/db";
import { empreinteJeton, genererJetonCompte } from "../domaine/codes";

type Client = Prisma.TransactionClient | typeof prisma;

const DUREES = { ACTIVATION: 7 * 24 * 3600 * 1000, REINITIALISATION: 3600 * 1000 } as const;

/** Crée un jeton à usage unique et invalide les précédents du même type. Renvoie le jeton en clair (à envoyer, jamais stocké). */
export async function creerJetonCompte(client: Client, utilisateurId: string, type: keyof typeof DUREES): Promise<string> {
  await client.jetonCompte.updateMany({ where: { utilisateurId, type, utiliseLe: null }, data: { utiliseLe: new Date() } });
  const { jeton, empreinte } = genererJetonCompte();
  await client.jetonCompte.create({ data: { utilisateurId, type, empreinte, expireLe: new Date(Date.now() + DUREES[type]) } });
  return jeton;
}

/** Retrouve un jeton valide (non utilisé, non expiré). */
export async function lireJetonValide(jeton: string, type: keyof typeof DUREES) {
  const j = await prisma.jetonCompte.findUnique({
    where: { empreinte: empreinteJeton(jeton) },
    include: { utilisateur: { include: { apporteur: true } } },
  });
  if (!j || j.type !== type || j.utiliseLe || j.expireLe < new Date() || !j.utilisateur.actif) return null;
  return j;
}

export async function destinatairesAgence(): Promise<string[]> {
  const u = await prisma.utilisateur.findMany({ where: { actif: true, role: { in: ["ADMIN", "NEGOCIATEUR"] } }, select: { email: true } });
  return u.map((x) => x.email);
}
