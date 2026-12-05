import { z } from "zod";
import { INVITE_GUEST_LIMITS } from "../field-limits";
import { publishedInviteSiteShapeSchema } from "./invite-site.schema";
import {
  INVITE_HALL_CORNERS,
  INVITE_HALL_OBJECT_KINDS,
  INVITE_TABLE_SHAPES,
} from "./invite-seating.schema";
import { boundedString, createTypeGuard, toParsed } from "./zod-helpers";

const limits = INVITE_GUEST_LIMITS;

export const INVITE_GUEST_SALUTATIONS = ["Дорогой", "Дорогая", "Дорогие"] as const;

/** Capability token in personal links: 9 random bytes as base64url. */
export const INVITE_GUEST_TOKEN_PATTERN = /^[A-Za-z0-9_-]{12}$/;

export const inviteGuestPersonSchema = z.object({
  id: z.string(),
  name: z.string(),
});

const inviteGuestPersonInputSchema = z.object({
  id: z.string().max(64).optional(),
  name: boundedString(limits.personName).trim(),
});

export const inviteGuestInputSchema = z.object({
  displayName: boundedString(limits.displayName).trim().min(1),
  group: boundedString(limits.group).trim().default(""),
  note: boundedString(limits.note).trim().default(""),
  people: z.array(inviteGuestPersonInputSchema).min(1).max(limits.peopleMax),
  salutation: z.enum(INVITE_GUEST_SALUTATIONS),
});

export const createInviteGuestsBodySchema = z.object({
  guests: z.array(inviteGuestInputSchema).min(1).max(limits.guestsPerSite),
});

export const personalRsvpBodySchema = z.object({
  answers: z.array(z.unknown()),
  attendingPersonIds: z.array(z.string().max(64)).max(limits.peopleMax).default([]),
});

export const inviteGuestResponseSchema = z.object({
  answers: z.array(
    z.object({
      question: z.string(),
      questionIndex: z.number(),
      values: z.array(z.string()),
    }),
  ),
  attendingPersonIds: z.array(z.string()),
  updatedAt: z.string(),
});

export const personalInviteSeatSchema = z.object({
  personId: z.string(),
  tableName: z.string(),
});

export const personalInviteGuestSchema = z.object({
  displayName: z.string(),
  id: z.string(),
  people: z.array(inviteGuestPersonSchema),
  response: inviteGuestResponseSchema.nullable(),
  salutation: z.string(),
  /** Present only when the owner turned on `showSeating`; seated people only. */
  seats: z.array(personalInviteSeatSchema).optional(),
  /** Hall mini-map: every table's shape and place, the guest's own marked. No names. */
  hall: z
    .array(
      z.object({
        capacity: z.number(),
        isMine: z.boolean(),
        /** The guest's own table, and others named only by a number like "Стол 3". */
        name: z.string().optional(),
        rotation: z.number().optional(),
        shape: z.enum(INVITE_TABLE_SHAPES).optional(),
        size: z.number().optional(),
        width: z.number().optional(),
        x: z.number(),
        y: z.number(),
      }),
    )
    .optional(),
  /** Real hall size; absent for plans in percent made before metres. */
  hallSize: z
    .object({
      cutout: z
        .object({
          corner: z.enum(INVITE_HALL_CORNERS),
          length: z.number(),
          width: z.number(),
        })
        .optional(),
      length: z.number(),
      outline: z.array(z.object({ x: z.number(), y: z.number() })).optional(),
      width: z.number(),
    })
    .optional(),
  /** Stage, dance floor and the like, so the guest can find the way. */
  hallObjects: z
    .array(
      z.object({
        height: z.number(),
        kind: z.enum(INVITE_HALL_OBJECT_KINDS),
        label: z.string().optional(),
        rotation: z.number().optional(),
        width: z.number(),
        x: z.number(),
        y: z.number(),
      }),
    )
    .optional(),
});

export const personalInviteSchema = z.object({
  guest: personalInviteGuestSchema,
  site: publishedInviteSiteShapeSchema,
});

export const managedInviteGuestSchema = z.object({
  createdAt: z.string(),
  displayName: z.string(),
  group: z.string(),
  id: z.string(),
  note: z.string(),
  people: z.array(inviteGuestPersonSchema),
  response: inviteGuestResponseSchema.nullable(),
  salutation: z.string(),
  /** When the couple last copied or shared this link; reset with a new link. */
  sentAt: z.string().optional(),
  token: z.string(),
  updatedAt: z.string(),
});

export type InviteGuestSalutation = (typeof INVITE_GUEST_SALUTATIONS)[number];
export type InviteGuestPerson = z.infer<typeof inviteGuestPersonSchema>;
export type InviteGuestInput = z.infer<typeof inviteGuestInputSchema>;
export type InviteGuestResponse = z.infer<typeof inviteGuestResponseSchema>;
export type PersonalInviteGuest = z.infer<typeof personalInviteGuestSchema>;
export type PersonalInviteSeat = z.infer<typeof personalInviteSeatSchema>;
export type PersonalInvite = z.infer<typeof personalInviteSchema>;
export type ManagedInviteGuest = z.infer<typeof managedInviteGuestSchema>;

export const isPersonalInvite = createTypeGuard(personalInviteSchema);

/** A person of a party with no name given: «Гость 2», the same in every list. */
export function getGuestPersonLabel(name: string, index: number) {
  return name || `Гость ${index + 1}`;
}

export function parseInviteGuestInput(body: unknown) {
  return toParsed(
    inviteGuestInputSchema.safeParse(body),
    "Проверьте имя, обращение и состав гостей.",
  );
}

export function parseCreateInviteGuestsBody(body: unknown) {
  return toParsed(
    createInviteGuestsBodySchema.safeParse(body),
    "Проверьте список гостей: имя и обращение обязательны.",
  );
}

/** «Скопировать все неотправленные»: many guests marked sent in one request. */
export const markGuestsSentBodySchema = z.object({
  guestIds: z.array(z.string().max(64)).min(1).max(limits.guestsPerSite),
});

export function parseMarkGuestsSentBody(body: unknown) {
  return toParsed(markGuestsSentBodySchema.safeParse(body), "Некорректный список гостей.");
}

export function parsePersonalRsvpBody(body: unknown) {
  return toParsed(personalRsvpBodySchema.safeParse(body), "Некорректные данные ответа.");
}
