"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { CoverType, TemplateKind } from "@/lib/invite-templates";
import type { InviteState } from "@/lib/invite-state";
import type { InviteVars } from "@/lib/invite-theme";
import type { getCalendarDays } from "@/lib/invite-date";

export type TemplateCalendarDays = ReturnType<typeof getCalendarDays>;

export type SharedTemplateViewProps = {
  calendarDays: TemplateCalendarDays;
  coverImage: string;
  invite: InviteState;
  inviteVars: InviteVars;
  portraitImage: string;
  siteId?: string;
  venueImage: string;
};

export type AlpineTemplateViewProps = SharedTemplateViewProps & {
  coverType: CoverType;
  ringColor: string;
};

type SharedTemplateKind = Exclude<TemplateKind, "alpine">;

export const alpineRenderer = dynamic(
  () => import("./alpine").then((module) => module.AlpineTemplate),
  { ssr: true },
);

export const sharedTemplateRenderers: Record<
  SharedTemplateKind,
  ComponentType<SharedTemplateViewProps>
> = {
  terra: dynamic(() => import("./terra").then((module) => module.TerraTemplate), { ssr: true }),
  ribbon: dynamic(() => import("./ribbon").then((module) => module.RibbonTemplate), { ssr: true }),
  sol: dynamic(() => import("./sol").then((module) => module.SolTemplate), { ssr: true }),
  lace: dynamic(() => import("./lace").then((module) => module.LaceTemplate), { ssr: true }),
  villa: dynamic(() => import("./villa").then((module) => module.VillaTemplate), { ssr: true }),
  cinema: dynamic(() => import("./cinema").then((module) => module.CinemaTemplate), { ssr: true }),
  voyage: dynamic(() => import("./voyage").then((module) => module.VoyageTemplate), { ssr: true }),
  petal: dynamic(() => import("./petal").then((module) => module.PetalTemplate), { ssr: true }),
  aqua: dynamic(() => import("./aqua").then((module) => module.AquaTemplate), { ssr: true }),
  chapter: dynamic(() => import("./chapter").then((module) => module.ChapterTemplate), {
    ssr: true,
  }),
  chrome: dynamic(() => import("./chrome").then((module) => module.ChromeTemplate), {
    ssr: true,
  }),
  clarity: dynamic(() => import("./clarity").then((module) => module.ClarityTemplate), {
    ssr: true,
  }),
  crimson: dynamic(() => import("./crimson").then((module) => module.CrimsonTemplate), {
    ssr: true,
  }),
  electric: dynamic(() => import("./electric").then((module) => module.ElectricTemplate), {
    ssr: true,
  }),
  heirloom: dynamic(() => import("./heirloom").then((module) => module.HeirloomTemplate), {
    ssr: true,
  }),
  glass: dynamic(() => import("./glass").then((module) => module.GlassTemplate), { ssr: true }),
  nineties: dynamic(() => import("./nineties").then((module) => module.NinetiesTemplate), {
    ssr: true,
  }),
  editorial: dynamic(() => import("./editorial").then((module) => module.EditorialTemplate), {
    ssr: true,
  }),
  manor: dynamic(() => import("./manor").then((module) => module.ManorTemplate), {
    ssr: true,
  }),
  memoir: dynamic(() => import("./memoir").then((module) => module.MemoirTemplate), {
    ssr: true,
  }),
  minimal: dynamic(() => import("./minimal").then((module) => module.MinimalTemplate), {
    ssr: true,
  }),
  scribble: dynamic(() => import("./scribble").then((module) => module.ScribbleTemplate), {
    ssr: true,
  }),
  silk: dynamic(() => import("./silk").then((module) => module.SilkTemplate), { ssr: true }),
  skazka: dynamic(() => import("./skazka").then((module) => module.SkazkaTemplate), {
    ssr: true,
  }),
  thread: dynamic(() => import("./thread").then((module) => module.ThreadTemplate), {
    ssr: true,
  }),
  velvet: dynamic(() => import("./velvet").then((module) => module.VelvetTemplate), {
    ssr: true,
  }),
};
