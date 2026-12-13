import { z } from 'zod';

/**
 * Quote payload stored as JSONB in the `quotes` table (PRD §3).
 * `hashtags` is always an array of strings; a single string input is
 * normalized to a one-element array by the schema below.
 */
export const quotePayloadSchema = z.object({
  title: z.string().trim().min(1, 'title is required'),
  body: z.string().trim().min(1, 'body is required'),
  caption: z.string().trim().min(1, 'caption is required'),
  hashtags: z
    .union([z.array(z.string()), z.string()])
    .default([])
    .transform((value) =>
      (Array.isArray(value) ? value : value ? [value] : [])
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0),
    ),
  status: z.string().trim().min(1).default('pending'),
  url: z.string().default(''),
});

export type QuotePayload = z.infer<typeof quotePayloadSchema>;

/** Input accepted by create/update: status, url and hashtags are optional. */
export type QuoteInput = z.input<typeof quotePayloadSchema>;

/** A quote row as returned from Supabase. */
export interface QuoteRecord {
  id: string;
  payload: QuotePayload;
  created_at: string;
  updated_at: string;
}

/** Flattened view matching the PRD API response shape. */
export interface Quote {
  id: string;
  title: string;
  body: string;
  caption: string;
  hashtags?: string[];
  status: string;
  url?: string;
  created_at?: string;
  updated_at?: string;
}

export function toQuote(record: QuoteRecord): Quote {
  return {
    id: record.id,
    title: record.payload.title,
    body: record.payload.body,
    caption: record.payload.caption,
    hashtags: record.payload.hashtags,
    status: record.payload.status,
    url: record.payload.url,
    created_at: record.created_at,
    updated_at: record.updated_at,
  };
}
