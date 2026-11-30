// Agence centrale (et, au lot 4, agences partenaires) : carte professionnelle obligatoire.
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/db";
import { exige } from "../middleware/auth";
import { ErreurMetier } from "../middleware/erreurs";

export const routesAgences = Router();
routesAgences.use(exige("ADMIN", "NEGOCIATEUR"));

routesAgences.get("/", async (_req, res) => {
  res.json(await prisma.agence.findMany({ orderBy: [{ type: "asc" }, { nom: "asc" }] }));
});

const schemaAgence = z.object({
  nom: z.string().trim().min(1).max(160),
  type: z.enum(["CENTRALE", "PARTENAIRE"]),
  numeroCarteT: z.string().trim().min(5).max(40),
  cciDelivrance: z.string().trim().min(2).max(120),
  garantieFinanciere: z.string().trim().min(2).max(200),
  carteValideJusquau: z.coerce.date().optional(),
});

routesAgences.post("/", exige("ADMIN"), async (req, res) => {
  const a = schemaAgence.parse(req.body);
  if (a.type === "CENTRALE" && (await prisma.agence.findFirst({ where: { type: "CENTRALE", actif: true } }))) {
    throw new ErreurMetier(409, "Une agence centrale existe déjà : modifiez-la plutôt.");
  }
  if (await prisma.agence.findUnique({ where: { numeroCarteT: a.numeroCarteT } })) throw new ErreurMetier(409, "Cette carte professionnelle est déjà enregistrée.");
  res.status(201).json(await prisma.agence.create({ data: a }));
});

routesAgences.patch("/:id", exige("ADMIN"), async (req, res) => {
  const maj = schemaAgence.partial().omit({ type: true }).extend({ actif: z.boolean().optional() }).strict().parse(req.body);
  const r = await prisma.agence.update({ where: { id: String(req.params.id) }, data: maj }).catch(() => null);
  if (!r) throw new ErreurMetier(404, "Agence introuvable.");
  res.json(r);
});

/** Agence centrale active, avec une carte en cours de validité. */
export async function agenceCentrale() {
  const a = await prisma.agence.findFirst({ where: { type: "CENTRALE", actif: true } });
  if (!a) throw new ErreurMetier(409, "Renseignez d'abord l'agence centrale et sa carte professionnelle (menu Agence).");
  if (a.carteValideJusquau && a.carteValideJusquau < new Date()) throw new ErreurMetier(409, "La carte professionnelle de l'agence centrale est expirée.");
  return a;
}
