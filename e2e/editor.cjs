const { expect } = require("playwright/test");
const { readFileSync } = require("node:fs");
const { createTestSession } = require("./fixtures.cjs");
const track = "/api/catalog-music/invitation-wedding-leberch-375839";
const button = (page, name) => page.getByRole("button", { name, exact: true });
const field = (page, name) => page.getByLabel(name, { exact: true });
const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

async function edit(page, id) {
  await page.goto("/");
  await button(page, "Понятно").click({ timeout: 45000 });
  await page.locator('a[href="#templates"]').filter({ hasText: "Выбрать шаблон" }).first().click();
  await page
    .locator('#templates a[href*="template=alpine-rings"]:not([aria-label])')
    .first()
    .click({ timeout: 45000 });
  const start = button(page, "Редактировать");
  const mobile = page.viewportSize().width < 900;
  if (mobile) await start.tap({ timeout: 60000 });
  else await start.click({ timeout: 60000 });
  const data = {
    groom: "Марк",
    bride: "Элина",
    date: inDays(90),
    time: "16:00",
    venue: "Веранда " + id,
    address: "Садовая, 12",
    musicUrl: track,
  };
  const next = () => button(page, "Следующий").click();
  for (const [label, key] of Object.entries({
    Жених: "groom",
    Невеста: "bride",
    Дата: "date",
    Время: "time",
    Площадка: "venue",
    Адрес: "address",
  })) {
    await field(page, label).fill(data[key]);
  }
  await next();
  await field(page, "Название события 1").fill("Сбор друзей");
  await next();
  await page.getByRole("checkbox", { name: /Форма подтверждения/ }).check();
  await field(page, "Ответить до").fill(inDays(75));
  await field(page, "Текст вопроса").first().fill("Придёте на праздник?");
  await field(page, "Вариант 1").first().fill("Да, обязательно");
  await next();
  const upload = page.locator('input[accept*="image"]').first();
  await upload.setInputFiles({
    name: "couple.jpg",
    mimeType: "image/jpeg",
    buffer: readFileSync("frontend/public/images/wedding-invitation-og.jpg"),
  });
  await expect(page.getByRole("button", { name: "Сбросить фото пары 1" })).toBeEnabled();
  await page.getByRole("checkbox", { name: /Музыка в приглашении/ }).check();
  await page.getByRole("button", { name: /^Приглашение.*leberch/ }).click();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const saved = JSON.parse(localStorage.getItem("invite.editor.draft.v1") || "null");
        return saved?.invite.coverImageUrl?.startsWith("data:image/") && saved.invite.musicUrl;
      }),
    )
    .toBe(track);
  await next();
  await next();
  await expect(page.getByText("Приглашение готово", { exact: true })).toBeVisible();
  const preview = page.getByRole("button", {
    name: /^(На весь экран|Открыть предпросмотр на весь экран)$/,
  });
  if (mobile) await preview.tap();
  else await preview.click();
  await expect(page.getByLabel("Полноэкранный предпросмотр")).toContainText(data.venue);
  await button(page, "Вернуться в редактор").click();
  return data;
}

async function login(page, db, id, integration) {
  const terms = page.locator("#editor-purchase-terms");
  await terms.check();
  const pay = page.getByRole("button", { name: /^Оплатить / });
  await pay.click();
  const login = page.getByRole("link", { name: "Войти через Яндекс" });
  await expect(login).toBeVisible();
  const target = new URL(page.url()).searchParams.get("returnTo");
  expect(target).toBe("/editor?template=alpine-rings&step=publish");
  expect(new URL(await login.getAttribute("href"), page.url()).searchParams.get("returnTo")).toBe(
    target,
  );
  if (integration) {
    console.log("Войдите через Яндекс в открытом браузере. На вход отведено 4 минуты.");
    await login.click();
    await page.waitForURL(process.env.FRONTEND_ORIGIN + target, { timeout: 240000 });
  } else {
    const session = await createTestSession(db, id);
    await page.context().addCookies([
      {
        name: "invite_session",
        value: session.token,
        url: process.env.FRONTEND_ORIGIN,
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    await page.goto(target);
    const me = await page.request.get("/api/auth/me");
    expect((await me.json()).user?.id).toBe(session.user.id);
  }
  await expect(terms).toBeChecked();
  const email = page.locator("#editor-receipt-email");
  if (await email.isVisible()) {
    if (!process.env.E2E_RECEIPT_EMAIL)
      throw Error("В аккаунте нет почты. Задайте E2E_RECEIPT_EMAIL в .env.e2e.");
    await email.fill(process.env.E2E_RECEIPT_EMAIL);
  }
  return pay;
}
module.exports = { edit, login };
