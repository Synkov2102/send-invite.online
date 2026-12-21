const { createHash, randomUUID } = require("node:crypto");
const { createServer } = require("node:http");
const { expect } = require("playwright/test");
const env = process.env;
const resultPath = "/api/payments/robokassa/result";
const gateway = "https://auth.robokassa.ru/Merchant/Index.aspx";
const sign = (...values) =>
  createHash(env.ROBOKASSA_HASH_ALGORITHM).update(values.join(":")).digest("hex");

function callbackFields(fields, password) {
  const { OutSum, InvId, Shp_order } = fields;
  return {
    OutSum,
    InvId,
    Shp_order,
    SignatureValue: sign(OutSum, InvId, password, "Shp_order=" + Shp_order),
  };
}

async function deliverResult(request, fields) {
  const result = await request.post(resultPath, {
    form: callbackFields(fields, env.ROBOKASSA_TEST_PASSWORD2),
    maxRedirects: 0,
  });
  expect(result.ok()).toBe(true);
  expect(await result.text()).toBe("OK" + fields.InvId);
}

function verifyForm(req, order) {
  expect(req.method()).toBe("POST");
  const params = new URLSearchParams(req.postData());
  const fields = Object.fromEntries(params);
  expect(params.size).toBe(Object.keys(fields).length);
  const success = env.FRONTEND_ORIGIN + "/payment/success?order=" + order.id;
  const fail = env.FRONTEND_ORIGIN + "/payment/fail?order=" + order.id;
  expect(fields.IsTest).toBe("1");
  expect(fields.MerchantLogin === env.ROBOKASSA_MERCHANT_LOGIN).toBe(true);
  expect(fields.Email === order.email && !!order.email).toBe(true);
  expect(fields.InvId).toBe(String(order.invId));
  expect(fields.OutSum).toBe(order.amount);
  expect(fields.Shp_order).toBe(order.id);
  expect(fields.SuccessUrl2).toBe(success);
  expect(fields.FailUrl2).toBe(fail);
  expect(fields.SuccessUrl2Method).toBe("GET");
  expect(fields.FailUrl2Method).toBe("GET");
  const receipt = JSON.parse(decodeURIComponent(fields.Receipt));
  expect(receipt.items).toEqual([
    expect.objectContaining({ quantity: 1, sum: Number(order.amount), name: fields.Description }),
  ]);
  const signature = sign(
    fields.MerchantLogin,
    fields.OutSum,
    fields.InvId,
    fields.Receipt,
    success,
    "GET",
    fail,
    "GET",
    env.ROBOKASSA_TEST_PASSWORD1,
    "Shp_order=" + order.id,
  );
  expect(signature === fields.SignatureValue.toLowerCase()).toBe(true);
  return fields;
}

// Only this POST endpoint is exposed through the integration tunnel.
async function observeResult(order) {
  let received = false;
  const server = createServer(async (req, res) => {
    if (req.url !== resultPath || req.method !== "POST") return res.writeHead(404).end();
    try {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 32768) return res.writeHead(413).end();
      }
      const params = new URLSearchParams(body);
      if (params.get("Shp_order") !== order.id || params.get("InvId") !== String(order.invId))
        return res.writeHead(400).end();
      const response = await fetch(env.FRONTEND_ORIGIN + resultPath, {
        method: "POST",
        body: params,
        redirect: "error",
      });
      const reply = await response.text();
      if (response.ok && reply === "OK" + order.invId) received = true;
      res.writeHead(response.status, { "Content-Type": "text/plain" }).end(reply);
    } catch {
      res.writeHead(502).end();
    }
  });
  await new Promise((resolve, reject) =>
    server.once("error", reject).listen(3102, "127.0.0.1", resolve),
  );
  return { received: () => received, close: () => server.close() };
}

async function checkout(page, pay, db, data, integration, request) {
  const price = Number((await pay.innerText()).replace(/\D/g, ""));
  expect(price).toBeGreaterThan(0);
  let intercepted;
  let verified = false;
  await page.context().route(
    (url) => url.origin !== env.FRONTEND_ORIGIN,
    (route) => {
      if (verified && integration) return route.continue();
      if (!intercepted && route.request().url() === gateway) {
        intercepted = route;
        return;
      }
      return route.abort();
    },
  );
  const [response] = await Promise.all([
    page.waitForResponse("**/api/payments/checkout"),
    pay.click({ noWaitAfter: true }),
  ]);
  expect(response.ok()).toBe(true);
  const { order: summary } = await response.json();
  await expect.poll(() => !!intercepted).toBe(true);
  let observer;
  try {
    const order = await db.collection("payment_orders").findOne({ id: summary.id });
    const { siteId } = order;
    expect(summary).toMatchObject({ siteId, status: "pending", amount: order.amount });
    expect(
      await db
        .collection("sites")
        .countDocuments({ ownerId: order.ownerId, "invite.venue": data.venue }),
    ).toBe(1);
    expect(order.status).toBe("pending");
    expect(Number(order.amount)).toBe(price);
    const fields = verifyForm(intercepted.request(), order);
    const site = await db.collection("sites").findOne({ id: siteId });
    expect(site).toMatchObject({
      ownerId: order.ownerId,
      isPaid: false,
      isPublished: false,
      templateId: "alpine-rings",
      invite: data,
    });
    expect(
      site.invite.coverImageUrl.startsWith("s3://" + env.S3_BUCKET + "/invite-images/cover/"),
    ).toBe(true);
    const api = "/api/sites/" + siteId;
    expect((await request.get(api)).status()).toBe(404);
    expect(
      (
        await request.post(api + "/responses", {
          data: { guestName: "Проверка", responseKey: randomUUID(), answers: [] },
        })
      ).status(),
    ).toBe(404);
    const url = "/invite/sites/" + siteId;
    const before = await request.get(url);
    expect(await before.text()).not.toContain(data.venue);
    expect([200, 404]).toContain(before.status());
    if (integration) {
      observer = await observeResult(order);
      console.log("Подтвердите тестовую оплату в Robokassa и вернитесь в магазин.");
      verified = true;
      await intercepted.continue();
      await expect.poll(observer.received, { timeout: 240000 }).toBe(true);
    } else {
      await deliverResult(request, fields);
      await checkPublished(db, order);
      // WebKit cannot fulfill an intercepted request with a 303 redirect.
      await intercepted.fulfill({
        contentType: "text/html; charset=utf-8",
        body: '<a href="' + fields.SuccessUrl2 + '">Return to shop</a>',
      });
      await page.getByRole("link", { name: "Return to shop" }).click();
    }
    await expect(page.getByRole("heading", { name: "Сайт опубликован" })).toBeVisible({
      timeout: integration ? 180000 : 45000,
    });
    await checkPublished(db, order);
    const status = await request.get("/api/payments/orders/" + order.id + "/status");
    expect(await status.json()).toMatchObject({ status: "paid", siteId, siteUrl: url });
    await expect(page.getByRole("link", { name: "Открыть приглашение" })).toHaveAttribute(
      "href",
      url,
    );
    return site;
  } catch (error) {
    await intercepted.abort().catch(() => {});
    throw error;
  } finally {
    observer?.close();
  }
}

async function checkPublished(db, order) {
  const orders = await db.collection("payment_orders").find({ siteId: order.siteId }).toArray();
  expect(orders.map((o) => [o.id, o.status])).toEqual([[order.id, "paid"]]);
  expect(
    await db
      .collection("sites")
      .countDocuments({ id: order.siteId, isPaid: true, isPublished: true }),
  ).toBe(1);
}
module.exports = { checkout, callbackFields, deliverResult };
