import { getSupabaseClient } from './client.js';
import {
  createQuote,
  insertMultipleRecords,
  listQuotes,
  type QuoteInput,
} from '../logic/index.js';
import quotes from './quotes.json' with { type: 'json' };
/**
 * Dummy showcase for createQuote (single insert) and
 * insertMultipleRecords (bulk insert) against the Supabase `quotes` table.
 *
 * Run with: npm run test:supabase
 * (requires SUPABASE_URL and a Supabase key in .env — see client.ts)
 */

const dummyQuote: QuoteInput = {
    title: '[Dummy] Small steps, big changes',
    body: 'You do not need to change everything at once. One small step, repeated daily, changes everything.',
    caption: 'What is one small step you can take today?',
    hashtags: ['dummy', 'motivation'],
    status: 'pending',
};

const dummyQuotes: QuoteInput[] = [
    {
        title: '[Dummy] Curiosity keeps the mind young',
        body: 'Asking "why?" is how every discovery begins.',
        caption: 'What is something you have always wanted to understand?',
        // Single string hashtag — normalized to a one-element array by the schema.
        hashtags: 'dummy',
    },
    {
        title: '[Dummy] Rest is productive too',
        body: 'Recovery is part of progress, not a break from it.',
        caption: 'How do you recharge when life gets busy?',
        // status and url omitted — schema defaults apply ('pending' and '').
    },
];

async function showcaseCreateQuote() {
    const supabase = getSupabaseClient();
    console.log('\n--- createQuote (single insert) ---');
    const created = await createQuote(supabase, dummyQuote);
    console.log('Inserted quote:', created);
    return created;
}

async function showcaseInsertMultipleRecords() {
    const supabase = getSupabaseClient();
    console.log('\n--- insertMultipleRecords (bulk insert) ---');
    const inserted = await insertMultipleRecords(
        supabase,
        quotes.map((quote) => ({
            ...quote,
            status: quote.status === 'published' ? 'published' as const : 'pending' as const,
        })),
    );
    console.log(`Inserted ${inserted.length} quotes:`);
    for (const quote of inserted) {
        console.log(' -', quote);
    }
    return inserted;
}

async function main() {
    const supabase = getSupabaseClient();
    const allQuotes = await listQuotes(supabase, { 'status': "pending" });
    console.log(allQuotes);
    //const single = await showcaseCreateQuote();
    //const bulk = await showcaseInsertMultipleRecords();
    /* console.log(
         `\nShowcase complete: ${1 + bulk.length} dummy quotes inserted `
         //+ `(single id: ${single.id}).`,
     );*/
}

main().catch((error) => {
    console.error('\nShowcase failed:', error);
    process.exitCode = 1;
});
