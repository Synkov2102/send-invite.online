import type { CSSProperties } from "react";
import type { TemplateKind } from "@/lib/invite-templates";
import type { InviteSitePalette } from "@/lib/invite-site-types";

export type { InvitePalette, InvitePalettePreset } from "@/lib/invite-palette-catalog";
export {
  getPalettePreset,
  invitePaletteCatalog,
  invitePalettePresets,
} from "@/lib/invite-palette-catalog";
export {
  getRecommendedPaletteIds,
  getTemplatePalettes,
  isRecommendedPaletteForTemplate,
  resolveTemplatePaletteId,
} from "@/lib/template-palettes";

export type InviteVars = CSSProperties & {
  "--invite-bg": string;
  "--invite-surface": string;
  "--invite-ink": string;
  "--invite-photo-text": string;
  "--invite-muted": string;
  "--invite-accent": string;
  "--invite-line": string;
  "--invite-veil": string;
};

export const inviteImages = {
  cover: "/images/wedding-mountain-cover.webp",
  portrait: "/images/wedding-mountain-portrait.webp",
  venue: "/images/wedding-mountain-cover.webp",
} as const;

export const skazkaImages = {
  cover: "/images/skazka-lubok-cover.webp",
  portrait: "/images/skazka-lubok-portrait.webp",
  venue: "/images/skazka-lubok-venue.webp",
} as const;

export const alpineImages = {
  cover: "/images/alpine-rings-cover.webp",
  portrait: "/images/alpine-rings-portrait.webp",
  venue: "/images/alpine-rings-venue.webp",
} as const;

export const aquaImages = {
  cover: "/images/lagoon-wave-cover.webp",
  portrait: "/images/lagoon-wave-portrait.webp",
  venue: "/images/lagoon-wave-venue.webp",
} as const;

export const silkImages = {
  cover: "/images/silk-wedding-cover.webp",
  portrait: "/images/silk-wedding-rings.webp",
  venue: "/images/silk-wedding-venue.webp",
} as const;

export const cinemaImages = {
  cover: "/images/quiet-cinema-cover.webp",
  portrait: "/images/quiet-cinema-portrait.webp",
  venue: "/images/quiet-cinema-venue.webp",
} as const;

export const clarityImages = {
  cover: "/images/clarity-editorial-cover.webp",
  portrait: "/images/clarity-editorial-portrait.webp",
  venue: "/images/clarity-editorial-venue.webp",
} as const;

export const minimalImages = {
  cover: "/images/minimal-paper-couple.webp",
  portrait: "/images/minimal-paper-couple-closing.webp",
  venue: "/images/minimal-paper-venue.webp",
} as const;

export const electricImages = {
  cover: "/images/electric-wedding-cover.webp",
  portrait: "/images/electric-wedding-portrait.webp",
  venue: "/images/clarity-wedding-venue.webp",
} as const;

export const editorialImages = {
  cover: "/images/editorial-vow-cover.webp",
  portrait: "/images/editorial-vow-portrait.webp",
  venue: "/images/editorial-vow-venue.webp",
} as const;

export const chromeImages = {
  cover: "/images/chrome-affair-cover.webp",
  portrait: "/images/chrome-affair-portrait.webp",
  venue: "/images/chrome-affair-venue.webp",
} as const;

export const chapterImages = {
  cover: "/images/chapter-ticket-cover-back-view.webp",
  portrait: "/images/chapter-ticket-portrait-back-view.webp",
  venue: "/images/chapter-ticket-venue.webp",
} as const;

export const manorImages = {
  cover: "/images/manor-stripe-cover.webp",
  portrait: "/images/manor-stripe-portrait.webp",
  venue: "/images/manor-stripe-venue.webp",
} as const;

export const memoirImages = {
  cover: "/images/midnight-memoir-cover.webp",
  portrait: "/images/midnight-memoir-portrait.webp",
  venue: "/images/midnight-memoir-venue.webp",
} as const;

export const crimsonImages = {
  cover: "/images/crimson-editorial-cover.webp",
  portrait: "/images/crimson-editorial-portrait.webp",
  venue: "/images/crimson-editorial-venue.webp",
} as const;

export const velvetImages = {
  cover: "/images/velvet-ticket-cover.webp",
  portrait: "/images/velvet-ticket-portrait.webp",
  venue: "/images/velvet-ticket-venue.webp",
} as const;

export const threadImages = {
  cover: "/images/red-thread-cover.webp",
  portrait: "/images/red-thread-portrait.webp",
  venue: "/images/red-thread-venue.webp",
} as const;

export const heirloomImages = {
  cover: "/images/heirloom-silver-cover.webp",
  portrait: "/images/heirloom-silver-portrait.webp",
  venue: "/images/heirloom-silver-venue.webp",
} as const;

export const ninetiesImages = {
  cover: "/images/nineties-carpet-cover.webp",
  portrait: "/images/nineties-carpet-portrait.webp",
  venue: "/images/nineties-carpet-venue.webp",
} as const;

export const glassImages = {
  cover: "/images/glass-flower-cover.webp",
  portrait: "/images/glass-flower-portrait.webp",
  venue: "/images/glass-flower-venue.webp",
} as const;

export const scribbleImages = {
  cover: "/images/handwritten-note-cover.webp",
  portrait: "/images/handwritten-note-portrait.webp",
  venue: "/images/handwritten-note-venue.webp",
} as const;

export const villaImages = {
  cover: "/images/villa-amore-cover.webp",
  portrait: "/images/villa-amore-portrait.webp",
  venue: "/images/villa-amore-venue.webp",
} as const;

export type TemplateImageSet = { cover: string; portrait: string; venue: string };

export const voyageImages = {
  cover: "/images/voyage-ticket-cover.webp",
  portrait: "/images/voyage-ticket-portrait.webp",
  venue: "/images/voyage-ticket-venue.webp",
} as const;

export const petalImages = {
  cover: "/images/petal-party-cover.webp",
  portrait: "/images/petal-party-portrait.webp",
  venue: "/images/petal-party-venue-modern.webp",
} as const;

/** Единственное место, куда нужно добавить новый TemplateKind — потребители (редактор, живой рендерер) берут картинки только отсюда. */
export const laceImages = {
  cover: "/images/lace-letter-cover.webp",
  portrait: "/images/lace-letter-portrait.webp",
  venue: "/images/lace-letter-venue.webp",
} as const;

export const solImages = {
  cover: "/images/sol-letter-cover-v2.webp",
  portrait: "/images/sol-letter-portrait-v2.webp",
  venue: "/images/sol-letter-venue.webp",
} as const;

export const ribbonImages = {
  cover: "/images/burgundy-ribbon-cover.webp",
  portrait: "/images/burgundy-ribbon-portrait.webp",
  venue: "/images/burgundy-ribbon-venue.webp",
} as const;

export const terraImages = {
  cover: "/images/terracotta-forever-cover.webp",
  portrait: "/images/terracotta-forever-portrait.webp",
  venue: "/images/terracotta-forever-venue.webp",
} as const;

export const templateImagesByKind: Record<TemplateKind, TemplateImageSet> = {
  terra: terraImages,
  ribbon: ribbonImages,
  sol: solImages,
  lace: laceImages,
  villa: villaImages,
  voyage: voyageImages,
  petal: petalImages,
  alpine: alpineImages,
  aqua: aquaImages,
  chapter: chapterImages,
  chrome: chromeImages,
  clarity: clarityImages,
  cinema: cinemaImages,
  crimson: crimsonImages,
  editorial: editorialImages,
  electric: electricImages,
  manor: manorImages,
  memoir: memoirImages,
  minimal: minimalImages,
  scribble: scribbleImages,
  silk: silkImages,
  skazka: skazkaImages,
  heirloom: heirloomImages,
  nineties: ninetiesImages,
  glass: glassImages,
  thread: threadImages,
  velvet: velvetImages,
};

const ringColors = {
  gold: "#d7a83a",
  silver: "#d8dbe0",
} as const;

export const defaultCustomPalette: InviteSitePalette & {
  id: string;
  label: string;
  mood: string;
} = {
  id: "custom",
  label: "Своя",
  mood: "Настроенная вручную",
  background: "#e4e7e1",
  surface: "#fffaf2",
  ink: "#34342f",
  photoText: "#ffffff",
  muted: "#7d7d74",
  accent: "#8b7960",
  line: "#d8d1c2",
  veil: "rgba(255, 250, 242, 0.84)",
};

export function createInviteVars(palette: InviteSitePalette): InviteVars {
  return {
    "--invite-accent": palette.accent,
    "--invite-bg": palette.background,
    "--invite-ink": palette.ink,
    "--invite-line": palette.line,
    "--invite-muted": palette.muted,
    "--invite-photo-text": palette.photoText,
    "--invite-surface": palette.surface,
    "--invite-veil": palette.veil,
  };
}

export function hexToRgba(hex: string, alpha: number) {
  const normalized = hex.replace("#", "");
  const value =
    normalized.length === 3
      ? normalized
          .split("")
          .map((item) => item + item)
          .join("")
      : normalized;
  const red = parseInt(value.slice(0, 2), 16);
  const green = parseInt(value.slice(2, 4), 16);
  const blue = parseInt(value.slice(4, 6), 16);

  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

export function mixHexColors(from: string, to: string, amount: number) {
  const read = (hex: string) => {
    const value = hex.replace("#", "");

    return {
      blue: parseInt(value.slice(4, 6), 16),
      green: parseInt(value.slice(2, 4), 16),
      red: parseInt(value.slice(0, 2), 16),
    };
  };
  const start = read(from);
  const end = read(to);
  const mix = (a: number, b: number) => Math.round(a + (b - a) * amount);
  const toHex = (value: number) => value.toString(16).padStart(2, "0");

  return `#${toHex(mix(start.red, end.red))}${toHex(mix(start.green, end.green))}${toHex(
    mix(start.blue, end.blue),
  )}`;
}

export function createRingColor(ringMetal: string | number) {
  return mixHexColors(ringColors.gold, ringColors.silver, Number(ringMetal) / 100);
}
