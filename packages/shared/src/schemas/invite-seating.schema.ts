import { z } from "zod";
import { INVITE_GUEST_LIMITS } from "../field-limits";
import { boundedString, toParsed } from "./zod-helpers";

const limits = INVITE_GUEST_LIMITS;

export const INVITE_TABLE_SHAPES = ["round", "square", "rect"] as const;

/** Table length on the plan, percent of the hall's width. */
export const INVITE_TABLE_WIDTH_RANGE = { max: 60, min: 5 } as const;

/**
 * Hall plan coordinates. With `hall` set they are metres from the hall's top-left
 * corner; plans saved before that are in percent of a 16:10 hall.
 */
const hallCoordinate = z.number().min(0).max(100);

export const INVITE_HALL_CORNERS = ["nw", "ne", "sw", "se"] as const;

const hallPoint = z.object({ x: hallCoordinate, y: hallCoordinate });

/**
 * Real size of the plan in metres. `outline` is the hall's walls as a polygon
 * inside it (corners in metres); without one the hall is the whole rectangle.
 */
export const inviteHallSchema = z.object({
  /** Legacy L-shape from an early build; read only to turn it into an outline. */
  cutout: z
    .object({
      corner: z.enum(INVITE_HALL_CORNERS),
      length: z.number().min(1).max(99),
      width: z.number().min(1).max(99),
    })
    .optional(),
  length: z.number().min(5).max(100),
  outline: z.array(hallPoint).min(3).max(limits.hallOutlinePoints).optional(),
  width: z.number().min(5).max(100),
});

export const inviteTableSchema = z.object({
  capacity: z.number().int().min(1).max(limits.tableCapacityMax),
  id: z.string().min(1).max(64),
  name: boundedString(limits.tableName).trim().min(1),
  // Optional: tables saved before the hall plan existed have neither.
  shape: z.enum(INVITE_TABLE_SHAPES).optional(),
  x: hallCoordinate.optional(),
  y: hallCoordinate.optional(),
  /** Degrees clockwise; absent means not turned. */
  rotation: z.number().min(0).max(360).optional(),
  /** Diameter or length in metres set by the owner; absent means sized by seats. */
  size: z.number().min(0.5).max(20).optional(),
  /** Legacy: stretched length in % of a 16:10 hall, read only to convert old plans. */
  width: z.number().min(INVITE_TABLE_WIDTH_RANGE.min).max(INVITE_TABLE_WIDTH_RANGE.max).optional(),
});

/** Landmarks of the hall: guests find their table by them. */
export const INVITE_HALL_OBJECT_KINDS = ["stage", "dancefloor", "entrance", "bar"] as const;

/** Size on the plan: metres with `hall` set, percent in older plans. */
const hallSpan = z.number().min(0.3).max(100);

export const inviteHallObjectSchema = z.object({
  height: hallSpan,
  id: z.string().min(1).max(64),
  kind: z.enum(INVITE_HALL_OBJECT_KINDS),
  /** Own caption, e.g. «Фотозона»; empty means the kind's default name. */
  label: boundedString(limits.hallObjectLabel).trim().optional(),
  rotation: z.number().min(0).max(360).optional(),
  width: hallSpan,
  x: hallCoordinate,
  y: hallCoordinate,
});

/** personId → tableId. People from deleted guests or tables are dropped on save. */
const assignmentsSchema = z
  .record(z.string().max(64), z.string().max(64))
  .refine(
    (value) =>
      Object.keys(value).length <= INVITE_GUEST_LIMITS.guestsPerSite * INVITE_GUEST_LIMITS.peopleMax,
  );

export const saveInviteSeatingBodySchema = z.object({
  assignments: assignmentsSchema,
  hall: inviteHallSchema.optional(),
  // Optional so a client from before hall objects still saves its tables.
  objects: z.array(inviteHallObjectSchema).max(limits.hallObjectsPerSite).default([]),
  tables: z.array(inviteTableSchema).max(limits.tablesPerSite),
  /** Version the client edited; a mismatch means another tab saved first. */
  version: z.number().int().min(0),
});

export const inviteSeatingSchema = z.object({
  assignments: z.record(z.string(), z.string()),
  hall: inviteHallSchema.optional(),
  objects: z.array(inviteHallObjectSchema).default([]),
  tables: z.array(inviteTableSchema),
  version: z.number(),
});

export type InviteTable = z.infer<typeof inviteTableSchema>;
export type InviteHallObject = z.infer<typeof inviteHallObjectSchema>;
export type InviteHall = z.infer<typeof inviteHallSchema>;
export type InviteHallCorner = (typeof INVITE_HALL_CORNERS)[number];
export type InviteHallObjectKind = (typeof INVITE_HALL_OBJECT_KINDS)[number];
export type InviteTableShape = (typeof INVITE_TABLE_SHAPES)[number];
export type InviteSeating = z.infer<typeof inviteSeatingSchema>;
export type SaveInviteSeatingBody = z.infer<typeof saveInviteSeatingBodySchema>;

export const seatingVisibilityBodySchema = z.object({ showSeating: z.boolean() });

export function parseSeatingVisibilityBody(body: unknown) {
  return toParsed(seatingVisibilityBodySchema.safeParse(body), "Некорректные данные.");
}

export function parseSaveInviteSeatingBody(body: unknown) {
  return toParsed(
    saveInviteSeatingBodySchema.safeParse(body),
    `Проверьте столы: название до ${limits.tableName} символов, от 1 до ${limits.tableCapacityMax} мест, не больше ${limits.tablesPerSite} столов и ${limits.hallObjectsPerSite} объектов зала.`,
  );
}
