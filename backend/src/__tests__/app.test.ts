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
