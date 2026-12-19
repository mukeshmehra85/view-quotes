import { z } from 'zod';

/**
 * Quote payload stored as JSONB in the `quotes` table (PRD §3).
 * `hashtags` is always an array of strings; a single string input is
 * normalized to a one-element array by the schema below.
 */
export const quotePayloadSchema = z.object({
  title: z.string().trim().min(1, 'title is required').max(120),
  body: z.string().trim().min(1, 'body is required').max(1000),
  caption: z.string().trim().min(1, 'caption is required').max(500),
  hashtags: z
    .union([z.array(z.string()), z.string()])
    .default([])
    .transform((value) =>
      (Array.isArray(value) ? value : value ? [value] : [])
        .map((tag) => tag.trim())
        .map((tag) => tag.toLowerCase())
        .filter((tag, index, tags) => tag.length > 0 && tags.indexOf(tag) === index),
    ),
  status: z.enum(['pending', 'published']).default('pending'),
  url: z
    .string()
    .trim()
    .default('')
    .refine(
      (value) =>
        value === '' ||
        (/^https?:\/\//i.test(value) &&
          (() => {
            try {
              const parsed = new URL(value);
              return parsed.protocol === 'http:' || parsed.protocol === 'https:';
            } catch {
              return false;
            }
          })()),
      'url must be an absolute HTTP or HTTPS URL',
    ),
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
