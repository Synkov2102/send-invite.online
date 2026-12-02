import { mixHexColors } from "@/lib/invite-theme";
import type { InviteSitePalette } from "@/lib/invite-site-types";

/** Colours of the 3D hall; labels are styled from the same set through CSS variables. */
export type Hall3DTheme = {
  accent: string;
  /** Text on an accent label. */
  accentText: string;
  /** Scene background and the floor around the hall. */
  background: string;
  bar: string;
  chair: string;
  danceFloor: string;
  frame: string;
  /** The hall's own floor, a step off the background. */
  hallFloor: string;
  /** Labels: dark pill on a light scene and the other way round. */
  labelBackground: string;
  labelText: string;
  /** Light scenes need more fill light than the dark one. */
  isLight: boolean;
  stage: string;
  table: string;
  /** Thin kerb along the hall's outline: clearly off the floor, not a black frame. */
  wall: string;
};

/** 3D minimal: the dark studio look used in the planner. */
export const DARK_HALL_THEME: Hall3DTheme = {
  accent: "#ffffff",
  accentText: "#0a0a0a",
  background: "#070707",
  bar: "#5e5e5e",
  chair: "#6b6b6b",
  danceFloor: "#d9d9d9",
  frame: "#9a9a9a",
  hallFloor: "#171717",
  isLight: false,
  labelBackground: "rgba(10, 10, 10, 0.62)",
  labelText: "rgba(255, 255, 255, 0.82)",
  stage: "#3d3d3d",
  table: "#8f8f8f",
  wall: "#bdbdbd",
};

const HEX = /^#[0-9a-f]{6}$/i;

/**
 * The hall in the invitation's own colours: floor and tables from its
 * background, surface and ink, the guest's table in its accent.
 */
export function getHall3DTheme(palette: InviteSitePalette | null): Hall3DTheme {
  // Custom palettes are hex too, but fall back rather than draw garbage.
  if (
    !palette ||
    ![palette.accent, palette.background, palette.ink, palette.surface].every((color) =>
      HEX.test(color),
    )
  ) {
    return DARK_HALL_THEME;
  }

  const { accent, background, ink, surface } = palette;

  return {
    accent,
    // The palette's ink if it reads on the accent, else plain white or dark.
    accentText: getReadableInk(accent, ink),
    background,
    bar: mixHexColors(background, ink, 0.45),
    chair: mixHexColors(surface, ink, 0.5),
    danceFloor: mixHexColors(surface, accent, 0.16),
    frame: mixHexColors(background, ink, 0.4),
    hallFloor: mixHexColors(background, ink, 0.07),
    // WCAG luminance 0.29 splits the template backgrounds as the earlier quick formula did.
    isLight: relativeLuminance(background) > 0.29,
    labelBackground: ink,
    labelText: background,
    stage: mixHexColors(background, ink, 0.55),
    // Tables a clear step darker than the floor, chairs darker still, so they don't melt into it.
    table: mixHexColors(surface, ink, 0.3),
    wall: mixHexColors(background, ink, 0.5),
  };
}

/** WCAG relative luminance: channels linearised first. */
function relativeLuminance(hex: string) {
  const value = parseInt(hex.slice(1), 16);
  const channel = (shift: number) => {
    const srgb = ((value >> shift) & 255) / 255;

    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };

  return 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0);
}

/** WCAG contrast ratio of two hex colours, 1–21. */
function contrast(a: string, b: string) {
  const [light, dark] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);

  return (light + 0.05) / (dark + 0.05);
}

/**
 * The template's text colour if it reads on the backdrop; otherwise plain light or
 * dark ink. Some templates set dark text for paper cards but put sections straight
 * on a dark frame.
 */
export function getReadableInk(backdrop: string, text: string) {
  if (contrast(backdrop, text) >= 4.5) {
    return text;
  }

  return contrast(backdrop, "#ffffff") >= contrast(backdrop, "#1a1a1a") ? "#ffffff" : "#1a1a1a";
}

/** "rgb(…)"/"rgba(…)" from getComputedStyle as hex; null for transparent or other formats. */
export function cssColorToHex(value: string) {
  const match = value.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,/]+([\d.]+))?\s*\)$/);

  if (!match || (match[4] !== undefined && Number(match[4]) < 0.5)) {
    return null;
  }

  return `#${match
    .slice(1, 4)
    .map((channel) => Number(channel).toString(16).padStart(2, "0"))
    .join("")}`;
}

/** The colour actually behind an element: the first ancestor with a solid background. */
export function getBackdropColor(element: HTMLElement) {
  for (let node: HTMLElement | null = element; node; node = node.parentElement) {
    const color = cssColorToHex(getComputedStyle(node).backgroundColor);

    if (color) {
      return color;
    }
  }

  return null;
}
