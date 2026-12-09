import { describe, expect, it } from "vitest";
import request from "supertest";
import { buildApp } from "../../app.js";

describe("auth guard", () => {
  it("rejects unauthenticated bootstrap access", async () => {
    const app = buildApp();
    const res = await request(app).get("/api/v1/bootstrap");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });
});
