import assert from "node:assert/strict";
import { test } from "node:test";
import { cssColorToHex, DARK_HALL_THEME, getHall3DTheme, getReadableInk } from "./hall-3d-theme";

const palette = {
  accent: "#870d29",
  background: "#fff6ef",
  id: "burgundy",
  ink: "#292220",
  label: "Бордо",
  line: "#d8c8bd",
  mood: "",
  muted: "#7a6a63",
  photoText: "#ffffff",
  surface: "#ffffff",
  veil: "#000000",
};

test("computed colours become hex, transparent ones are skipped", () => {
  assert.equal(cssColorToHex("rgb(255, 246, 239)"), "#fff6ef");
  assert.equal(cssColorToHex("rgba(41, 34, 32, 0.9)"), "#292220");
  assert.equal(cssColorToHex("rgb(41 34 32 / 1)"), "#292220");
  assert.equal(cssColorToHex("rgba(0, 0, 0, 0)"), null);
  assert.equal(cssColorToHex("color(srgb 1 1 1)"), null);
});

test("a light invitation gets a light hall with its accent on the guest's table", () => {
  const theme = getHall3DTheme(palette);

  assert.equal(theme.background, "#fff6ef");
  assert.equal(theme.accent, "#870d29");
  assert.equal(theme.accentText, "#ffffff");
  assert.equal(theme.isLight, true);
  assert.notEqual(theme.hallFloor, theme.background);
});

test("no palette or a non-hex colour falls back to the dark studio look", () => {
  assert.equal(getHall3DTheme(null), DARK_HALL_THEME);
  assert.equal(getHall3DTheme({ ...palette, accent: "red" }), DARK_HALL_THEME);
});

test("dark text on a dark frame gives way to light ink; readable text is kept", () => {
  assert.equal(getReadableInk("#6c1c22", "#161313"), "#ffffff");
  assert.equal(getReadableInk("#fff6ef", "#f0e6e0"), "#1a1a1a");
  assert.equal(getReadableInk("#fff6ef", "#292220"), "#292220");
  // Dark teal on pale sage reads fine (≈10:1) and must stay the template's own.
  assert.equal(getReadableInk("#dfe7e3", "#18363a"), "#18363a");
});
