import express from "express";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { limiteur } from "../middleware/limiteur";

describe("limiteur", () => {
  let avant: string | undefined;
  beforeEach(() => { avant = process.env.LIMITEUR_DESACTIVE; delete process.env.LIMITEUR_DESACTIVE; });
  afterEach(() => { if (avant !== undefined) process.env.LIMITEUR_DESACTIVE = avant; });

  it("bloque au-delà du maximum", async () => {
    const app = express();
    app.post("/x", limiteur(2, 60_000), (_req, res) => { res.json({ ok: true }); });
    expect((await request(app).post("/x")).status).toBe(200);
    expect((await request(app).post("/x")).status).toBe(200);
    expect((await request(app).post("/x")).status).toBe(429);
  });
});
