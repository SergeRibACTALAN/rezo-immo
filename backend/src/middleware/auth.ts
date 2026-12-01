import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";

export type RoleUtilisateur = "ADMIN" | "NEGOCIATEUR" | "APPORTEUR" | "AGENCE_PARTENAIRE";
export interface Session { id: string; role: RoleUtilisateur }

declare module "express-serve-static-core" {
  interface Request { session?: Session }
}

export function signer(session: Session): string {
  return jwt.sign(session, env.jwtSecret, { expiresIn: "12h" });
}

export function exige(...roles: RoleUtilisateur[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    // En-tête X-Session (écrans) ou Authorization: Bearer (outils, tests).
    const entete = req.headers.authorization ?? "";
    const xSession = req.headers["x-session"];
    const jeton = (typeof xSession === "string" && xSession) || (entete.startsWith("Bearer ") ? entete.slice(7) : null);
    if (!jeton) { res.status(401).json({ erreur: "Connexion requise." }); return; }
    try {
      const s = jwt.verify(jeton, env.jwtSecret) as Session;
      if (!roles.includes(s.role)) { res.status(403).json({ erreur: "Accès refusé." }); return; }
      req.session = { id: s.id, role: s.role };
      next();
    } catch {
      res.status(401).json({ erreur: "Session expirée, reconnectez-vous." });
    }
  };
}
