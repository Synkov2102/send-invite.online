const { test: base, expect } = require("playwright/test");
const { MongoClient } = require("mongodb");
const { AuthStore } = require("../backend/dist/auth/auth.store");

const test = base.extend({
  db: async ({ request }, use) => {
    const { E2E_RUN: runId, MONGODB_URI, MONGODB_DB } = process.env;
    for (const path of ["/health", "/api/health"]) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(200);
      expect(await response.json(), path).toMatchObject({ status: "ok", runId });
    }

    const client = new MongoClient(MONGODB_URI);
    try {
      const db = client.db(MONGODB_DB);
      expect(await db.collection("runs").findOne({ runId })).toBeTruthy();
      await use(db);
    } finally {
      await client.close();
    }
  },
});

async function createTestSession(db, id) {
  const auth = new AuthStore({ getDb: async () => db });
  const login = "e2e-" + process.env.E2E_RUN + "-" + id;
  const user = await auth.upsertYandexUser({
    id: login,
    login,
    default_email: login + "@e2e.invalid",
  });
  return auth.createSession(user);
}

module.exports = { test, expect, createTestSession };
