import { z } from "zod";
export declare const coverTypeSchema: z.ZodEnum<{
    rings: "rings";
    arch: "arch";
    wave: "wave";
}>;
export declare const inviteTemplatePreviewSchema: z.ZodObject<{
    accent: z.ZodString;
    background: z.ZodString;
    ink: z.ZodString;
    surface: z.ZodString;
}, z.core.$strip>;
export declare const inviteTemplateSchema: z.ZodObject<{
    coverType: z.ZodEnum<{
        rings: "rings";
        arch: "arch";
        wave: "wave";
    }>;
    defaultPaletteId: z.ZodString;
    recommendedPaletteIds: z.ZodArray<z.ZodString>;
    description: z.ZodString;
    id: z.ZodString;
    name: z.ZodString;
    preview: z.ZodObject<{
        accent: z.ZodString;
        background: z.ZodString;
        ink: z.ZodString;
        surface: z.ZodString;
    }, z.core.$strip>;
    screenshot: z.ZodString;
    tags: z.ZodArray<z.ZodString>;
}, z.core.$strip>;
export type CoverType = z.infer<typeof coverTypeSchema>;
export type InviteTemplate = z.infer<typeof inviteTemplateSchema>;
export declare const isInviteTemplate: (value: unknown) => value is {
    coverType: "rings" | "arch" | "wave";
    defaultPaletteId: string;
    recommendedPaletteIds: string[];
    description: string;
    id: string;
    name: string;
    preview: {
        accent: string;
        background: string;
        ink: string;
        surface: string;
    };
    screenshot: string;
    tags: string[];
};
