import { z } from "zod";
import { INVITE_FIELD_LIMITS } from "../field-limits";
import { boundedString, httpUrlString, mediaUrlString } from "./zod-helpers";

const limits = INVITE_FIELD_LIMITS;

export const inviteScheduleItemShapeSchema = z.object({
  description: z.string(),
  time: z.string(),
  title: z.string(),
});

export const inviteRsvpQuestionShapeSchema = z.object({
  options: z.array(z.string()),
  title: z.string(),
  type: z.enum(["multiple", "single"]),
});

export const inviteStateShapeSchema = z.object({
  additionalInfo: z.string().default(""),
  address: z.string(),
  bride: z.string(),
  city: z.string(),
  coverImageUrl: z.string(),
  date: z.string(),
  dressCode: z.string(),
  dressCodeColors: z.array(z.string()),
  groom: z.string(),
  groupChatText: z.string().default(""),
  groupChatUrl: z.string().default(""),
  lead: z.string(),
  mapUrl: z.string().optional(),
  musicEnabled: z.boolean(),
  musicTitle: z.string(),
  musicUrl: z.string(),
  paletteId: z.string(),
  portraitImageUrl: z.string(),
  ringMetal: z.string(),
  rsvpDate: z.string(),
  rsvpQuestions: z.array(inviteRsvpQuestionShapeSchema),
  rsvpText: z.string(),
  schedule: z.array(inviteScheduleItemShapeSchema),
  showAdditionalInfo: z.boolean().default(false),
  showDressCode: z.boolean().default(true),
  showGroupChat: z.boolean().default(false),
  showRsvp: z.boolean(),
  showSchedule: z.boolean().default(true),
  /** Personal links show the guest's table; optional so older invites stay valid. */
  showSeating: z.boolean().optional(),
  time: z.string(),
  venue: z.string(),
  venueImageUrl: z.string(),
});

export const inviteScheduleItemSchema = z.object({
  description: boundedString(limits.scheduleDescription),
  time: boundedString(limits.scheduleTime),
  title: boundedString(limits.scheduleTitle),
});

export const inviteRsvpQuestionSchema = z.object({
  options: z.array(boundedString(limits.rsvpOption)).max(limits.rsvpOptionsMax),
  title: boundedString(limits.rsvpQuestionTitle),
  type: z.enum(["multiple", "single"]),
});

export const inviteStateSchema = inviteStateShapeSchema.extend({
  additionalInfo: boundedString(limits.additionalInfo).default(""),
  address: boundedString(limits.address),
  bride: boundedString(limits.bride),
  city: boundedString(limits.city),
  coverImageUrl: mediaUrlString(limits.mediaUrl),
  date: boundedString(limits.textDate),
  dressCode: boundedString(limits.dressCode),
  dressCodeColors: z.array(boundedString(limits.dressCodeColor)).max(limits.dressCodeColorsMax),
  groom: boundedString(limits.groom),
  groupChatText: boundedString(limits.groupChatText).default(""),
  groupChatUrl: httpUrlString(limits.groupChatUrl).default(""),
  lead: boundedString(limits.lead),
  mapUrl: boundedString(limits.mapUrl).optional(),
  musicTitle: boundedString(limits.musicTitle),
  musicUrl: mediaUrlString(limits.mediaUrl),
  paletteId: boundedString(limits.paletteId),
  portraitImageUrl: mediaUrlString(limits.mediaUrl),
  ringMetal: boundedString(limits.ringMetal),
  rsvpDate: boundedString(limits.rsvpDate),
  rsvpQuestions: z.array(inviteRsvpQuestionSchema).max(limits.rsvpQuestionsMax),
  rsvpText: boundedString(limits.rsvpText),
  schedule: z.array(inviteScheduleItemSchema).max(limits.scheduleItemMax),
  showAdditionalInfo: z.boolean().default(false),
  showDressCode: z.boolean().default(true),
  showGroupChat: z.boolean().default(false),
  showSchedule: z.boolean().default(true),
  time: boundedString(limits.textTime),
  venue: boundedString(limits.venue),
  venueImageUrl: mediaUrlString(limits.mediaUrl),
});

export type InviteScheduleItem = z.infer<typeof inviteScheduleItemShapeSchema>;
export type InviteRsvpQuestion = z.infer<typeof inviteRsvpQuestionShapeSchema>;
export type InviteState = z.infer<typeof inviteStateShapeSchema>;
