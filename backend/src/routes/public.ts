// Parcours public du vendeur : aucune connexion, le vendeur saisit lui-même ses données.
import { Router } from "express";
import { prisma } from "../config/db";
import { env } from "../config/env";
import { empreinteJeton, genererJetonRetrait } from "../domaine/codes";
import { anonymiser, empreinteIp, schemaFormulaireVendeur, TEXTE_CONSENTEMENT } from "../domaine/consentement";
import { peutPasser } from "../domaine/dossier";
import { VERSION_CONSENTEMENT } from "../domaine/parametres";
import { ErreurMetier } from "../middleware/erreurs";
import { limiteur } from "../middleware/limiteur";
import { journaliser } from "../services/audit";
import { creerJetonCompte, destinatairesAgence } from "../services/comptes";
import { envoyerSansEchec } from "../services/courriel";
import { modeles } from "../services/modeles";
import { genererCodeLien } from "../domaine/codes";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { z } from "zod";

export const routesPubliques = Router();

const LIBELLE_TYPE = { GARDIEN: "gardien", VOISIN: "voisin", PRESCRIPTEUR: "partenaire" } as const;

routesPubliques.get("/consentement", (_req, res) => {
  res.json({ texte: TEXTE_CONSENTEMENT, version: VERSION_CONSENTEMENT });
});

routesPubliques.get("/lien/:code", async (req, res) => {
  const apporteur = await prisma.apporteur.findUnique({
    where: { codeLien: String(req.params.code).toUpperCase() },
    include: { utilisateur: { select: { prenom: true } } },
  });
  if (!apporteur || !apporteur.actif) throw new ErreurMetier(404, "Ce lien n'est pas valide.");
  // Seul le prénom est montré au vendeur : il sait qui lui a transmis le lien.
  res.json({ prenom: apporteur.utilisateur.prenom, type: LIBELLE_TYPE[apporteur.type] });
});

routesPubliques.post("/recommandations", limiteur(5, 15 * 60 * 1000), async (req, res) => {
  const f = schemaFormulaireVendeur.parse(req.body);
  const apporteur = await prisma.apporteur.findUnique({ where: { codeLien: f.codeLien.toUpperCase() }, include: { utilisateur: { select: { prenom: true, nom: true } } } });
  if (!apporteur || !apporteur.actif) throw new ErreurMetier(404, "Ce lien n'est pas valide.");

  const { jeton, empreinte } = genererJetonRetrait();
  const dossier = await prisma.$transaction(async (tx) => {
    const dossier = await tx.recommandation.create({
      data: {
        apporteurId: apporteur.id,
        vendeurNom: f.vendeurNom,
        vendeurEmail: f.vendeurEmail,
        vendeurTelephone: f.vendeurTelephone,
        codePostalBien: f.codePostalBien,
        typeBien: f.typeBien,
        surfaceM2: f.surfaceM2,
        nombrePieces: f.nombrePieces,
        delaiVente: f.delaiVente,
        profil: f.profil,
        message: f.message,
        // Par précaution, un vendeur senior est signalé : l'agence lève le signalement si rien ne le justifie.
        vulnerabilitePossible: f.profil === "SENIOR",
        consentementLe: new Date(),
        consentementVersion: f.versionConsentement,
        consentementIpHash: empreinteIp(req.ip ?? "", env.selIp),
        jetonRetraitHash: empreinte,
      },
    });
    await journaliser(tx, "DOSSIER_CREE_PAR_VENDEUR", { recommandationId: dossier.id, detail: { codeLien: apporteur.codeLien } });
    return dossier;
  });
  if (f.vendeurEmail) {
    await envoyerSansEchec({ a: f.vendeurEmail, ...modeles.confirmationVendeur({ prenomApporteur: apporteur.utilisateur.prenom, jetonRetrait: jeton }) });
  }
  const msg = modeles.nouveauDossierAgence({
    idDossier: dossier.id, codePostal: f.codePostalBien, profil: { STANDARD: "standard", SENIOR: "senior", ETRANGER: "à l'étranger" }[f.profil],
    apporteur: `${apporteur.utilisateur.prenom} ${apporteur.utilisateur.nom} (${LIBELLE_TYPE[apporteur.type]})`,
  });
  for (const a of await destinatairesAgence()) await envoyerSansEchec({ a, ...msg });
  res.status(201).json({ jetonRetrait: jeton });
});

routesPubliques.post("/retrait/:jeton", limiteur(10, 15 * 60 * 1000), async (req, res) => {
  const dossier = await prisma.recommandation.findUnique({
    where: { jetonRetraitHash: empreinteJeton(String(req.params.jeton)) },
    include: { _count: { select: { contactsConfiance: true } } },
  });
  if (!dossier) throw new ErreurMetier(404, "Lien de retrait inconnu.");
  if (dossier.etape === "RETIRE") { res.json({ deja: true }); return; }
  const verdict = peutPasser(
    { etape: dossier.etape, vulnerabilitePossible: dossier.vulnerabilitePossible, nombreContactsConfiance: dossier._count.contactsConfiance, estimationIndependante: dossier.estimationIndependante },
    "RETIRE",
  );
  if (!verdict.ok) {
    throw new ErreurMetier(409, "Un mandat de vente est déjà signé : pour l'arrêter, contactez directement l'agence.");
  }
  await prisma.$transaction(async (tx) => {
    const a = anonymiser({ vendeurNom: dossier.vendeurNom, vendeurEmail: dossier.vendeurEmail, vendeurTelephone: dossier.vendeurTelephone, adresseBien: dossier.adresseBien, message: dossier.message });
    await tx.contactConfiance.deleteMany({ where: { recommandationId: dossier.id } });
    await tx.recommandation.update({
      where: { id: dossier.id },
      data: { ...a, etape: "RETIRE", consentementRetireLe: new Date() },
    });
    await journaliser(tx, "CONSENTEMENT_RETIRE", { recommandationId: dossier.id });
  });
  res.json({ retire: true });
});

// ─── Inscription libre d'un apporteur ────────────────────

const schemaInscription = z.object({
  prenom: z.string().trim().min(1).max(80),
  nom: z.string().trim().min(1).max(80),
  email: z.string().trim().toLowerCase().email(),
  telephone: z.string().trim().max(30).optional(),
  type: z.enum(["GARDIEN", "VOISIN", "PRESCRIPTEUR"]),
  employeurDeclare: z.string().trim().max(160).optional(),
});

routesPubliques.post("/inscription", limiteur(5, 60 * 60 * 1000), async (req, res) => {
  const i = schemaInscription.parse(req.body);
  if (i.type === "GARDIEN" && !i.employeurDeclare) throw new ErreurMetier(400, "Indiquez le syndic ou le bailleur qui vous emploie.");
  const reponse = { message: "Merci ! Si cette adresse n'est pas déjà inscrite, vous allez recevoir un e-mail pour activer votre espace." };
  // Adresse déjà connue : même réponse, pour ne pas révéler qui est inscrit.
  if (await prisma.utilisateur.findUnique({ where: { email: i.email } })) { res.json(reponse); return; }

  let codeLien = genererCodeLien();
  while (await prisma.apporteur.findUnique({ where: { codeLien } })) codeLien = genererCodeLien();
  const motDePasse = await bcrypt.hash(randomBytes(32).toString("hex"), 10);
  const { u, jeton } = await prisma.$transaction(async (tx) => {
    const u = await tx.utilisateur.create({
      data: {
        email: i.email, prenom: i.prenom, nom: i.nom, role: "APPORTEUR", motDePasse,
        // Inactif tant que l'agence n'a pas validé : le lien ne fonctionne pas encore.
        apporteur: { create: { type: i.type, telephone: i.telephone, employeurDeclare: i.employeurDeclare, codeLien, actif: false, inscriptionLibre: true } },
      },
    });
    return { u, jeton: await creerJetonCompte(tx, u.id, "ACTIVATION") };
  });
  await envoyerSansEchec({ a: u.email, ...modeles.invitationApporteur({ prenom: u.prenom, jeton }) });
  const msg = modeles.inscriptionAValider({ nom: `${i.prenom} ${i.nom}`, type: i.type, employeurDeclare: i.employeurDeclare ?? null });
  for (const a of await destinatairesAgence()) await envoyerSansEchec({ a, ...msg });
  res.json(reponse);
});
