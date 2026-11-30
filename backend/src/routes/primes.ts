// Suivi des primes par l'agence : régime social, paiement, réévaluation, annulation, export comptable.
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/db";
import { peutPayer } from "../domaine/primes";
import { exige } from "../middleware/auth";
import { ErreurMetier } from "../middleware/erreurs";
import { envoyerSansEchec } from "../services/courriel";
import { modeles } from "../services/modeles";
import { evaluerPrime } from "../services/primes";

export const routesPrimes = Router();
routesPrimes.use(exige("ADMIN"));

const inclusion = {
  apporteur: { select: { id: true, type: true, statut: true, siret: true, utilisateur: { select: { prenom: true, nom: true, email: true } }, employeur: { select: { nom: true } } } },
  mandat: { select: { numeroMandat: true, acteAuthentiqueLe: true, recommandationId: true, recommandation: { select: { codePostalBien: true } } } },
} as const;

routesPrimes.get("/", async (req, res) => {
  const etat = z.enum(["EN_ATTENTE", "DUE", "BLOQUEE", "PAYEE", "ANNULEE"]).optional().parse(req.query.etat || undefined);
  res.json(await prisma.prime.findMany({ where: etat ? { etat } : {}, orderBy: { creeLe: "desc" }, include: inclusion, take: 1000 }));
});

const schemaMaj = z.object({
  regimeSocial: z.enum(["A_DETERMINER", "NON_SALARIE", "SALARIE_TIERS_COTISATIONS", "CONTRIBUTION_LIBERATOIRE"]).optional(),
  montant: z.number().int().min(0).max(100_000).optional(),
}).strict();

routesPrimes.patch("/:id", async (req, res) => {
  const maj = schemaMaj.parse(req.body);
  const p = await prisma.prime.findUnique({ where: { id: String(req.params.id) } });
  if (!p) throw new ErreurMetier(404, "Prime introuvable.");
  if (p.etat === "PAYEE" || p.etat === "ANNULEE") throw new ErreurMetier(409, "Une prime payée ou annulée ne se modifie plus.");
  res.json(await prisma.prime.update({ where: { id: p.id }, data: maj, include: inclusion }));
});

routesPrimes.post("/:id/payer", async (req, res) => {
  const { payeeLe } = z.object({ payeeLe: z.coerce.date() }).parse(req.body);
  const p = await prisma.prime.findUnique({ where: { id: String(req.params.id) }, include: { apporteur: { include: { utilisateur: true } }, mandat: { include: { recommandation: true } } } });
  if (!p) throw new ErreurMetier(404, "Prime introuvable.");
  const verdict = peutPayer(p.etat, p.regimeSocial);
  if (!verdict.ok) throw new ErreurMetier(409, verdict.raison);
  if (p.dueLe && payeeLe < p.dueLe) throw new ErreurMetier(400, "Le paiement ne peut pas précéder l'acte authentique.");
  const r = await prisma.prime.update({ where: { id: p.id }, data: { etat: "PAYEE", payeeLe }, include: inclusion });
  await envoyerSansEchec({ a: p.apporteur.utilisateur.email, ...modeles.primePayee({ prenom: p.apporteur.utilisateur.prenom, montant: p.montant, codePostal: p.mandat.recommandation.codePostalBien }) });
  res.json(r);
});

routesPrimes.post("/:id/reevaluer", async (req, res) => {
  const p = await prisma.prime.findUnique({ where: { id: String(req.params.id) } });
  if (!p) throw new ErreurMetier(404, "Prime introuvable.");
  await prisma.$transaction((tx) => evaluerPrime(tx, p.id));
  res.json(await prisma.prime.findUniqueOrThrow({ where: { id: p.id }, include: inclusion }));
});

routesPrimes.post("/:id/annuler", async (req, res) => {
  const { motif } = z.object({ motif: z.string().trim().min(3).max(300) }).parse(req.body);
  const p = await prisma.prime.findUnique({ where: { id: String(req.params.id) } });
  if (!p) throw new ErreurMetier(404, "Prime introuvable.");
  if (p.etat === "PAYEE") throw new ErreurMetier(409, "Une prime payée ne s'annule pas ici : régularisez en comptabilité.");
  res.json(await prisma.prime.update({ where: { id: p.id }, data: { etat: "ANNULEE", annuleeLe: new Date(), motifAnnulation: motif }, include: inclusion }));
});

// ─── Export comptable ────────────────────────────────────

const LIBELLES_REGIME: Record<string, string> = {
  A_DETERMINER: "À déterminer", NON_SALARIE: "Non salarié", SALARIE_TIERS_COTISATIONS: "Salarié d'un tiers, cotisations", CONTRIBUTION_LIBERATOIRE: "Contribution libératoire",
};

function cellule(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  // Neutralise les formules (=, +, -, @) et protège les séparateurs.
  const sur = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[;"\n]/.test(sur) ? `"${sur.replace(/"/g, '""')}"` : sur;
}
const jour = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

routesPrimes.get("/export", async (req, res) => {
  const annee = z.coerce.number().int().min(2020).max(2100).parse(req.query.annee);
  const primes = await prisma.prime.findMany({
    where: { etat: "PAYEE", payeeLe: { gte: new Date(annee, 0, 1), lt: new Date(annee + 1, 0, 1) } },
    orderBy: { payeeLe: "asc" },
    include: inclusion,
  });
  const entete = ["Date de paiement", "Apporteur", "E-mail", "Type", "Statut", "SIRET", "Employeur", "N° de mandat", "Code postal", "Date de l'acte", "Côté", "Montant (EUR)", "Régime social"];
  const lignes = primes.map((p) => [
    jour(p.payeeLe), `${p.apporteur.utilisateur.prenom} ${p.apporteur.utilisateur.nom}`, p.apporteur.utilisateur.email, p.apporteur.type,
    p.apporteur.statut, p.apporteur.siret, p.apporteur.employeur?.nom, p.mandat.numeroMandat, p.mandat.recommandation.codePostalBien,
    jour(p.mandat.acteAuthentiqueLe), p.cote === "VENDEUR" ? "Vendeur" : "Acquéreur", p.montant, LIBELLES_REGIME[p.regimeSocial],
  ].map(cellule).join(";"));
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="primes-payees-${annee}.csv"`);
  res.send("﻿" + [entete.join(";"), ...lignes].join("\r\n") + "\r\n");
});
