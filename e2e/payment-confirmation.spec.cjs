const { randomUUID } = require("node:crypto");
const { test, expect, createTestSession } = require("./fixtures.cjs");
const { callbackFields, deliverResult } = require("./payment.cjs");

test.beforeEach(({}, info) => {
  test.skip(
    process.env.E2E_MODE === "integration" || info.project.name === "mixed",
    "External checkout and the mixed-device path are covered by the invitation flow.",
  );
});

async function createPendingOrder(request, db) {
  const { token } = await createTestSession(db, randomUUID());
  const headers = { Cookie: "invite_session=" + token };
  const response = await request.post("/api/payments/checkout", {
    headers,
    data: {
      site: {
        templateId: "alpine-rings",
        invite: {
          groom: "Марк",
          bride: "Элина",
          date: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
          time: "16:00",
          city: "Москва",
          venue: "Веранда",
          address: "Садовая, 12",
          lead: "Приглашаем на свадьбу",
          coverImageUrl: "",
          portraitImageUrl: "",
          venueImageUrl: "",
          dressCode: "",
          dressCodeColors: [],
          musicEnabled: false,
          musicTitle: "",
          musicUrl: "",
          paletteId: "alpine",
          ringMetal: "0",
          rsvpDate: "",
          rsvpQuestions: [],
          rsvpText: "",
          schedule: [],
          showDressCode: false,
          showRsvp: false,
          showSchedule: false,
        },
        palette: {
          id: "alpine",
          label: "Альпийская",
          mood: "Спокойная",
          accent: "#444",
          background: "#fff",
          ink: "#111",
          line: "#ddd",
          muted: "#555",
          photoText: "#fff",
          surface: "#eee",
          veil: "#000",
        },
      },
    },
  });
  expect(response.status(), "Checkout should create a pending order").toBeLessThan(300);
  const { order, fields } = await response.json();
  expect(order.status).toBe("pending");
  expect(fields.IsTest).toBe("1");
  expect((await request.get("/api/sites/" + order.siteId)).status()).toBe(404);
  return { order, fields, headers };
}

test("Success URL отклоняет неверную подпись и публикует заказ с верной без Result URL", async ({
  db,
  page,
  request,
}) => {
  const { order, fields } = await createPendingOrder(request, db);
  const statusPath = "/api/payments/orders/" + order.id + "/status";
  const successUrl = "/payment/success?order=" + order.id;
  expect(fields.SuccessUrl2).toBe(process.env.FRONTEND_ORIGIN + successUrl);
  expect((await request.get(successUrl, { maxRedirects: 0 })).status()).toBe(200);
  expect(await (await request.get(statusPath)).json()).toMatchObject({ status: "pending" });

  const callback = callbackFields(fields, process.env.ROBOKASSA_TEST_PASSWORD1);
  const badSignature =
    (callback.SignatureValue.startsWith("0") ? "1" : "0") + callback.SignatureValue.slice(1);
  const invalid = await request.get(
    successUrl + "&" + new URLSearchParams({ ...callback, SignatureValue: badSignature }),
    { maxRedirects: 0 },
  );
  expect(invalid.status()).toBe(200);
  expect(await (await request.get(statusPath)).json()).toMatchObject({
    status: "pending",
    paidAt: null,
    siteUrl: null,
  });
  expect(await db.collection("sites").findOne({ id: order.siteId })).toMatchObject({
    isPaid: false,
    isPublished: false,
  });
  expect((await request.get("/api/sites/" + order.siteId)).status()).toBe(404);

  await page.goto(successUrl + "&" + new URLSearchParams(callback));
  await expect(page.getByRole("heading", { name: "Сайт опубликован" })).toBeVisible();
  expect(await (await request.get(statusPath)).json()).toMatchObject({
    status: "paid",
    siteUrl: "/invite/sites/" + order.siteId,
  });
  expect((await request.get("/api/sites/" + order.siteId)).status()).toBe(200);
});

test("Result URL завершает публикацию после сбоя между оплатой и публикацией", async ({
  db,
  request,
}) => {
  const { order, fields } = await createPendingOrder(request, db);
  const orders = db.collection("payment_orders");
  const sites = db.collection("sites");
  const api = "/api/sites/" + order.siteId;
  // Persist the state left behind when payment was recorded but publication failed.
  const paidAt = new Date().toISOString();
  const result = await orders.updateOne(
    { id: order.id, status: "pending" },
    { $set: { status: "paid", paidAt, updatedAt: paidAt } },
  );
  expect(result.modifiedCount).toBe(1);
  const paid = await orders.findOne({ id: order.id });
  expect(await sites.findOne({ id: order.siteId })).toMatchObject({
    isPaid: false,
    isPublished: false,
  });
  expect((await request.get(api)).status()).toBe(404);

  await deliverResult(request, fields);

  expect(await orders.find({ siteId: order.siteId }).toArray()).toEqual([paid]);
  expect(await sites.findOne({ id: order.siteId })).toMatchObject({
    isPaid: true,
    isPublished: true,
  });
  expect((await request.get(api)).status()).toBe(200);
});

test("Повторный Result URL не меняет оплаченный заказ и видимость сайта", async ({
  db,
  request,
}) => {
  const { order, fields, headers } = await createPendingOrder(request, db);
  const orders = db.collection("payment_orders");
  const sites = db.collection("sites");
  const api = "/api/sites/" + order.siteId;
  await deliverResult(request, fields);
  const paid = await orders.findOne({ id: order.id });
  const published = await sites.findOne({ id: order.siteId });
  expect(paid).toMatchObject({ status: "paid", paidAt: expect.any(String) });
  expect(published).toMatchObject({ isPaid: true, isPublished: true });
  expect((await request.get(api)).status()).toBe(200);

  await deliverResult(request, fields);
  expect(await sites.findOne({ id: order.siteId })).toEqual(published);

  const hide = await request.patch(api + "/visibility", { headers, data: { isPublished: false } });
  expect(hide.ok()).toBe(true);
  const hidden = await sites.findOne({ id: order.siteId });
  expect(hidden).toMatchObject({ isPaid: true, isPublished: false });
  await deliverResult(request, fields);

  expect(await orders.find({ siteId: order.siteId }).toArray()).toEqual([paid]);
  expect(await sites.findOne({ id: order.siteId })).toEqual(hidden);
  expect((await request.get(api)).status()).toBe(404);
});
