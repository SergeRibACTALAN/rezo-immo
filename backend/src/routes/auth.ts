import bcrypt from "bcryptjs";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/db";
import { CHARTE_APPORTEUR, VERSION_CHARTE_APPORTEUR } from "../domaine/charteApporteur";
import { exige, signer } from "../middleware/auth";
import { ErreurMetier } from "../middleware/erreurs";
import { limiteur } from "../middleware/limiteur";
import { creerJetonCompte, lireJetonValide } from "../services/comptes";
import { envoyerSansEchec } from "../services/courriel";
import { modeles } from "../services/modeles";

export const routesAuth = Router();

const email = z.string().trim().toLowerCase().email();
const motDePasseNeuf = z.string().min(10, "Le mot de passe doit faire au moins 10 caractères.").max(200);
const schemaConnexion = z.object({ email, motDePasse: z.string().min(1) });

routesAuth.post("/connexion", limiteur(10, 15 * 60 * 1000), async (req, res) => {
  const { email: e, motDePasse } = schemaConnexion.parse(req.body);
  const u = await prisma.utilisateur.findUnique({ where: { email: e } });
  const ok = u && u.actif && (await bcrypt.compare(motDePasse, u.motDePasse));
  if (!u || !ok) throw new ErreurMetier(401, "E-mail ou mot de passe incorrect.");
  if (u.role === "AGENCE_PARTENAIRE") throw new ErreurMetier(403, "L'espace des agences partenaires n'est pas encore ouvert.");
  res.json({ jeton: signer({ id: u.id, role: u.role }), utilisateur: { prenom: u.prenom, nom: u.nom, role: u.role } });
});

routesAuth.get("/moi", exige("ADMIN", "NEGOCIATEUR", "APPORTEUR"), async (req, res) => {
  const u = await prisma.utilisateur.findUniqueOrThrow({ where: { id: req.session!.id }, select: { prenom: true, nom: true, role: true } });
  res.json(u);
});

// ─── Mot de passe oublié ─────────────────────────────────

routesAuth.post("/mot-de-passe-oublie", limiteur(5, 15 * 60 * 1000), async (req, res) => {
  const { email: e } = z.object({ email }).parse(req.body);
  const u = await prisma.utilisateur.findUnique({ where: { email: e } });
  if (u && u.actif) {
    const jeton = await creerJetonCompte(prisma, u.id, "REINITIALISATION");
    await envoyerSansEchec({ a: u.email, ...modeles.reinitialisation({ prenom: u.prenom, jeton }) });
  }
  // Même réponse dans tous les cas : on ne révèle pas quelles adresses ont un compte.
  res.json({ message: "Si cette adresse a un compte, un e-mail vient de lui être envoyé." });
});

routesAuth.post("/reinitialiser", limiteur(10, 15 * 60 * 1000), async (req, res) => {
  const { jeton, motDePasse } = z.object({ jeton: z.string().min(10), motDePasse: motDePasseNeuf }).parse(req.body);
  const j = await lireJetonValide(jeton, "REINITIALISATION");
  if (!j) throw new ErreurMetier(400, "Ce lien n'est plus valable. Refaites une demande.");
  const hash = await bcrypt.hash(motDePasse, 12);
  await prisma.$transaction([
    prisma.utilisateur.update({ where: { id: j.utilisateurId }, data: { motDePasse: hash } }),
    prisma.jetonCompte.update({ where: { id: j.id }, data: { utiliseLe: new Date() } }),
  ]);
  res.json({ message: "Mot de passe changé. Vous pouvez vous connecter." });
});

// ─── Activation d'un compte apporteur ────────────────────

routesAuth.get("/activation/:jeton", async (req, res) => {
  const j = await lireJetonValide(String(req.params.jeton), "ACTIVATION");
  if (!j) throw new ErreurMetier(404, "Ce lien d'activation n'est plus valable. Demandez-en un nouveau à l'agence.");
  res.json({ prenom: j.utilisateur.prenom, charte: CHARTE_APPORTEUR, versionCharte: VERSION_CHARTE_APPORTEUR });
});

const schemaActivation = z.object({
  jeton: z.string().min(10),
  motDePasse: motDePasseNeuf,
  charteAcceptee: z.literal(true, { message: "La charte doit être acceptée." }),
  versionCharte: z.string(),
});

routesAuth.post("/activer", limiteur(10, 15 * 60 * 1000), async (req, res) => {
  const a = schemaActivation.parse(req.body);
  if (a.versionCharte !== VERSION_CHARTE_APPORTEUR) throw new ErreurMetier(409, "La charte a changé : merci de recharger la page.");
  const j = await lireJetonValide(a.jeton, "ACTIVATION");
  if (!j || !j.utilisateur.apporteur) throw new ErreurMetier(400, "Ce lien d'activation n'est plus valable. Demandez-en un nouveau à l'agence.");
  const hash = await bcrypt.hash(a.motDePasse, 12);
  await prisma.$transaction([
    prisma.utilisateur.update({ where: { id: j.utilisateurId }, data: { motDePasse: hash } }),
    prisma.apporteur.update({ where: { id: j.utilisateur.apporteur.id }, data: { charteAccepteeLe: new Date(), charteVersion: VERSION_CHARTE_APPORTEUR } }),
    prisma.jetonCompte.update({ where: { id: j.id }, data: { utiliseLe: new Date() } }),
  ]);
  res.json({ jeton: signer({ id: j.utilisateurId, role: "APPORTEUR" }) });
});
