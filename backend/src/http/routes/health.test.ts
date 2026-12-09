import { describe, expect, it } from "vitest";
import request from "supertest";
import { buildApp } from "../../app.js";

describe("health", () => {
  it("GET /api/v1/health returns ok", async () => {
    const app = buildApp();
    const res = await request(app).get("/api/v1/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.service).toBe("nextcut-backend");
  });
});
