import { z } from "zod";
/** Public path the backend serves a stored blog image at, derived 1:1 from the S3 key. */
export declare const blogImagePathPattern: RegExp;
export declare const articleSlugSchema: z.ZodString;
export declare const articleSpanSchema: z.ZodObject<{
    bold: z.ZodOptional<z.ZodBoolean>;
    href: z.ZodOptional<z.ZodString>;
    text: z.ZodString;
}, z.core.$strip>;
export declare const articleBlockSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"paragraph">;
    spans: z.ZodArray<z.ZodObject<{
        bold: z.ZodOptional<z.ZodBoolean>;
        href: z.ZodOptional<z.ZodString>;
        text: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>, z.ZodObject<{
    items: z.ZodArray<z.ZodArray<z.ZodObject<{
        bold: z.ZodOptional<z.ZodBoolean>;
        href: z.ZodOptional<z.ZodString>;
        text: z.ZodString;
    }, z.core.$strip>>>;
    kind: z.ZodLiteral<"list">;
    ordered: z.ZodBoolean;
}, z.core.$strip>, z.ZodObject<{
    kind: z.ZodLiteral<"quote">;
    spans: z.ZodArray<z.ZodObject<{
        bold: z.ZodOptional<z.ZodBoolean>;
        href: z.ZodOptional<z.ZodString>;
        text: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>, z.ZodObject<{
    alt: z.ZodString;
    caption: z.ZodOptional<z.ZodString>;
    kind: z.ZodLiteral<"image">;
    src: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    href: z.ZodString;
    kind: z.ZodLiteral<"cta">;
    label: z.ZodString;
    spans: z.ZodArray<z.ZodObject<{
        bold: z.ZodOptional<z.ZodBoolean>;
        href: z.ZodOptional<z.ZodString>;
        text: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>], "kind">;
export declare const articleSectionSchema: z.ZodObject<{
    blocks: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"paragraph">;
        spans: z.ZodArray<z.ZodObject<{
            bold: z.ZodOptional<z.ZodBoolean>;
            href: z.ZodOptional<z.ZodString>;
            text: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>, z.ZodObject<{
        items: z.ZodArray<z.ZodArray<z.ZodObject<{
            bold: z.ZodOptional<z.ZodBoolean>;
            href: z.ZodOptional<z.ZodString>;
            text: z.ZodString;
        }, z.core.$strip>>>;
        kind: z.ZodLiteral<"list">;
        ordered: z.ZodBoolean;
    }, z.core.$strip>, z.ZodObject<{
        kind: z.ZodLiteral<"quote">;
        spans: z.ZodArray<z.ZodObject<{
            bold: z.ZodOptional<z.ZodBoolean>;
            href: z.ZodOptional<z.ZodString>;
            text: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>, z.ZodObject<{
        alt: z.ZodString;
        caption: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"image">;
        src: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        href: z.ZodString;
        kind: z.ZodLiteral<"cta">;
        label: z.ZodString;
        spans: z.ZodArray<z.ZodObject<{
            bold: z.ZodOptional<z.ZodBoolean>;
            href: z.ZodOptional<z.ZodString>;
            text: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>], "kind">>;
    heading: z.ZodString;
    id: z.ZodString;
}, z.core.$strip>;
export declare const articleFaqItemSchema: z.ZodObject<{
    answer: z.ZodString;
    question: z.ZodString;
}, z.core.$strip>;
export declare const articleCoverSchema: z.ZodObject<{
    alt: z.ZodString;
    src: z.ZodString;
}, z.core.$strip>;
export declare const articleStatusSchema: z.ZodEnum<{
    draft: "draft";
    published: "published";
}>;
export declare const articleSchema: z.ZodObject<{
    cover: z.ZodNullable<z.ZodObject<{
        alt: z.ZodString;
        src: z.ZodString;
    }, z.core.$strip>>;
    description: z.ZodString;
    excerpt: z.ZodString;
    faq: z.ZodArray<z.ZodObject<{
        answer: z.ZodString;
        question: z.ZodString;
    }, z.core.$strip>>;
    intro: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"paragraph">;
        spans: z.ZodArray<z.ZodObject<{
            bold: z.ZodOptional<z.ZodBoolean>;
            href: z.ZodOptional<z.ZodString>;
            text: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>, z.ZodObject<{
        items: z.ZodArray<z.ZodArray<z.ZodObject<{
            bold: z.ZodOptional<z.ZodBoolean>;
            href: z.ZodOptional<z.ZodString>;
            text: z.ZodString;
        }, z.core.$strip>>>;
        kind: z.ZodLiteral<"list">;
        ordered: z.ZodBoolean;
    }, z.core.$strip>, z.ZodObject<{
        kind: z.ZodLiteral<"quote">;
        spans: z.ZodArray<z.ZodObject<{
            bold: z.ZodOptional<z.ZodBoolean>;
            href: z.ZodOptional<z.ZodString>;
            text: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>, z.ZodObject<{
        alt: z.ZodString;
        caption: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"image">;
        src: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        href: z.ZodString;
        kind: z.ZodLiteral<"cta">;
        label: z.ZodString;
        spans: z.ZodArray<z.ZodObject<{
            bold: z.ZodOptional<z.ZodBoolean>;
            href: z.ZodOptional<z.ZodString>;
            text: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>], "kind">>;
    publishedAt: z.ZodString;
    readingMinutes: z.ZodNumber;
    related: z.ZodArray<z.ZodString>;
    sections: z.ZodArray<z.ZodObject<{
        blocks: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"paragraph">;
            spans: z.ZodArray<z.ZodObject<{
                bold: z.ZodOptional<z.ZodBoolean>;
                href: z.ZodOptional<z.ZodString>;
                text: z.ZodString;
            }, z.core.$strip>>;
        }, z.core.$strip>, z.ZodObject<{
            items: z.ZodArray<z.ZodArray<z.ZodObject<{
                bold: z.ZodOptional<z.ZodBoolean>;
                href: z.ZodOptional<z.ZodString>;
                text: z.ZodString;
            }, z.core.$strip>>>;
            kind: z.ZodLiteral<"list">;
            ordered: z.ZodBoolean;
        }, z.core.$strip>, z.ZodObject<{
            kind: z.ZodLiteral<"quote">;
            spans: z.ZodArray<z.ZodObject<{
                bold: z.ZodOptional<z.ZodBoolean>;
                href: z.ZodOptional<z.ZodString>;
                text: z.ZodString;
            }, z.core.$strip>>;
        }, z.core.$strip>, z.ZodObject<{
            alt: z.ZodString;
            caption: z.ZodOptional<z.ZodString>;
            kind: z.ZodLiteral<"image">;
            src: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            href: z.ZodString;
            kind: z.ZodLiteral<"cta">;
            label: z.ZodString;
            spans: z.ZodArray<z.ZodObject<{
                bold: z.ZodOptional<z.ZodBoolean>;
                href: z.ZodOptional<z.ZodString>;
                text: z.ZodString;
            }, z.core.$strip>>;
        }, z.core.$strip>], "kind">>;
        heading: z.ZodString;
        id: z.ZodString;
    }, z.core.$strip>>;
    seoTitle: z.ZodNullable<z.ZodString>;
    slug: z.ZodString;
    status: z.ZodEnum<{
        draft: "draft";
        published: "published";
    }>;
    tags: z.ZodArray<z.ZodString>;
    title: z.ZodString;
    updatedAt: z.ZodString;
}, z.core.$strip>;
/**
 * What MongoDB actually stores. `source` is the markdown the article was published from —
 * it lives in the database, not in git, so an article can be pulled back out and re-edited.
 * The API never returns it.
 */
export declare const articleDocumentSchema: z.ZodObject<{
    cover: z.ZodNullable<z.ZodObject<{
        alt: z.ZodString;
        src: z.ZodString;
    }, z.core.$strip>>;
    description: z.ZodString;
    excerpt: z.ZodString;
    faq: z.ZodArray<z.ZodObject<{
        answer: z.ZodString;
        question: z.ZodString;
    }, z.core.$strip>>;
    intro: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"paragraph">;
        spans: z.ZodArray<z.ZodObject<{
            bold: z.ZodOptional<z.ZodBoolean>;
            href: z.ZodOptional<z.ZodString>;
            text: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>, z.ZodObject<{
        items: z.ZodArray<z.ZodArray<z.ZodObject<{
            bold: z.ZodOptional<z.ZodBoolean>;
            href: z.ZodOptional<z.ZodString>;
            text: z.ZodString;
        }, z.core.$strip>>>;
        kind: z.ZodLiteral<"list">;
        ordered: z.ZodBoolean;
    }, z.core.$strip>, z.ZodObject<{
        kind: z.ZodLiteral<"quote">;
        spans: z.ZodArray<z.ZodObject<{
            bold: z.ZodOptional<z.ZodBoolean>;
            href: z.ZodOptional<z.ZodString>;
            text: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>, z.ZodObject<{
        alt: z.ZodString;
        caption: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"image">;
        src: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        href: z.ZodString;
        kind: z.ZodLiteral<"cta">;
        label: z.ZodString;
        spans: z.ZodArray<z.ZodObject<{
            bold: z.ZodOptional<z.ZodBoolean>;
            href: z.ZodOptional<z.ZodString>;
            text: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>], "kind">>;
    publishedAt: z.ZodString;
    readingMinutes: z.ZodNumber;
    related: z.ZodArray<z.ZodString>;
    sections: z.ZodArray<z.ZodObject<{
        blocks: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"paragraph">;
            spans: z.ZodArray<z.ZodObject<{
                bold: z.ZodOptional<z.ZodBoolean>;
                href: z.ZodOptional<z.ZodString>;
                text: z.ZodString;
            }, z.core.$strip>>;
        }, z.core.$strip>, z.ZodObject<{
            items: z.ZodArray<z.ZodArray<z.ZodObject<{
                bold: z.ZodOptional<z.ZodBoolean>;
                href: z.ZodOptional<z.ZodString>;
                text: z.ZodString;
            }, z.core.$strip>>>;
            kind: z.ZodLiteral<"list">;
            ordered: z.ZodBoolean;
        }, z.core.$strip>, z.ZodObject<{
            kind: z.ZodLiteral<"quote">;
            spans: z.ZodArray<z.ZodObject<{
                bold: z.ZodOptional<z.ZodBoolean>;
                href: z.ZodOptional<z.ZodString>;
                text: z.ZodString;
            }, z.core.$strip>>;
        }, z.core.$strip>, z.ZodObject<{
            alt: z.ZodString;
            caption: z.ZodOptional<z.ZodString>;
            kind: z.ZodLiteral<"image">;
            src: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            href: z.ZodString;
            kind: z.ZodLiteral<"cta">;
            label: z.ZodString;
            spans: z.ZodArray<z.ZodObject<{
                bold: z.ZodOptional<z.ZodBoolean>;
                href: z.ZodOptional<z.ZodString>;
                text: z.ZodString;
            }, z.core.$strip>>;
        }, z.core.$strip>], "kind">>;
        heading: z.ZodString;
        id: z.ZodString;
    }, z.core.$strip>>;
    seoTitle: z.ZodNullable<z.ZodString>;
    slug: z.ZodString;
    status: z.ZodEnum<{
        draft: "draft";
        published: "published";
    }>;
    tags: z.ZodArray<z.ZodString>;
    title: z.ZodString;
    updatedAt: z.ZodString;
    source: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
/** Listing payload — no body, so `/blog` stays light. */
export declare const articleSummarySchema: z.ZodObject<{
    publishedAt: z.ZodString;
    slug: z.ZodString;
    updatedAt: z.ZodString;
    cover: z.ZodNullable<z.ZodObject<{
        alt: z.ZodString;
        src: z.ZodString;
    }, z.core.$strip>>;
    description: z.ZodString;
    excerpt: z.ZodString;
    readingMinutes: z.ZodNumber;
    tags: z.ZodArray<z.ZodString>;
    title: z.ZodString;
}, z.core.$strip>;
export declare const articleSitemapEntrySchema: z.ZodObject<{
    publishedAt: z.ZodString;
    slug: z.ZodString;
    updatedAt: z.ZodString;
}, z.core.$strip>;
export type ArticleSpan = z.infer<typeof articleSpanSchema>;
export type ArticleBlock = z.infer<typeof articleBlockSchema>;
export type ArticleSection = z.infer<typeof articleSectionSchema>;
export type ArticleFaqItem = z.infer<typeof articleFaqItemSchema>;
export type ArticleCover = z.infer<typeof articleCoverSchema>;
export type ArticleStatus = z.infer<typeof articleStatusSchema>;
export type Article = z.infer<typeof articleSchema>;
export type ArticleDocument = z.infer<typeof articleDocumentSchema>;
export type ArticleSummary = z.infer<typeof articleSummarySchema>;
export type ArticleSitemapEntry = z.infer<typeof articleSitemapEntrySchema>;
export declare const isArticle: (value: unknown) => value is {
    cover: {
        alt: string;
        src: string;
    } | null;
    description: string;
    excerpt: string;
    faq: {
        answer: string;
        question: string;
    }[];
    intro: ({
        kind: "paragraph";
        spans: {
            text: string;
            bold?: boolean | undefined;
            href?: string | undefined;
        }[];
    } | {
        items: {
            text: string;
            bold?: boolean | undefined;
            href?: string | undefined;
        }[][];
        kind: "list";
        ordered: boolean;
    } | {
        kind: "quote";
        spans: {
            text: string;
            bold?: boolean | undefined;
            href?: string | undefined;
        }[];
    } | {
        alt: string;
        kind: "image";
        src: string;
        caption?: string | undefined;
    } | {
        href: string;
        kind: "cta";
        label: string;
        spans: {
            text: string;
            bold?: boolean | undefined;
            href?: string | undefined;
        }[];
    })[];
    publishedAt: string;
    readingMinutes: number;
    related: string[];
    sections: {
        blocks: ({
            kind: "paragraph";
            spans: {
                text: string;
                bold?: boolean | undefined;
                href?: string | undefined;
            }[];
        } | {
            items: {
                text: string;
                bold?: boolean | undefined;
                href?: string | undefined;
            }[][];
            kind: "list";
            ordered: boolean;
        } | {
            kind: "quote";
            spans: {
                text: string;
                bold?: boolean | undefined;
                href?: string | undefined;
            }[];
        } | {
            alt: string;
            kind: "image";
            src: string;
            caption?: string | undefined;
        } | {
            href: string;
            kind: "cta";
            label: string;
            spans: {
                text: string;
                bold?: boolean | undefined;
                href?: string | undefined;
            }[];
        })[];
        heading: string;
        id: string;
    }[];
    seoTitle: string | null;
    slug: string;
    status: "draft" | "published";
    tags: string[];
    title: string;
    updatedAt: string;
};
export declare const isArticleSummary: (value: unknown) => value is {
    publishedAt: string;
    slug: string;
    updatedAt: string;
    cover: {
        alt: string;
        src: string;
    } | null;
    description: string;
    excerpt: string;
    readingMinutes: number;
    tags: string[];
    title: string;
};
export declare const isArticleSitemapEntry: (value: unknown) => value is {
    publishedAt: string;
    slug: string;
    updatedAt: string;
};
