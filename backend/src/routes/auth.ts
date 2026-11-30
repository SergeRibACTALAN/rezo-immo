import bcrypt from "bcryptjs";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/db";
import { exige, signer } from "../middleware/auth";
import { ErreurMetier } from "../middleware/erreurs";
import { limiteur } from "../middleware/limiteur";

export const routesAuth = Router();

const schemaConnexion = z.object({ email: z.string().trim().toLowerCase().email(), motDePasse: z.string().min(1) });

routesAuth.post("/connexion", limiteur(10, 15 * 60 * 1000), async (req, res) => {
  const { email, motDePasse } = schemaConnexion.parse(req.body);
  const u = await prisma.utilisateur.findUnique({ where: { email } });
  const ok = u && u.actif && (await bcrypt.compare(motDePasse, u.motDePasse));
  if (!u || !ok) throw new ErreurMetier(401, "E-mail ou mot de passe incorrect.");
  if (u.role !== "ADMIN" && u.role !== "NEGOCIATEUR") throw new ErreurMetier(403, "L'espace apporteur n'est pas encore ouvert.");
  res.json({ jeton: signer({ id: u.id, role: u.role }), utilisateur: { prenom: u.prenom, nom: u.nom, role: u.role } });
});

routesAuth.get("/moi", exige("ADMIN", "NEGOCIATEUR"), async (req, res) => {
  const u = await prisma.utilisateur.findUniqueOrThrow({ where: { id: req.session!.id }, select: { prenom: true, nom: true, role: true } });
  res.json(u);
});
