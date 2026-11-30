import express from "express";
import { gestionErreurs } from "./middleware/erreurs";
import { routesAgences } from "./routes/agences";
import { routesApporteurs } from "./routes/apporteurs";
import { routesPrimes } from "./routes/primes";
import { routesAuth } from "./routes/auth";
import { routesDossiers } from "./routes/dossiers";
import { routesEspace } from "./routes/espace";
import { routesPubliques } from "./routes/public";

export function creerApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", "loopback");
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/sante", (_req, res) => {
    res.json({ statut: "ok", service: "rezo-immo" });
  });
  app.use("/api/public", routesPubliques);
  app.use("/api/auth", routesAuth);
  app.use("/api/dossiers", routesDossiers);
  app.use("/api/apporteurs", routesApporteurs);
  app.use("/api/espace", routesEspace);
  app.use("/api/agences", routesAgences);
  app.use("/api/primes", routesPrimes);

  app.use("/api", (_req, res) => { res.status(404).json({ erreur: "Adresse inconnue." }); });
  app.use(gestionErreurs);
  return app;
}
