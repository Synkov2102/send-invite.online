import assert from "node:assert/strict";
import { test } from "node:test";
import { guessSalutation, parseGuestLine, parseGuestList } from "./guest-import";

test("a couple becomes one invitation for two people", () => {
  const guest = parseGuestLine("  Анна   и Сергей ");

  assert.equal(guest?.displayName, "Анна и Сергей");
  assert.equal(guest?.salutation, "Дорогие");
  assert.deepEqual(
    guest?.people.map((person) => person.name),
    ["Анна", "Сергей"],
  );
});

test("+N adds unnamed companions without changing the greeting", () => {
  const guest = parseGuestLine("Олег +1");

  assert.equal(guest?.displayName, "Олег");
  assert.equal(guest?.salutation, "Дорогой");
  assert.deepEqual(
    guest?.people.map((person) => person.name),
    ["Олег", ""],
  );
});

test("salutation guesses gender from the first name", () => {
  assert.equal(guessSalutation(["Мария"]), "Дорогая");
  assert.equal(guessSalutation(["Мария Петрова"]), "Дорогая");
  assert.equal(guessSalutation(["Илья"]), "Дорогой");
  assert.equal(guessSalutation(["Никита Ким"]), "Дорогой");
  assert.equal(guessSalutation(["Папа"]), "Дорогой");
  assert.equal(guessSalutation(["Дедушка Коля"]), "Дорогой");
  assert.equal(guessSalutation(["Лёша"]), "Дорогой");
  assert.equal(guessSalutation(["Мама"]), "Дорогая");
  assert.equal(guessSalutation(["Бабушка Валя"]), "Дорогая");
  assert.equal(guessSalutation(["Семья Ивановых"]), "Дорогие");
  assert.equal(guessSalutation(["Ольга", "Игорь"]), "Дорогие");
});

test("comma-separated families and blank lines", () => {
  const guests = parseGuestList("Ольга, Игорь, Маша\n\n   \nБабушка Валя\r\n");

  assert.equal(guests.length, 2);
  assert.equal(guests[0].people.length, 3);
  assert.equal(guests[1].salutation, "Дорогая");
});

test("party size is capped by the guest limit", () => {
  const guest = parseGuestLine("Пётр +40");

  assert.equal(guest?.people.length, 10);
});

test("a huge +N is capped before anything is built", () => {
  const started = Date.now();
  const guest = parseGuestLine("Олег +100000000000");

  assert.equal(guest?.people.length, 10);
  assert.ok(Date.now() - started < 100);
});
