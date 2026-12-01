import request from "supertest";
import { describe, expect, it } from "vitest";
import { creerApp } from "../app";

describe("API", () => {
  it("répond sur /api/sante", async () => {
    const r = await request(creerApp()).get("/api/sante");
    expect(r.status).toBe(200);
    expect(r.body.statut).toBe("ok");
  });
});

describe("session par en-tête X-Session", () => {
  it("est acceptée comme Authorization: Bearer", async () => {
    const { signer } = await import("../middleware/auth");
    const jeton = signer({ id: "inexistant", role: "APPORTEUR" });
    const r = await request(creerApp()).get("/api/dossiers").set("X-Session", jeton);
    expect(r.status).toBe(403); // reconnu (rôle refusé), donc pas 401
  });
});

describe("service des écrans", () => {
  it("renvoie index.html pour les pages et laisse /api tranquille", async () => {
    const { mkdtempSync, writeFileSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const dossier = mkdtempSync(`${tmpdir()}/rezo-`);
    writeFileSync(`${dossier}/index.html`, "<html>rezo</html>");
    process.env.STATIC_DIR = dossier;
    try {
      const app = creerApp();
      expect((await request(app).get("/r/ABC123")).text).toContain("rezo");
      expect((await request(app).get("/api/inconnue")).status).toBe(404);
    } finally {
      delete process.env.STATIC_DIR;
    }
  });
});
