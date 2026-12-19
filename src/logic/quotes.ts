import type { SupabaseClient } from '@supabase/supabase-js';
import {
  quotePayloadSchema,
  toQuote,
  type Quote,
  type QuoteInput,
  type QuoteRecord,
} from './types.js';

const TABLE = 'quotes';

/** Validates input (applying PRD defaults) and inserts a new quote. */
export async function createQuote(
  supabase: SupabaseClient,
  input: QuoteInput,
): Promise<Quote> {
  const payload = quotePayloadSchema.parse(input);

  const { data, error } = await supabase
    .from(TABLE)
    .insert({ payload })
    .select()
    .single<QuoteRecord>();

  if (error) {
    throw new Error(`Failed to create quote: ${error.message}`);
  }
  return toQuote(data);
}

/**
 * Validates each record (applying PRD defaults) and bulk-inserts them.
 * Returns the inserted quotes. Throws on validation or database errors.
 */
export async function insertMultipleRecords(
  supabase: SupabaseClient,
  records: QuoteInput[],
): Promise<Quote[]> {
  if (records.length === 0) {
    return [];
  }

  const rows = records.map((record) => ({
    payload: quotePayloadSchema.parse(record),
  }));

  const { data, error } = await supabase
    .from(TABLE)
    .insert(rows)
    .select()
    .returns<QuoteRecord[]>();

  if (error) {
    throw new Error(`Failed to insert quotes: ${error.message}`);
  }
  return (data ?? []).map(toQuote);
}

/** Retrieves a single quote by id, or null when it does not exist. */
export async function getQuoteById(
  supabase: SupabaseClient,
  id: string,
): Promise<Quote | null> {
  const { data, error } = await supabase
    .from(TABLE)
    .select()
    .eq('id', id)
    .maybeSingle<QuoteRecord>();

  if (error) {
    throw new Error(`Failed to fetch quote ${id}: ${error.message}`);
  }
  return data ? toQuote(data) : null;
}

export interface ListQuotesOptions {
  status?: string;
  limit?: number;
  offset?: number;
}

/** Lists quotes, newest first, optionally filtered by status. */
export async function listQuotes(
  supabase: SupabaseClient,
  options: ListQuotesOptions = {},
): Promise<Quote[]> {
  let query = supabase
    .from(TABLE)
    .select()
    .order('created_at', { ascending: false });

  if (options.status) {
    query = query.filter('payload->>status', 'eq', options.status);
  }
  if (options.limit !== undefined || options.offset !== undefined) {
    const from = options.offset ?? 0;
    const to = from + (options.limit ?? 50) - 1;
    query = query.range(from, to);
  }

  const { data, error } = await query.returns<QuoteRecord[]>();
  if (error) {
    throw new Error(`Failed to list quotes: ${error.message}`);
  }
  return (data ?? []).map(toQuote);
}

/**
 * Merges `patch` into the existing payload, re-validates the result
 * (so defaults and hashtag normalization still apply), and saves it.
 * Returns the updated quote, or null when the id does not exist.
 */
export async function updateQuote(
  supabase: SupabaseClient,
  id: string,
  patch: Partial<QuoteInput>,
): Promise<Quote | null> {
  const existing = await getQuoteById(supabase, id);
  if (!existing) {
    return null;
  }

  const payload = quotePayloadSchema.parse({ ...existing, ...patch });

  const { data, error } = await supabase
    .from(TABLE)
    .update({ payload })
    .eq('id', id)
    .select()
    .single<QuoteRecord>();

  if (error) {
    throw new Error(`Failed to update quote ${id}: ${error.message}`);
  }
  return toQuote(data);
}

/** Hard-deletes a quote. Returns true when a row was deleted. */
export async function deleteQuote(
  supabase: SupabaseClient,
  id: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from(TABLE)
    .delete()
    .eq('id', id)
    .select('id');

  if (error) {
    throw new Error(`Failed to delete quote ${id}: ${error.message}`);
  }
  return (data?.length ?? 0) > 0;
}
