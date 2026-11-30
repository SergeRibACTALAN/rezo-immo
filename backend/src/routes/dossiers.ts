// Suivi des dossiers vendeurs par l'agence.
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/db";
import { peutPasser } from "../domaine/dossier";
import { exige } from "../middleware/auth";
import { ErreurMetier } from "../middleware/erreurs";
import { journaliser } from "../services/audit";
import { envoyerSansEchec } from "../services/courriel";
import { modeles } from "../services/modeles";

export const routesDossiers = Router();
routesDossiers.use(exige("ADMIN", "NEGOCIATEUR"));

const ETAPES = ["NOUVEAU", "QUALIFIE", "RENDEZ_VOUS", "MANDAT", "COMPROMIS", "VENDU", "PERDU", "RETIRE"] as const;

routesDossiers.get("/", async (req, res) => {
  const etape = z.enum(ETAPES).optional().parse(req.query.etape || undefined);
  const dossiers = await prisma.recommandation.findMany({
    where: etape ? { etape } : {},
    orderBy: { creeLe: "desc" },
    take: 500,
    select: {
      id: true, etape: true, profil: true, vendeurNom: true, codePostalBien: true, typeBien: true,
      nombrePieces: true, delaiVente: true, vulnerabilitePossible: true, creeLe: true, majLe: true,
      apporteur: { select: { type: true, codeLien: true, utilisateur: { select: { prenom: true, nom: true } } } },
      negociateur: { select: { prenom: true, nom: true } },
    },
  });
  res.json(dossiers);
});

routesDossiers.get("/:id", async (req, res) => {
  const d = await prisma.recommandation.findUnique({
    where: { id: String(req.params.id) },
    omit: { jetonRetraitHash: true, consentementIpHash: true },
    include: {
      apporteur: { select: { type: true, codeLien: true, statut: true, utilisateur: { select: { prenom: true, nom: true } } } },
      negociateur: { select: { id: true, prenom: true, nom: true } },
      contactsConfiance: { orderBy: { creeLe: "asc" } },
      evenements: { orderBy: { creeLe: "desc" }, take: 50, include: { auteur: { select: { prenom: true, nom: true } } } },
    },
  });
  if (!d) throw new ErreurMetier(404, "Dossier introuvable.");
  res.json(d);
});

const schemaMaj = z.object({
  vulnerabilitePossible: z.boolean().optional(),
  estimationIndependante: z.string().trim().max(500).nullable().optional(),
  adresseBien: z.string().trim().max(300).nullable().optional(),
  negociateurId: z.string().nullable().optional(),
}).strict();

routesDossiers.patch("/:id", async (req, res) => {
  const maj = schemaMaj.parse(req.body);
  const d = await prisma.recommandation.findUnique({ where: { id: String(req.params.id) } });
  if (!d) throw new ErreurMetier(404, "Dossier introuvable.");
  if (d.etape === "RETIRE") throw new ErreurMetier(409, "Le vendeur a retiré son consentement : dossier figé.");
  const resultat = await prisma.$transaction(async (tx) => {
    const r = await tx.recommandation.update({ where: { id: d.id }, data: maj, omit: { jetonRetraitHash: true, consentementIpHash: true } });
    // Le journal survit au retrait du consentement : on n'y copie ni l'adresse ni l'estimation, seulement les champs touchés.
    const detail = { champs: Object.keys(maj), ...(maj.vulnerabilitePossible !== undefined ? { vulnerabilitePossible: maj.vulnerabilitePossible } : {}) };
    await journaliser(tx, "DOSSIER_MODIFIE", { recommandationId: d.id, auteurId: req.session!.id, detail });
    return r;
  });
  res.json(resultat);
});

const schemaEtape = z.object({
  cible: z.enum(ETAPES).exclude(["RETIRE"]),
  motifPerte: z.string().trim().max(300).optional(),
});

routesDossiers.post("/:id/etape", async (req, res) => {
  const { cible, motifPerte } = schemaEtape.parse(req.body);
  const d = await prisma.recommandation.findUnique({
    where: { id: String(req.params.id) },
    include: { _count: { select: { contactsConfiance: true } }, apporteur: { include: { utilisateur: { select: { email: true, prenom: true } } } } },
  });
  if (!d) throw new ErreurMetier(404, "Dossier introuvable.");
  const verdict = peutPasser(
    { etape: d.etape, vulnerabilitePossible: d.vulnerabilitePossible, nombreContactsConfiance: d._count.contactsConfiance, estimationIndependante: d.estimationIndependante, motifPerte },
    cible,
  );
  if (!verdict.ok) throw new ErreurMetier(409, verdict.raison);
  await prisma.$transaction(async (tx) => {
    await tx.recommandation.update({ where: { id: d.id }, data: { etape: cible, motifPerte: cible === "PERDU" ? motifPerte : d.motifPerte } });
    await journaliser(tx, "ETAPE_CHANGEE", { recommandationId: d.id, auteurId: req.session!.id, detail: { de: d.etape, vers: cible, ...(motifPerte ? { motifPerte } : {}) } });
  });
  // L'apporteur est prévenu des bonnes nouvelles, s'il a activé son espace.
  if ((cible === "MANDAT" || cible === "VENDU") && d.apporteur.charteAccepteeLe) {
    await envoyerSansEchec({
      a: d.apporteur.utilisateur.email,
      ...modeles.avancementApporteur({ prenom: d.apporteur.utilisateur.prenom, codePostal: d.codePostalBien, etape: cible === "VENDU" ? "VENDU" : "MANDAT_SIGNE" }),
    });
  }
  res.json({ etape: cible });
});

const schemaContact = z.object({
  lien: z.enum(["PROCHE", "NOTAIRE", "MANDATAIRE_JUDICIAIRE"]),
  nom: z.string().trim().min(1).max(120),
  telephone: z.string().trim().max(30).optional(),
  email: z.string().trim().email().max(200).optional(),
});

routesDossiers.post("/:id/contacts-confiance", async (req, res) => {
  const c = schemaContact.parse(req.body);
  const d = await prisma.recommandation.findUnique({ where: { id: String(req.params.id) } });
  if (!d) throw new ErreurMetier(404, "Dossier introuvable.");
  if (d.etape === "RETIRE") throw new ErreurMetier(409, "Le vendeur a retiré son consentement : dossier figé.");
  const contact = await prisma.$transaction(async (tx) => {
    const r = await tx.contactConfiance.create({ data: { ...c, recommandationId: d.id } });
    await journaliser(tx, "CONTACT_CONFIANCE_AJOUTE", { recommandationId: d.id, auteurId: req.session!.id, detail: { lien: c.lien } });
    return r;
  });
  res.status(201).json(contact);
});
