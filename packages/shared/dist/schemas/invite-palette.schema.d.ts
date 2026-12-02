import { z } from "zod";
export declare const inviteSitePaletteShapeSchema: z.ZodObject<{
    accent: z.ZodString;
    background: z.ZodString;
    id: z.ZodString;
    ink: z.ZodString;
    label: z.ZodString;
    line: z.ZodString;
    mood: z.ZodString;
    muted: z.ZodString;
    photoText: z.ZodString;
    surface: z.ZodString;
    veil: z.ZodString;
}, z.core.$strip>;
export declare const inviteSitePaletteSchema: z.ZodObject<{
    accent: z.ZodString;
    background: z.ZodString;
    id: z.ZodString;
    ink: z.ZodString;
    label: z.ZodString;
    line: z.ZodString;
    mood: z.ZodString;
    muted: z.ZodString;
    photoText: z.ZodString;
    surface: z.ZodString;
    veil: z.ZodString;
}, z.core.$strip>;
export type InviteSitePalette = z.infer<typeof inviteSitePaletteShapeSchema>;
