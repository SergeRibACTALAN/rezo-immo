import bcrypt from "bcryptjs";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { creerApp } from "../../app";
import { prisma } from "../../config/db";
import { VERSION_CONSENTEMENT } from "../../domaine/parametres";
import { signer } from "../../middleware/auth";
import { boiteLocale } from "../../services/courriel";
import { creerAgenceCentrale, donneesMandat } from "./aides";

const app = creerApp();
let auth: Record<string, string> = {};

async function viderBase() {
  await prisma.$executeRawUnsafe('TRUNCATE "JetonCompte","Evenement","Prime","Diffusion","Mandat","ContactConfiance","Recommandation","Immeuble","Apporteur","Employeur","Utilisateur","Agence" CASCADE');
  boiteLocale.length = 0;
}

async function apporteur(opts: { type?: string; charte?: boolean } = {}) {
  const e = await request(app).post("/api/apporteurs/employeurs").set(auth).send({ nom: `Syndic ${Math.random()}`, type: "SYNDIC", ...(opts.charte === false ? {} : { charteSigneeLe: "2026-01-15" }) });
  const r = await request(app).post("/api/apporteurs").set(auth).send({ prenom: "Karim", nom: "B", email: `k${Math.random()}@exemple.fr`, type: opts.type ?? "GARDIEN", employeurId: e.body.id });
  return { id: r.body.id as string, codeLien: r.body.codeLien as string, employeurId: e.body.id as string };
}

/** Dossier amené jusqu'à la vente (acte le `acte`). Renvoie l'id du dossier. */
async function vendre(codeLien: string, acte = "2026-11-20", jusqua: "MANDAT" | "VENDU" = "VENDU") {
  await request(app).post("/api/public/recommandations").send({ codeLien, vendeurNom: "V", vendeurTelephone: "0611223344", codePostalBien: "75012", consentement: true, versionConsentement: VERSION_CONSENTEMENT });
  const d = await prisma.recommandation.findFirstOrThrow({ orderBy: { creeLe: "desc" } });
  const etape = (corps: object) => request(app).post(`/api/dossiers/${d.id}/etape`).set(auth).send(corps);
  const avant = (jours: number) => new Date(new Date(acte).getTime() - jours * 86400000).toISOString().slice(0, 10);
  await etape({ cible: "QUALIFIE" });
  await etape({ cible: "RENDEZ_VOUS" });
  expect((await etape(donneesMandat({ signeLe: avant(60) }))).status).toBe(200);
  if (jusqua === "MANDAT") return d.id;
  expect((await etape({ cible: "COMPROMIS", compromis: { compromisLe: avant(30) } })).status).toBe(200);
  const r = await etape({ cible: "VENDU", acte: { acteAuthentiqueLe: acte, prixVente: 495000, honorairesEncaissesTTC: 19800 } });
  expect(r.status).toBe(200);
  return d.id;
}

beforeEach(async () => {
  await viderBase();
  const a = await prisma.utilisateur.create({ data: { email: "agence@exemple.fr", prenom: "Ad", nom: "Min", role: "ADMIN", motDePasse: await bcrypt.hash("x", 4) } });
  auth = { Authorization: `Bearer ${signer({ id: a.id, role: "ADMIN" })}` };
  await creerAgenceCentrale();
});
afterAll(async () => { await viderBase(); await prisma.$disconnect(); });

describe("mandat", () => {
  it("exige les données du mandat et une agence centrale", async () => {
    await prisma.agence.deleteMany();
    const { codeLien } = await apporteur();
    await request(app).post("/api/public/recommandations").send({ codeLien, vendeurNom: "V", vendeurTelephone: "0611223344", codePostalBien: "75012", consentement: true, versionConsentement: VERSION_CONSENTEMENT });
    const d = await prisma.recommandation.findFirstOrThrow();
    for (const cible of ["QUALIFIE", "RENDEZ_VOUS"]) await request(app).post(`/api/dossiers/${d.id}/etape`).set(auth).send({ cible });
    expect((await request(app).post(`/api/dossiers/${d.id}/etape`).set(auth).send({ cible: "MANDAT" })).status).toBe(400);
    expect((await request(app).post(`/api/dossiers/${d.id}/etape`).set(auth).send(donneesMandat())).status).toBe(409);
  });

  it("crée la prime en attente à la signature du mandat, refuse un numéro de mandat en double", async () => {
    const { codeLien } = await apporteur();
    await vendre(codeLien, undefined, "MANDAT");
    const p = await prisma.prime.findFirstOrThrow();
    expect(p.etat).toBe("EN_ATTENTE");
    expect(p.montant).toBe(1000);
    const m = await prisma.mandat.findFirstOrThrow();
    await request(app).post("/api/public/recommandations").send({ codeLien, vendeurNom: "W", vendeurTelephone: "0611223344", codePostalBien: "75011", consentement: true, versionConsentement: VERSION_CONSENTEMENT });
    const d2 = await prisma.recommandation.findFirstOrThrow({ orderBy: { creeLe: "desc" } });
    for (const cible of ["QUALIFIE", "RENDEZ_VOUS"]) await request(app).post(`/api/dossiers/${d2.id}/etape`).set(auth).send({ cible });
    expect((await request(app).post(`/api/dossiers/${d2.id}/etape`).set(auth).send(donneesMandat({ numeroMandat: m.numeroMandat }))).status).toBe(409);
  });

  it("annule la prime si le dossier est perdu après le mandat", async () => {
    const { codeLien } = await apporteur();
    const id = await vendre(codeLien, undefined, "MANDAT");
    await request(app).post(`/api/dossiers/${id}/etape`).set(auth).send({ cible: "PERDU", motifPerte: "Mandat résilié" });
    const p = await prisma.prime.findFirstOrThrow();
    expect(p.etat).toBe("ANNULEE");
    expect(p.motifAnnulation).toContain("Mandat résilié");
  });

  it("refuse un acte antérieur au compromis", async () => {
    const { codeLien } = await apporteur();
    const id = await vendre(codeLien, "2026-11-20", "MANDAT"); // mandat signé le 21/09
    await request(app).post(`/api/dossiers/${id}/etape`).set(auth).send({ cible: "COMPROMIS", compromis: { compromisLe: "2026-10-15" } });
    const r = await request(app).post(`/api/dossiers/${id}/etape`).set(auth).send({ cible: "VENDU", acte: { acteAuthentiqueLe: "2026-10-10", prixVente: 495000, honorairesEncaissesTTC: 19800 } });
    expect(r.status).toBe(400);
  });
});

describe("prime à l'acte", () => {
  it("devient due à la vente", async () => {
    const { codeLien } = await apporteur();
    await vendre(codeLien);
    const p = await prisma.prime.findFirstOrThrow();
    expect(p.etat).toBe("DUE");
    expect(p.dueLe?.toISOString().slice(0, 10)).toBe("2026-11-20");
  });

  it("reste bloquée sans charte employeur, puis se débloque quand la charte est signée", async () => {
    const { codeLien, employeurId } = await apporteur({ charte: false });
    await vendre(codeLien);
    expect((await prisma.prime.findFirstOrThrow()).etat).toBe("BLOQUEE");
    await request(app).patch(`/api/apporteurs/employeurs/${employeurId}`).set(auth).send({ charteSigneeLe: "2026-11-25" });
    expect((await prisma.prime.findFirstOrThrow()).etat).toBe("DUE");
  });

  it("bloque la 3e prime de l'année d'un apporteur occasionnel, débloquée s'il devient agent commercial", async () => {
    const { id, codeLien } = await apporteur();
    await vendre(codeLien, "2026-11-01");
    await vendre(codeLien, "2026-11-02");
    await vendre(codeLien, "2026-11-03");
    const etats = (await prisma.prime.findMany({ orderBy: { mandat: { acteAuthentiqueLe: "asc" } } })).map((p) => p.etat);
    expect(etats).toEqual(["DUE", "DUE", "BLOQUEE"]);
    expect((await request(app).patch(`/api/apporteurs/${id}`).set(auth).send({ statut: "AGENT_COMMERCIAL" })).status).toBe(400);
    const r = await request(app).patch(`/api/apporteurs/${id}`).set(auth).send({ statut: "AGENT_COMMERCIAL", siret: "12345678901234", numeroRsac: "RSAC 123 456", attestationHabilitationLe: "2026-11-25" });
    expect(r.status).toBe(200);
    expect((await prisma.prime.findMany()).every((p) => p.etat === "DUE")).toBe(true);
  });

  it("le plafond est compté par année civile de l'acte", async () => {
    const { codeLien } = await apporteur({ type: "VOISIN" });
    await vendre(codeLien, "2025-12-20");
    await vendre(codeLien, "2025-12-21");
    await vendre(codeLien, "2026-01-05");
    expect((await prisma.prime.findMany()).map((p) => p.etat).sort()).toEqual(["DUE", "DUE", "DUE"]);
  });
});

describe("paiement et export", () => {
  it("refuse de payer sans régime social, paie, prévient l'apporteur et exporte", async () => {
    const { codeLien } = await apporteur();
    await vendre(codeLien);
    const p = await prisma.prime.findFirstOrThrow();
    expect((await request(app).post(`/api/primes/${p.id}/payer`).set(auth).send({ payeeLe: "2026-11-28" })).status).toBe(409);
    await request(app).patch(`/api/primes/${p.id}`).set(auth).send({ regimeSocial: "SALARIE_TIERS_COTISATIONS" });
    expect((await request(app).post(`/api/primes/${p.id}/payer`).set(auth).send({ payeeLe: "2026-11-10" })).status).toBe(400);
    boiteLocale.length = 0;
    expect((await request(app).post(`/api/primes/${p.id}/payer`).set(auth).send({ payeeLe: "2026-11-28" })).status).toBe(200);
    expect(boiteLocale[0].sujet).toContain("versée");
    expect((await request(app).patch(`/api/primes/${p.id}`).set(auth).send({ montant: 5 })).status).toBe(409);

    const csv = await request(app).get("/api/primes/export?annee=2026").set(auth);
    expect(csv.headers["content-type"]).toContain("text/csv");
    const lignes = csv.text.replace(/^﻿/, "").trim().split("\r\n");
    expect(lignes).toHaveLength(2);
    expect(lignes[1]).toContain("2026-11-28");
    expect(lignes[1]).toContain(";1000;");
    expect((await request(app).get("/api/primes/export?annee=2025").set(auth)).text.trim().split("\r\n")).toHaveLength(1);
  });

  it("neutralise une formule dans l'export", async () => {
    const { codeLien } = await apporteur();
    await vendre(codeLien);
    await prisma.utilisateur.updateMany({ where: { role: "APPORTEUR" }, data: { prenom: "=HYPERLINK(\"x\")" } });
    const p = await prisma.prime.findFirstOrThrow();
    await request(app).patch(`/api/primes/${p.id}`).set(auth).send({ regimeSocial: "NON_SALARIE" });
    await request(app).post(`/api/primes/${p.id}/payer`).set(auth).send({ payeeLe: "2026-11-28" });
    const csv = await request(app).get("/api/primes/export?annee=2026").set(auth);
    expect(csv.text).not.toMatch(/;=HYPERLINK/);
  });

  it("réservé à l'administrateur", async () => {
    const n = await prisma.utilisateur.create({ data: { email: "nego@exemple.fr", prenom: "N", nom: "G", role: "NEGOCIATEUR", motDePasse: "x" } });
    expect((await request(app).get("/api/primes").set({ Authorization: `Bearer ${signer({ id: n.id, role: "NEGOCIATEUR" })}` })).status).toBe(403);
  });

  it("l'apporteur voit sa prime dans son espace", async () => {
    const { id, codeLien } = await apporteur();
    await vendre(codeLien);
    const a = await prisma.apporteur.findUniqueOrThrow({ where: { id } });
    const r = await request(app).get("/api/espace/primes").set({ Authorization: `Bearer ${signer({ id: a.utilisateurId, role: "APPORTEUR" })}` });
    expect(r.body).toHaveLength(1);
    expect(r.body[0]).toMatchObject({ etat: "DUE", montant: 1000, codePostal: "75012" });
  });
});

describe("agence centrale", () => {
  it("une seule agence centrale, carte T unique", async () => {
    const r = await request(app).post("/api/agences").set(auth).send({ nom: "Autre", type: "CENTRALE", numeroCarteT: "CPI 7501 2026 000 999", cciDelivrance: "CCI", garantieFinanciere: "Galian" });
    expect(r.status).toBe(409);
  });
});
