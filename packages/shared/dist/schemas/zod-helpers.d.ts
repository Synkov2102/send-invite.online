import { z } from "zod";
export declare function boundedString(max: number): z.ZodString;
/** Link rendered as an `href` — only http(s) to keep `javascript:`/`data:` out. */
export declare function httpUrlString(max: number): z.ZodString;
export declare function mediaUrlString(max: number): z.ZodString;
/** A safeParse result as `{ ok, value }`, or `{ ok: false, error }` with a user message. */
export declare function toParsed<T>(result: z.ZodSafeParseResult<T>, error: string): {
    ok: true;
    value: T;
} | {
    error: string;
    ok: false;
};
export declare function createTypeGuard<TSchema extends z.ZodTypeAny>(schema: TSchema): (value: unknown) => value is z.infer<TSchema>;
