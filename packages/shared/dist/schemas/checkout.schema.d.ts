import { z } from "zod";
export declare const promoCodeInputSchema: z.ZodString;
export declare const RECEIPT_EMAIL_MAX_LENGTH = 254;
/** Почта для фискального чека: нужна, когда в аккаунте её нет. */
export declare const receiptEmailSchema: z.ZodString;
export declare const promoPreviewBodySchema: z.ZodObject<{
    promoCode: z.ZodString;
}, z.core.$strip>;
export declare const checkoutBodySchema: z.ZodObject<{
    email: z.ZodOptional<z.ZodString>;
    promoCode: z.ZodOptional<z.ZodString>;
    site: z.ZodOptional<z.ZodUnknown>;
    siteId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type PromoPreviewBody = z.infer<typeof promoPreviewBodySchema>;
export type CheckoutBody = z.infer<typeof checkoutBodySchema>;
export declare function parsePromoPreviewBody(value: unknown): {
    error: string;
    ok: false;
    payload?: undefined;
} | {
    ok: true;
    payload: {
        promoCode: string;
    };
    error?: undefined;
};
export declare function parseCheckoutBody(value: unknown): {
    error: string;
    ok: false;
    payload?: undefined;
} | {
    ok: true;
    payload: {
        email: string | undefined;
        promoCode: string | undefined;
        site: unknown;
        siteId: string | undefined;
    };
    error?: undefined;
};
