import express from "express";
import { existsSync } from "node:fs";
import path from "node:path";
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
  // Adresses des proxys de confiance (nginx). En conteneur, nginx arrive par le réseau Docker : TRUST_PROXY=loopback, uniquelocal.
  // Indispensable pour que la limite anti-abus compte par visiteur et non pour tout le monde.
  app.set("trust proxy", process.env.TRUST_PROXY ?? "loopback");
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

  // En production, l'API sert aussi les écrans (dossier construit par Vite).
  const statique = process.env.STATIC_DIR;
  if (statique && existsSync(path.join(statique, "index.html"))) {
    app.use(express.static(statique, { index: false, maxAge: "1h" }));
    app.get(/^(?!\/api\/).*/, (_req, res) => { res.sendFile(path.join(statique, "index.html")); });
  }
  return app;
}
