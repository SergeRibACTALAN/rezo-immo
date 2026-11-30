import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";

export class ErreurMetier extends Error {
  constructor(public statut: number, message: string) { super(message); }
}

export const gestionErreurs: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({ erreur: "Données invalides.", details: err.issues.map((i) => ({ champ: i.path.join("."), message: i.message })) });
    return;
  }
  if (err instanceof ErreurMetier) {
    res.status(err.statut).json({ erreur: err.message });
    return;
  }
  console.error(err);
  res.status(500).json({ erreur: "Erreur interne." });
};
