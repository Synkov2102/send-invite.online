const { devices, webkit } = require("playwright/test");
const { test, expect } = require("./fixtures.cjs");
const { checkout } = require("./payment.cjs");
const { respond, dashboard } = require("./guest.cjs");
const { randomUUID } = require("node:crypto");
const { edit, login } = require("./editor.cjs");
const integration = process.env.E2E_MODE === "integration";

if (process.env.E2E_CRASH_MARKER) {
  test("Cleanup probe", async ({ page, db }) => {
    const { writeFileSync } = require("node:fs");
    const { checkResources } = require("./cleanup-recovery.cjs");
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await checkResources(process.env, process.env.E2E_CRASH_MARKER, true);
    writeFileSync(process.env.E2E_CRASH_READY, "", { flag: "wx" });
    await page.waitForEvent("close", { timeout: 0 });
  });
}

test("Создание, оплата, публикация и ответ гостя", async ({
  page,
  request,
  browser,
  baseURL,
  db,
}, info) => {
  const id = randomUUID().slice(0, 8);
  const errors = [];
  function watch(tab) {
    tab.on("pageerror", (error) => {
      if (new URL(tab.url()).origin === baseURL) errors.push(error.name);
    });
    tab.on("response", (response) => {
      const { origin, pathname } = new URL(response.url());
      if (origin === baseURL && pathname.startsWith("/api/") && response.status() >= 400)
        errors.push(response.status() + " " + pathname);
    });
  }
  watch(page);
  if (!integration)
    await page
      .context()
      .route(/^https?:\/\//, (route) =>
        new URL(route.request().url()).origin === process.env.FRONTEND_ORIGIN
          ? route.continue()
          : route.abort(),
      );
  const data = await test.step("Заполнение", () => edit(page, id));
  const pay = await test.step("Вход", () => login(page, db, id, integration));
  const site = await test.step("Оплата", () => checkout(page, pay, db, data, integration, request));
  const mixed = info.project.name === "mixed";
  const clientBrowser = mixed ? await webkit.launch() : browser;
  const guest = await clientBrowser.newPage({
    ...(mixed
      ? { ...devices["iPhone 13"], viewport: { width: 390, height: 844 } }
      : info.project.use),
    baseURL,
  });
  guest.setDefaultTimeout(15000);
  guest.setDefaultNavigationTimeout(60000);
  try {
    watch(guest);
    expect(await guest.context().cookies()).toEqual([]);
    const answer = await test.step("Ответ гостя", () => respond(guest, site, id, db));
    await test.step("Личный кабинет", () => dashboard(page, site, answer));
    expect(errors).toEqual([]);
  } finally {
    await guest.close();
    if (mixed) await clientBrowser.close();
  }
});
