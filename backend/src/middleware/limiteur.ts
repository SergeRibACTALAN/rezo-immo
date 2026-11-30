import type { NextFunction, Request, Response } from "express";

/** Limite simple en mémoire : `max` requêtes par fenêtre et par adresse IP. */
export function limiteur(max: number, fenetreMs: number) {
  const compteurs = new Map<string, { n: number; fin: number }>();
  return (req: Request, res: Response, next: NextFunction) => {
    // Neutralisé uniquement par les tests d'intégration (voir src/__tests__/integration/environnement.ts).
    if (process.env.NODE_ENV === "test" && process.env.LIMITEUR_DESACTIVE === "1") { next(); return; }
    const cle = req.ip ?? "inconnue";
    const maintenant = Date.now();
    const c = compteurs.get(cle);
    if (!c || c.fin < maintenant) {
      compteurs.set(cle, { n: 1, fin: maintenant + fenetreMs });
      next();
      return;
    }
    if (c.n >= max) { res.status(429).json({ erreur: "Trop de tentatives, réessayez plus tard." }); return; }
    c.n += 1;
    next();
  };
}
