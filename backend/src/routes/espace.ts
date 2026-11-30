// Espace de l'apporteur connecté : son lien, ses recommandations, ses primes, son profil.
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/db";
import { etapePourApporteur } from "../domaine/etapesApporteur";
import { exige } from "../middleware/auth";
import { ErreurMetier } from "../middleware/erreurs";

export const routesEspace = Router();
routesEspace.use(exige("APPORTEUR"));

async function apporteurConnecte(utilisateurId: string) {
  const a = await prisma.apporteur.findUnique({ where: { utilisateurId } });
  if (!a) throw new ErreurMetier(403, "Aucun profil apporteur pour ce compte.");
  return a;
}

routesEspace.get("/moi", async (req, res) => {
  const a = await prisma.apporteur.findUnique({
    where: { utilisateurId: req.session!.id },
    include: { utilisateur: { select: { prenom: true, nom: true, email: true } }, employeur: { select: { nom: true, charteSigneeLe: true } } },
  });
  if (!a) throw new ErreurMetier(403, "Aucun profil apporteur pour ce compte.");
  res.json({
    prenom: a.utilisateur.prenom, nom: a.utilisateur.nom, email: a.utilisateur.email, telephone: a.telephone,
    type: a.type, statut: a.statut, actif: a.actif,
    // Le lien n'est montré qu'une fois l'apporteur validé par l'agence.
    codeLien: a.actif ? a.codeLien : null,
    employeur: a.employeur ? { nom: a.employeur.nom, charteSignee: Boolean(a.employeur.charteSigneeLe) } : null,
    employeurDeclare: a.employeurDeclare, charteAccepteeLe: a.charteAccepteeLe,
  });
});

routesEspace.get("/recommandations", async (req, res) => {
  const a = await apporteurConnecte(req.session!.id);
  const liste = await prisma.recommandation.findMany({
    where: { apporteurId: a.id },
    orderBy: { creeLe: "desc" },
    select: { id: true, creeLe: true, codePostalBien: true, typeBien: true, nombrePieces: true, etape: true },
  });
  // Ni coordonnées du vendeur ni détail du travail de l'agence : seulement l'avancement simplifié.
  res.json(liste.map(({ etape, ...r }) => ({ ...r, avancement: etapePourApporteur(etape) })));
});

routesEspace.get("/primes", async (req, res) => {
  const a = await apporteurConnecte(req.session!.id);
  const primes = await prisma.prime.findMany({
    where: { apporteurId: a.id },
    orderBy: { creeLe: "desc" },
    select: { id: true, cote: true, montant: true, etat: true, motifBlocage: true, dueLe: true, payeeLe: true, mandat: { select: { recommandation: { select: { codePostalBien: true } } } } },
  });
  res.json(primes.map(({ mandat, ...p }) => ({ ...p, codePostal: mandat.recommandation.codePostalBien })));
});

const schemaProfil = z.object({
  telephone: z.string().trim().max(30).nullable().optional(),
  employeurDeclare: z.string().trim().max(160).nullable().optional(),
}).strict();

routesEspace.patch("/profil", async (req, res) => {
  const maj = schemaProfil.parse(req.body);
  const a = await apporteurConnecte(req.session!.id);
  await prisma.apporteur.update({ where: { id: a.id }, data: maj });
  res.json({ ok: true });
});
