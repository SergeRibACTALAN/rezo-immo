import bcrypt from "bcryptjs";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { creerApp } from "../../app";
import { prisma } from "../../config/db";
import { VERSION_CHARTE_APPORTEUR } from "../../domaine/charteApporteur";
import { VERSION_CONSENTEMENT } from "../../domaine/parametres";
import { signer } from "../../middleware/auth";
import { creerAgenceCentrale, donneesMandat } from "./aides";
import { boiteLocale } from "../../services/courriel";

const app = creerApp();
let admin = "";

async function viderBase() {
  await prisma.$executeRawUnsafe('TRUNCATE "JetonCompte","Evenement","Prime","Diffusion","Mandat","ContactConfiance","Recommandation","Immeuble","Apporteur","Employeur","Utilisateur","Agence" CASCADE');
  boiteLocale.length = 0;
}

/** Extrait le jeton du dernier e-mail envoyé à `a` contenant `chemin`. */
function jetonDansCourriel(a: string, chemin: string): string {
  const c = [...boiteLocale].reverse().find((m) => m.a === a && m.texte.includes(chemin));
  if (!c) throw new Error(`Aucun e-mail ${chemin} pour ${a}`);
  return c.texte.split(chemin)[1].split(/\s/)[0];
}

async function inviterEtActiver(email = "karim@exemple.fr") {
  const r = await request(app).post("/api/apporteurs").set("Authorization", `Bearer ${admin}`).send({ prenom: "Karim", nom: "Benali", email, type: "VOISIN" });
  const jeton = jetonDansCourriel(email, "/activer/");
  const act = await request(app).post("/api/auth/activer").send({ jeton, motDePasse: "un-mot-de-passe-long", charteAcceptee: true, versionCharte: VERSION_CHARTE_APPORTEUR });
  expect(act.status).toBe(200);
  return { codeLien: r.body.codeLien as string, session: act.body.jeton as string };
}

beforeEach(async () => {
  await viderBase();
  const a = await prisma.utilisateur.create({ data: { email: "agence@exemple.fr", prenom: "Ad", nom: "Min", role: "ADMIN", motDePasse: await bcrypt.hash("x", 4) } });
  admin = signer({ id: a.id, role: "ADMIN" });
  await creerAgenceCentrale();
});
afterAll(async () => { await viderBase(); await prisma.$disconnect(); });

describe("activation d'un apporteur invité par l'agence", () => {
  it("envoie une invitation, puis active le compte avec la charte", async () => {
    const { session } = await inviterEtActiver();
    const a = await prisma.apporteur.findFirstOrThrow();
    expect(a.charteVersion).toBe(VERSION_CHARTE_APPORTEUR);
    expect(a.charteAccepteeLe).not.toBeNull();
    const moi = await request(app).get("/api/espace/moi").set("Authorization", `Bearer ${session}`);
    expect(moi.body.codeLien).toBe(a.codeLien);
    const connexion = await request(app).post("/api/auth/connexion").send({ email: "karim@exemple.fr", motDePasse: "un-mot-de-passe-long" });
    expect(connexion.body.utilisateur.role).toBe("APPORTEUR");
  });

  it("refuse sans charte, et le lien ne sert qu'une fois", async () => {
    await request(app).post("/api/apporteurs").set("Authorization", `Bearer ${admin}`).send({ prenom: "K", nom: "B", email: "k@exemple.fr", type: "VOISIN" });
    const jeton = jetonDansCourriel("k@exemple.fr", "/activer/");
    const sans = await request(app).post("/api/auth/activer").send({ jeton, motDePasse: "un-mot-de-passe-long", charteAcceptee: false, versionCharte: VERSION_CHARTE_APPORTEUR });
    expect(sans.status).toBe(400);
    const ok = await request(app).post("/api/auth/activer").send({ jeton, motDePasse: "un-mot-de-passe-long", charteAcceptee: true, versionCharte: VERSION_CHARTE_APPORTEUR });
    expect(ok.status).toBe(200);
    const encore = await request(app).post("/api/auth/activer").send({ jeton, motDePasse: "un-autre-mot-de-passe", charteAcceptee: true, versionCharte: VERSION_CHARTE_APPORTEUR });
    expect(encore.status).toBe(400);
  });

  it("une nouvelle invitation annule la précédente", async () => {
    const r = await request(app).post("/api/apporteurs").set("Authorization", `Bearer ${admin}`).send({ prenom: "K", nom: "B", email: "k2@exemple.fr", type: "VOISIN" });
    const ancien = jetonDansCourriel("k2@exemple.fr", "/activer/");
    await request(app).post(`/api/apporteurs/${r.body.id}/invitation`).set("Authorization", `Bearer ${admin}`);
    expect((await request(app).get(`/api/auth/activation/${ancien}`)).status).toBe(404);
    expect((await request(app).get(`/api/auth/activation/${jetonDansCourriel("k2@exemple.fr", "/activer/")}`)).status).toBe(200);
  });
});

describe("mot de passe oublié", () => {
  it("répond pareil pour une adresse inconnue et n'envoie rien", async () => {
    const r = await request(app).post("/api/auth/mot-de-passe-oublie").send({ email: "inconnu@exemple.fr" });
    expect(r.status).toBe(200);
    expect(boiteLocale).toHaveLength(0);
  });

  it("change le mot de passe avec le lien reçu", async () => {
    await inviterEtActiver();
    await request(app).post("/api/auth/mot-de-passe-oublie").send({ email: "karim@exemple.fr" });
    const jeton = jetonDansCourriel("karim@exemple.fr", "/reinitialiser/");
    expect((await request(app).post("/api/auth/reinitialiser").send({ jeton, motDePasse: "court" })).status).toBe(400);
    expect((await request(app).post("/api/auth/reinitialiser").send({ jeton, motDePasse: "nouveau-mot-de-passe" })).status).toBe(200);
    expect((await request(app).post("/api/auth/connexion").send({ email: "karim@exemple.fr", motDePasse: "nouveau-mot-de-passe" })).status).toBe(200);
  });
});

describe("inscription libre", () => {
  it("crée un apporteur inactif, à valider par l'agence", async () => {
    const r = await request(app).post("/api/public/inscription").send({ prenom: "Lina", nom: "Roux", email: "lina@exemple.fr", type: "GARDIEN", employeurDeclare: "Syndic du Parc" });
    expect(r.status).toBe(200);
    const a = await prisma.apporteur.findFirstOrThrow();
    expect(a.actif).toBe(false);
    expect(a.inscriptionLibre).toBe(true);
    expect((await request(app).get(`/api/public/lien/${a.codeLien}`)).status).toBe(404);
    expect(boiteLocale.some((m) => m.a === "agence@exemple.fr" && m.sujet.includes("à valider"))).toBe(true);
    // Activé mais pas encore validé : pas de lien visible dans l'espace
    const act = await request(app).post("/api/auth/activer").send({ jeton: jetonDansCourriel("lina@exemple.fr", "/activer/"), motDePasse: "un-mot-de-passe-long", charteAcceptee: true, versionCharte: VERSION_CHARTE_APPORTEUR });
    const moi = await request(app).get("/api/espace/moi").set("Authorization", `Bearer ${act.body.jeton}`);
    expect(moi.body.codeLien).toBeNull();
    expect(a.valideLe).toBeNull();
    await request(app).patch(`/api/apporteurs/${a.id}`).set("Authorization", `Bearer ${admin}`).send({ actif: true });
    expect((await request(app).get(`/api/public/lien/${a.codeLien}`)).status).toBe(200);
    expect((await prisma.apporteur.findFirstOrThrow()).valideLe).not.toBeNull();
  });

  it("exige l'employeur d'un gardien", async () => {
    const r = await request(app).post("/api/public/inscription").send({ prenom: "L", nom: "R", email: "l@exemple.fr", type: "GARDIEN" });
    expect(r.status).toBe(400);
  });

  it("ne révèle pas qu'une adresse est déjà inscrite", async () => {
    await inviterEtActiver();
    boiteLocale.length = 0;
    const r = await request(app).post("/api/public/inscription").send({ prenom: "X", nom: "Y", email: "karim@exemple.fr", type: "VOISIN" });
    expect(r.status).toBe(200);
    expect(boiteLocale).toHaveLength(0);
  });
});

describe("espace apporteur et e-mails du parcours", () => {
  it("le vendeur reçoit son lien de retrait, l'agence est prévenue, l'apporteur suit sans voir les coordonnées", async () => {
    const { codeLien, session } = await inviterEtActiver();
    boiteLocale.length = 0;
    await request(app).post("/api/public/recommandations").send({ codeLien, vendeurNom: "Mme Durand", vendeurEmail: "durand@exemple.fr", codePostalBien: "75012", consentement: true, versionConsentement: VERSION_CONSENTEMENT });
    expect(boiteLocale.find((m) => m.a === "durand@exemple.fr")?.texte).toContain("/retrait/");
    expect(boiteLocale.some((m) => m.a === "agence@exemple.fr" && m.sujet.includes("75012"))).toBe(true);

    const liste = await request(app).get("/api/espace/recommandations").set("Authorization", `Bearer ${session}`);
    expect(liste.body).toHaveLength(1);
    expect(liste.body[0].avancement).toBe("RECU");
    expect(JSON.stringify(liste.body)).not.toContain("Durand");
  });

  it("l'apporteur est prévenu quand le mandat est signé", async () => {
    const { codeLien } = await inviterEtActiver();
    await request(app).post("/api/public/recommandations").send({ codeLien, vendeurNom: "V", vendeurTelephone: "0611223344", codePostalBien: "75011", consentement: true, versionConsentement: VERSION_CONSENTEMENT });
    const d = await prisma.recommandation.findFirstOrThrow();
    boiteLocale.length = 0;
    for (const cible of ["QUALIFIE", "RENDEZ_VOUS"]) await request(app).post(`/api/dossiers/${d.id}/etape`).set("Authorization", `Bearer ${admin}`).send({ cible });
    expect((await request(app).post(`/api/dossiers/${d.id}/etape`).set("Authorization", `Bearer ${admin}`).send(donneesMandat())).status).toBe(200);
    expect(boiteLocale.filter((m) => m.a === "karim@exemple.fr")).toHaveLength(1);
    expect(boiteLocale[0].sujet).toContain("mandat");
  });

  it("un apporteur n'accède pas aux dossiers de l'agence, ni l'agence à l'espace apporteur", async () => {
    const { session } = await inviterEtActiver();
    expect((await request(app).get("/api/dossiers").set("Authorization", `Bearer ${session}`)).status).toBe(403);
    expect((await request(app).get("/api/apporteurs").set("Authorization", `Bearer ${session}`)).status).toBe(403);
    expect((await request(app).get("/api/espace/moi").set("Authorization", `Bearer ${admin}`)).status).toBe(403);
  });

  it("l'apporteur déclare son employeur, l'agence le rattache", async () => {
    const { session } = await inviterEtActiver();
    await request(app).patch("/api/espace/profil").set("Authorization", `Bearer ${session}`).send({ employeurDeclare: "Syndic du Parc" });
    const e = await request(app).post("/api/apporteurs/employeurs").set("Authorization", `Bearer ${admin}`).send({ nom: "Syndic du Parc", type: "SYNDIC" });
    const a = await prisma.apporteur.findFirstOrThrow();
    expect(a.employeurDeclare).toBe("Syndic du Parc");
    expect((await request(app).patch(`/api/apporteurs/${a.id}`).set("Authorization", `Bearer ${admin}`).send({ employeurId: e.body.id })).status).toBe(200);
    const hlm = await request(app).post("/api/apporteurs/employeurs").set("Authorization", `Bearer ${admin}`).send({ nom: "HLM", type: "BAILLEUR_SOCIAL" });
    expect((await request(app).patch(`/api/apporteurs/${a.id}`).set("Authorization", `Bearer ${admin}`).send({ employeurId: hlm.body.id })).status).toBe(400);
  });
});
