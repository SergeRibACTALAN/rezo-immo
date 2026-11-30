import bcrypt from "bcryptjs";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { creerApp } from "../../app";
import { prisma } from "../../config/db";
import { signer } from "../../middleware/auth";
import { creerAgenceCentrale, donneesMandat } from "./aides";
import { VERSION_CONSENTEMENT } from "../../domaine/parametres";

const app = creerApp();
let jetonAdmin = "";

async function viderBase() {
  await prisma.$executeRawUnsafe(
    'TRUNCATE "JetonCompte","Evenement","Prime","Diffusion","Mandat","ContactConfiance","Recommandation","Immeuble","Apporteur","Employeur","Utilisateur","Agence" CASCADE',
  );
}

async function creerApporteur(type = "GARDIEN", employeurId?: string) {
  const r = await request(app).post("/api/apporteurs").set("Authorization", `Bearer ${jetonAdmin}`)
    .send({ prenom: "Karim", nom: "Benali", email: `karim${Math.random()}@exemple.fr`, type, employeurId });
  expect(r.status).toBe(201);
  return r.body.codeLien as string;
}

function formulaire(codeLien: string, extra: Record<string, unknown> = {}) {
  return { codeLien, vendeurNom: "Mme Durand", vendeurTelephone: "06 11 22 33 44", codePostalBien: "75012", consentement: true, versionConsentement: VERSION_CONSENTEMENT, ...extra };
}

beforeAll(async () => { await viderBase(); });
afterAll(async () => { await viderBase(); await prisma.$disconnect(); });

beforeEach(async () => {
  await viderBase();
  const admin = await prisma.utilisateur.create({ data: { email: "admin@exemple.fr", prenom: "Ad", nom: "Min", role: "ADMIN", motDePasse: await bcrypt.hash("motdepasse-solide", 4) } });
  // Jeton signé directement : la connexion est testée à part (le limiteur bloquerait des connexions répétées).
  jetonAdmin = signer({ id: admin.id, role: "ADMIN" });
  await creerAgenceCentrale();
});

describe("connexion", () => {
  it("accepte le bon mot de passe", async () => {
    const r = await request(app).post("/api/auth/connexion").send({ email: "admin@exemple.fr", motDePasse: "motdepasse-solide" });
    expect(r.status).toBe(200);
    expect(r.body.jeton).toBeTruthy();
  });
  it("refuse un mauvais mot de passe", async () => {
    const r = await request(app).post("/api/auth/connexion").send({ email: "admin@exemple.fr", motDePasse: "faux" });
    expect(r.status).toBe(401);
  });
  it("protège le suivi des dossiers", async () => {
    expect((await request(app).get("/api/dossiers")).status).toBe(401);
  });
});

describe("parcours du vendeur", () => {
  it("affiche seulement le prénom et le rôle de l'apporteur", async () => {
    const code = await creerApporteur();
    const r = await request(app).get(`/api/public/lien/${code.toLowerCase()}`);
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ prenom: "Karim", type: "gardien" });
  });

  it("refuse un lien inconnu ou désactivé", async () => {
    expect((await request(app).get("/api/public/lien/ZZZZZZ")).status).toBe(404);
  });

  it("crée le dossier avec la preuve du consentement, sans IP en clair", async () => {
    const code = await creerApporteur();
    const r = await request(app).post("/api/public/recommandations").send(formulaire(code));
    expect(r.status).toBe(201);
    expect(r.body.jetonRetrait).toBeTruthy();
    const d = await prisma.recommandation.findFirstOrThrow();
    expect(d.consentementVersion).toBe(VERSION_CONSENTEMENT);
    expect(d.consentementIpHash).toHaveLength(64);
    expect(d.jetonRetraitHash).not.toBe(r.body.jetonRetrait);
    expect(await prisma.evenement.count({ where: { type: "DOSSIER_CREE_PAR_VENDEUR" } })).toBe(1);
  });

  it("refuse sans consentement", async () => {
    const code = await creerApporteur();
    const r = await request(app).post("/api/public/recommandations").send(formulaire(code, { consentement: false }));
    expect(r.status).toBe(400);
  });

  it("signale par précaution un vendeur senior", async () => {
    const code = await creerApporteur();
    await request(app).post("/api/public/recommandations").send(formulaire(code, { profil: "SENIOR" }));
    expect((await prisma.recommandation.findFirstOrThrow()).vulnerabilitePossible).toBe(true);
  });

  it("efface les données quand le vendeur retire son consentement", async () => {
    const code = await creerApporteur();
    const { body } = await request(app).post("/api/public/recommandations").send(formulaire(code));
    const r = await request(app).post(`/api/public/retrait/${body.jetonRetrait}`);
    expect(r.status).toBe(200);
    const d = await prisma.recommandation.findFirstOrThrow();
    expect(d.etape).toBe("RETIRE");
    expect(d.vendeurNom).toBeNull();
    expect(d.vendeurTelephone).toBeNull();
    expect(d.consentementRetireLe).not.toBeNull();
  });
});

describe("suivi par l'agence", () => {
  async function dossierAuRendezVous(profil = "STANDARD") {
    const code = await creerApporteur();
    await request(app).post("/api/public/recommandations").send(formulaire(code, { profil }));
    const d = await prisma.recommandation.findFirstOrThrow();
    const auth = { Authorization: `Bearer ${jetonAdmin}` };
    for (const cible of ["QUALIFIE", "RENDEZ_VOUS"]) {
      expect((await request(app).post(`/api/dossiers/${d.id}/etape`).set(auth).send({ cible })).status).toBe(200);
    }
    return { id: d.id, auth };
  }

  it("liste les dossiers sans exposer les empreintes", async () => {
    const { id, auth } = await dossierAuRendezVous();
    const liste = await request(app).get("/api/dossiers").set(auth);
    expect(liste.body).toHaveLength(1);
    const detail = await request(app).get(`/api/dossiers/${id}`).set(auth);
    expect(detail.body.jetonRetraitHash).toBeUndefined();
    expect(detail.body.consentementIpHash).toBeUndefined();
    expect(detail.body.evenements.length).toBeGreaterThanOrEqual(3);
  });

  it("refuse de sauter des étapes", async () => {
    const code = await creerApporteur();
    await request(app).post("/api/public/recommandations").send(formulaire(code));
    const d = await prisma.recommandation.findFirstOrThrow();
    const r = await request(app).post(`/api/dossiers/${d.id}/etape`).set("Authorization", `Bearer ${jetonAdmin}`).send({ cible: "MANDAT" });
    expect(r.status).toBe(409);
  });

  it("bloque le mandat d'un senior tant qu'il n'est pas accompagné", async () => {
    const { id, auth } = await dossierAuRendezVous("SENIOR");
    expect((await request(app).post(`/api/dossiers/${id}/etape`).set(auth).send(donneesMandat())).status).toBe(409);
    await request(app).post(`/api/dossiers/${id}/contacts-confiance`).set(auth).send({ lien: "PROCHE", nom: "Paul Durand" });
    await request(app).patch(`/api/dossiers/${id}`).set(auth).send({ estimationIndependante: "Estimation notaire : 480 000 €" });
    expect((await request(app).post(`/api/dossiers/${id}/etape`).set(auth).send(donneesMandat())).status).toBe(200);
  });

  it("refuse le retrait en ligne une fois le mandat signé", async () => {
    const code = await creerApporteur();
    const { body } = await request(app).post("/api/public/recommandations").send(formulaire(code));
    const d = await prisma.recommandation.findFirstOrThrow();
    const auth = { Authorization: `Bearer ${jetonAdmin}` };
    for (const cible of ["QUALIFIE", "RENDEZ_VOUS"]) await request(app).post(`/api/dossiers/${d.id}/etape`).set(auth).send({ cible });
    expect((await request(app).post(`/api/dossiers/${d.id}/etape`).set(auth).send(donneesMandat())).status).toBe(200);
    const r = await request(app).post(`/api/public/retrait/${body.jetonRetrait}`);
    expect(r.status).toBe(409);
    expect((await prisma.recommandation.findFirstOrThrow()).vendeurNom).toBe("Mme Durand");
  });

  it("le journal garde la levée de vigilance mais pas l'adresse", async () => {
    const { id, auth } = await dossierAuRendezVous("SENIOR");
    await request(app).patch(`/api/dossiers/${id}`).set(auth).send({ vulnerabilitePossible: false, adresseBien: "12 rue Secrète" });
    const ev = await prisma.evenement.findFirstOrThrow({ where: { type: "DOSSIER_MODIFIE" } });
    expect(JSON.stringify(ev.detail)).not.toContain("Secrète");
    expect(ev.detail).toMatchObject({ vulnerabilitePossible: false });
  });

  it("l'agence ne peut pas retirer le consentement à la place du vendeur", async () => {
    const { id, auth } = await dossierAuRendezVous();
    expect((await request(app).post(`/api/dossiers/${id}/etape`).set(auth).send({ cible: "RETIRE" })).status).toBe(400);
  });
});

describe("apporteurs", () => {
  it("exclut les gardiens des bailleurs sociaux", async () => {
    const e = await request(app).post("/api/apporteurs/employeurs").set("Authorization", `Bearer ${jetonAdmin}`).send({ nom: "Office HLM", type: "BAILLEUR_SOCIAL" });
    const r = await request(app).post("/api/apporteurs").set("Authorization", `Bearer ${jetonAdmin}`)
      .send({ prenom: "A", nom: "B", email: "ab@exemple.fr", type: "GARDIEN", employeurId: e.body.id });
    expect(r.status).toBe(400);
  });

  it("désactiver un apporteur rend son lien invalide", async () => {
    const code = await creerApporteur();
    const a = await prisma.apporteur.findUniqueOrThrow({ where: { codeLien: code } });
    await request(app).patch(`/api/apporteurs/${a.id}`).set("Authorization", `Bearer ${jetonAdmin}`).send({ actif: false });
    expect((await request(app).get(`/api/public/lien/${code}`)).status).toBe(404);
  });
});
