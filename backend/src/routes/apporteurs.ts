// Gestion des apporteurs par l'agence : création avec invitation, validation des inscriptions libres, rattachement à l'employeur.
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/db";
import { genererCodeLien } from "../domaine/codes";
import { exige } from "../middleware/auth";
import { ErreurMetier } from "../middleware/erreurs";
import { creerJetonCompte } from "../services/comptes";
import { envoyerSansEchec } from "../services/courriel";
import { modeles } from "../services/modeles";
import { evaluerPrime } from "../services/primes";

export const routesApporteurs = Router();
routesApporteurs.use(exige("ADMIN", "NEGOCIATEUR"));

routesApporteurs.get("/", async (_req, res) => {
  const liste = await prisma.apporteur.findMany({
    orderBy: { creeLe: "desc" },
    include: {
      utilisateur: { select: { prenom: true, nom: true, email: true } },
      employeur: { select: { nom: true, type: true, charteSigneeLe: true } },
      _count: { select: { recommandations: true } },
    },
  });
  res.json(liste);
});

const schemaApporteur = z.object({
  prenom: z.string().trim().min(1).max(80),
  nom: z.string().trim().min(1).max(80),
  email: z.string().trim().toLowerCase().email(),
  telephone: z.string().trim().max(30).optional(),
  type: z.enum(["GARDIEN", "VOISIN", "PRESCRIPTEUR"]),
  employeurId: z.string().optional(),
});

routesApporteurs.post("/", exige("ADMIN"), async (req, res) => {
  const a = schemaApporteur.parse(req.body);
  if (await prisma.utilisateur.findUnique({ where: { email: a.email } })) {
    throw new ErreurMetier(409, "Un compte existe déjà avec cet e-mail.");
  }
  if (a.employeurId) {
    const e = await prisma.employeur.findUnique({ where: { id: a.employeurId } });
    if (!e) throw new ErreurMetier(400, "Employeur inconnu.");
    if (e.type === "BAILLEUR_SOCIAL") throw new ErreurMetier(400, "Les gardiens des bailleurs sociaux sont exclus au lancement.");
  }
  // Mot de passe aléatoire inutilisable : l'apporteur choisit le sien en activant son espace.
  const motDePasse = await bcrypt.hash(randomBytes(32).toString("hex"), 10);
  let codeLien = genererCodeLien();
  while (await prisma.apporteur.findUnique({ where: { codeLien } })) codeLien = genererCodeLien();
  const cree = await prisma.utilisateur.create({
    data: {
      email: a.email, prenom: a.prenom, nom: a.nom, role: "APPORTEUR", motDePasse,
      apporteur: { create: { type: a.type, telephone: a.telephone, employeurId: a.employeurId, codeLien, valideLe: new Date() } },
    },
    include: { apporteur: true },
  });
  const jeton = await creerJetonCompte(prisma, cree.id, "ACTIVATION");
  await envoyerSansEchec({ a: cree.email, ...modeles.invitationApporteur({ prenom: cree.prenom, jeton }) });
  res.status(201).json({ id: cree.apporteur!.id, codeLien });
});

const schemaMajApporteur = z.object({
  actif: z.boolean().optional(),
  employeurId: z.string().nullable().optional(),
  statut: z.enum(["OCCASIONNEL", "AGENT_COMMERCIAL"]).optional(),
  siret: z.string().trim().regex(/^\d{14}$/, "SIRET à 14 chiffres").nullable().optional(),
  numeroRsac: z.string().trim().max(40).nullable().optional(),
  attestationHabilitationLe: z.coerce.date().nullable().optional(),
}).strict();

/** Réévalue les primes bloquées d'apporteurs, par ordre d'acte (le plafond annuel en dépend). */
async function reevaluerPrimesBloquees(apporteurIds: string[]) {
  const primes = await prisma.prime.findMany({ where: { apporteurId: { in: apporteurIds }, etat: "BLOQUEE" }, orderBy: { mandat: { acteAuthentiqueLe: "asc" } } });
  await prisma.$transaction(async (tx) => { for (const p of primes) await evaluerPrime(tx, p.id); });
}

routesApporteurs.patch("/:id", exige("ADMIN"), async (req, res) => {
  const maj = schemaMajApporteur.parse(req.body);
  const a = await prisma.apporteur.findUnique({ where: { id: String(req.params.id) } });
  if (!a) throw new ErreurMetier(404, "Apporteur introuvable.");
  const employeurId = maj.employeurId === undefined ? a.employeurId : maj.employeurId;
  const statut = maj.statut ?? a.statut;
  if (statut === "AGENT_COMMERCIAL") {
    const siret = maj.siret === undefined ? a.siret : maj.siret;
    const rsac = maj.numeroRsac === undefined ? a.numeroRsac : maj.numeroRsac;
    const attestation = maj.attestationHabilitationLe === undefined ? a.attestationHabilitationLe : maj.attestationHabilitationLe;
    if (!siret || !rsac || !attestation) throw new ErreurMetier(400, "Un agent commercial doit avoir un SIRET, un numéro RSAC et une date d'attestation d'habilitation.");
  }
  if (employeurId) {
    const e = await prisma.employeur.findUnique({ where: { id: employeurId } });
    if (!e) throw new ErreurMetier(400, "Employeur inconnu.");
    if (e.type === "BAILLEUR_SOCIAL") throw new ErreurMetier(400, "Les gardiens des bailleurs sociaux sont exclus au lancement.");
  }
  // La première activation d'une inscription libre vaut validation par l'agence.
  const valideLe = maj.actif && !a.valideLe ? new Date() : undefined;
  const r = await prisma.apporteur.update({ where: { id: a.id }, data: { ...maj, ...(valideLe ? { valideLe } : {}) } });
  // Un changement de statut ou d'employeur peut débloquer des primes.
  if (maj.statut !== undefined || maj.employeurId !== undefined) await reevaluerPrimesBloquees([a.id]);
  res.json({ actif: r.actif, employeurId: r.employeurId, statut: r.statut });
});

routesApporteurs.post("/:id/invitation", exige("ADMIN"), async (req, res) => {
  const a = await prisma.apporteur.findUnique({ where: { id: String(req.params.id) }, include: { utilisateur: true } });
  if (!a) throw new ErreurMetier(404, "Apporteur introuvable.");
  if (a.charteAccepteeLe) throw new ErreurMetier(409, "Cet apporteur a déjà activé son espace.");
  const jeton = await creerJetonCompte(prisma, a.utilisateurId, "ACTIVATION");
  await envoyerSansEchec({ a: a.utilisateur.email, ...modeles.invitationApporteur({ prenom: a.utilisateur.prenom, jeton }) });
  res.json({ envoye: true });
});

routesApporteurs.get("/employeurs", async (_req, res) => {
  res.json(await prisma.employeur.findMany({ orderBy: { nom: "asc" } }));
});

const schemaEmployeur = z.object({
  nom: z.string().trim().min(1).max(120),
  type: z.enum(["SYNDIC", "BAILLEUR_PRIVE", "BAILLEUR_SOCIAL"]),
  charteSigneeLe: z.coerce.date().optional(),
});

routesApporteurs.post("/employeurs", exige("ADMIN"), async (req, res) => {
  const e = schemaEmployeur.parse(req.body);
  res.status(201).json(await prisma.employeur.create({ data: e }));
});

routesApporteurs.patch("/employeurs/:id", exige("ADMIN"), async (req, res) => {
  const maj = z.object({ charteSigneeLe: z.coerce.date().nullable() }).strict().parse(req.body);
  const e = await prisma.employeur.update({ where: { id: String(req.params.id) }, data: maj, include: { apporteurs: { select: { id: true } } } }).catch(() => null);
  if (!e) throw new ErreurMetier(404, "Employeur introuvable.");
  // La signature de la charte débloque les primes des gardiens de cet employeur.
  await reevaluerPrimesBloquees(e.apporteurs.map((a) => a.id));
  res.json({ id: e.id, charteSigneeLe: e.charteSigneeLe });
});
