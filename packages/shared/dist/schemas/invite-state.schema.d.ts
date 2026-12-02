import { z } from "zod";
export declare const inviteScheduleItemShapeSchema: z.ZodObject<{
    description: z.ZodString;
    time: z.ZodString;
    title: z.ZodString;
}, z.core.$strip>;
export declare const inviteRsvpQuestionShapeSchema: z.ZodObject<{
    options: z.ZodArray<z.ZodString>;
    title: z.ZodString;
    type: z.ZodEnum<{
        multiple: "multiple";
        single: "single";
    }>;
}, z.core.$strip>;
export declare const inviteStateShapeSchema: z.ZodObject<{
    additionalInfo: z.ZodDefault<z.ZodString>;
    address: z.ZodString;
    bride: z.ZodString;
    city: z.ZodString;
    coverImageUrl: z.ZodString;
    date: z.ZodString;
    dressCode: z.ZodString;
    dressCodeColors: z.ZodArray<z.ZodString>;
    groom: z.ZodString;
    groupChatText: z.ZodDefault<z.ZodString>;
    groupChatUrl: z.ZodDefault<z.ZodString>;
    lead: z.ZodString;
    mapUrl: z.ZodOptional<z.ZodString>;
    musicEnabled: z.ZodBoolean;
    musicTitle: z.ZodString;
    musicUrl: z.ZodString;
    paletteId: z.ZodString;
    portraitImageUrl: z.ZodString;
    ringMetal: z.ZodString;
    rsvpDate: z.ZodString;
    rsvpQuestions: z.ZodArray<z.ZodObject<{
        options: z.ZodArray<z.ZodString>;
        title: z.ZodString;
        type: z.ZodEnum<{
            multiple: "multiple";
            single: "single";
        }>;
    }, z.core.$strip>>;
    rsvpText: z.ZodString;
    schedule: z.ZodArray<z.ZodObject<{
        description: z.ZodString;
        time: z.ZodString;
        title: z.ZodString;
    }, z.core.$strip>>;
    showAdditionalInfo: z.ZodDefault<z.ZodBoolean>;
    showDressCode: z.ZodDefault<z.ZodBoolean>;
    showGroupChat: z.ZodDefault<z.ZodBoolean>;
    showRsvp: z.ZodBoolean;
    showSchedule: z.ZodDefault<z.ZodBoolean>;
    showSeating: z.ZodOptional<z.ZodBoolean>;
    time: z.ZodString;
    venue: z.ZodString;
    venueImageUrl: z.ZodString;
}, z.core.$strip>;
export declare const inviteScheduleItemSchema: z.ZodObject<{
    description: z.ZodString;
    time: z.ZodString;
    title: z.ZodString;
}, z.core.$strip>;
export declare const inviteRsvpQuestionSchema: z.ZodObject<{
    options: z.ZodArray<z.ZodString>;
    title: z.ZodString;
    type: z.ZodEnum<{
        multiple: "multiple";
        single: "single";
    }>;
}, z.core.$strip>;
export declare const inviteStateSchema: z.ZodObject<{
    musicEnabled: z.ZodBoolean;
    showRsvp: z.ZodBoolean;
    showSeating: z.ZodOptional<z.ZodBoolean>;
    additionalInfo: z.ZodDefault<z.ZodString>;
    address: z.ZodString;
    bride: z.ZodString;
    city: z.ZodString;
    coverImageUrl: z.ZodString;
    date: z.ZodString;
    dressCode: z.ZodString;
    dressCodeColors: z.ZodArray<z.ZodString>;
    groom: z.ZodString;
    groupChatText: z.ZodDefault<z.ZodString>;
    groupChatUrl: z.ZodDefault<z.ZodString>;
    lead: z.ZodString;
    mapUrl: z.ZodOptional<z.ZodString>;
    musicTitle: z.ZodString;
    musicUrl: z.ZodString;
    paletteId: z.ZodString;
    portraitImageUrl: z.ZodString;
    ringMetal: z.ZodString;
    rsvpDate: z.ZodString;
    rsvpQuestions: z.ZodArray<z.ZodObject<{
        options: z.ZodArray<z.ZodString>;
        title: z.ZodString;
        type: z.ZodEnum<{
            multiple: "multiple";
            single: "single";
        }>;
    }, z.core.$strip>>;
    rsvpText: z.ZodString;
    schedule: z.ZodArray<z.ZodObject<{
        description: z.ZodString;
        time: z.ZodString;
        title: z.ZodString;
    }, z.core.$strip>>;
    showAdditionalInfo: z.ZodDefault<z.ZodBoolean>;
    showDressCode: z.ZodDefault<z.ZodBoolean>;
    showGroupChat: z.ZodDefault<z.ZodBoolean>;
    showSchedule: z.ZodDefault<z.ZodBoolean>;
    time: z.ZodString;
    venue: z.ZodString;
    venueImageUrl: z.ZodString;
}, z.core.$strip>;
export type InviteScheduleItem = z.infer<typeof inviteScheduleItemShapeSchema>;
export type InviteRsvpQuestion = z.infer<typeof inviteRsvpQuestionShapeSchema>;
export type InviteState = z.infer<typeof inviteStateShapeSchema>;
