import express from "express";

export function creerApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/sante", (_req, res) => {
    res.json({ statut: "ok", service: "rezo-immo" });
  });

  return app;
}
