const { expect } = require("playwright/test");
async function respond(guest, site, id, db) {
  const guestName = "Анна " + id;
  const api = "/api/sites/" + site.id;
  const response = await guest.request.get(api);
  expect(response.status()).toBe(200);
  const { invite } = await response.json();
  expect(invite.musicUrl).toBe(site.invite.musicUrl);
  expect(new URL(invite.coverImageUrl, process.env.FRONTEND_ORIGIN).pathname).toBe(
    api + "/images/cover",
  );
  expect((await guest.request.get(invite.coverImageUrl)).status()).toBe(200);
  await guest.goto("/invite/sites/" + site.id, { waitUntil: "domcontentloaded" });
  // The server-rendered music button is visible before React attaches the tap handler.
  await expect(guest.getByRole("article")).toHaveCSS("opacity", "1");
  const section = guest.locator('[data-invite-section="rsvp"]');
  await expect(guest.locator("h1").first()).toContainText(site.invite.groom);
  await expect(guest.locator("h1").first()).toContainText(site.invite.bride);
  const date = new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(site.invite.date + "T12:00:00"));
  await expect(guest.locator('[data-invite-section="hero"]')).toContainText(date);
  await expect(guest.locator('[data-invite-section="location"]')).toContainText(
    site.invite.address,
  );
  const image = guest.getByAltText("Свадебное фото пары");
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() => image.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  expect(await guest.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  await expect(guest.getByText(site.invite.venue).first()).toBeVisible();
  await expect(guest.getByText("Сбор друзей", { exact: true }).first()).toBeVisible();
  const audio = guest.locator("audio").first();
  if (await audio.evaluate((player) => player.paused)) {
    const play = guest.getByRole("button", { name: "Включить музыку" });
    if (guest.viewportSize().width < 900) await play.tap();
    else await play.click();
  }
  await expect(guest.getByRole("button", { name: "Отключить музыку" })).toBeVisible();
  await expect.poll(() => audio.evaluate((player) => player.currentTime)).toBeGreaterThan(0);
  await expect(section).toContainText("Придёте на праздник?");
  await section.locator('[name="guestName"]').fill(guestName);
  const choices = invite.rsvpQuestions.map((q) => q.options[0]);
  expect(choices[0]).toBe("Да, обязательно");
  for (const choice of choices) await section.getByText(choice, { exact: true }).first().click();
  await section.locator('input[type="checkbox"][required]').check();
  const [submitted] = await Promise.all([
    guest.waitForResponse("**" + api + "/responses"),
    section.getByRole("button", { name: "Отправить ответ" }).click(),
  ]);
  expect(submitted.ok()).toBe(true);
  await expect(section.getByText(/Спасибо! Ваш ответ сохранен/)).toBeVisible();
  const saved = await db.collection("invite_responses").find({ siteId: site.id }).toArray();
  expect(saved).toHaveLength(1);
  expect(saved[0]).toMatchObject({
    guestName,
    answers: choices.map((value, questionIndex) => ({ questionIndex, values: [value] })),
  });
  return { guestName, choices };
}
async function dashboard(page, site, { guestName, choices }) {
  await page.goto("/dashboard");
  for (let i = 0; i < 2; i++) {
    if (i) await page.reload();
    const card = page
      .locator("section")
      .filter({ has: page.locator('a[href*="' + site.id + '"]') })
      .filter({ has: page.getByRole("heading", { name: "Марк & Элина" }) })
      .last();
    await expect(card).toContainText("Опубликован");
    await expect(card.getByText("Ответов гостей", { exact: false })).toContainText("1");
    await card.getByRole("button", { name: "Посмотреть ответы" }).click();
    const row = page.getByRole("row").filter({ hasText: guestName });
    await expect(row).toBeVisible();
    for (const choice of choices)
      await expect(row.getByRole("cell", { name: choice, exact: true })).toBeVisible();
  }
}
module.exports = { respond, dashboard };
