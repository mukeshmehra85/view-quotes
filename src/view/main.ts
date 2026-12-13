import { createSupabaseClient, listQuotes, type Quote } from '../logic/index.js';
import { matchesSearch, quoteCard } from './render.js';

/**
 * Browser quote list (see docs/PRD-quotes-browser-list.md).
 *
 * Runs entirely in the browser against Supabase with the publishable key
 * (safe to expose; RLS restricts it to read-only). This is what makes the
 * page deployable to GitHub Pages — no Node server required.
 *
 * Config comes from Vite env vars: VITE_SUPABASE_URL and
 * VITE_SUPABASE_PUBLISHABLE_KEY (see .env.example).
 */

const PAGE_SIZE = 50;

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

const stateEl = document.getElementById('state') as HTMLElement;
const listEl = document.getElementById('list') as HTMLElement;
const countEl = document.getElementById('count') as HTMLElement;
const statusEl = document.getElementById('status') as HTMLSelectElement;
const searchEl = document.getElementById('search') as HTMLInputElement;
const refreshBtn = document.getElementById('refresh') as HTMLButtonElement;
const loadMoreBtn = document.getElementById('load-more') as HTMLButtonElement;

let quotes: Quote[] = [];
let offset = 0;
let hasMore = false;
let loading = false;

function render(): void {
  const term = searchEl.value.trim().toLowerCase();
  const visible = quotes.filter((quote) => matchesSearch(quote, term));
  listEl.replaceChildren(...visible.map(quoteCard));

  if (loading) {
    stateEl.hidden = false;
    stateEl.className = 'state';
    stateEl.textContent = 'Loading quotes…';
  } else if (visible.length === 0) {
    stateEl.hidden = false;
    stateEl.className = 'state';
    stateEl.textContent = quotes.length === 0 ? 'No quotes found.' : 'No quotes match your search.';
  } else {
    stateEl.hidden = true;
  }

  countEl.textContent = loading
    ? ''
    : visible.length === quotes.length
      ? quotes.length + (quotes.length === 1 ? ' quote' : ' quotes')
      : 'Showing ' + visible.length + ' of ' + quotes.length + ' quotes';
  loadMoreBtn.hidden = !hasMore || loading;
}

function syncStatusOptions(): void {
  const current = statusEl.value;
  const statuses = [...new Set(quotes.map((q) => q.status).filter(Boolean))].sort();
  statusEl.replaceChildren(new Option('All statuses', ''));
  for (const status of statuses) {
    statusEl.append(new Option(status, status));
  }
  statusEl.value = statuses.includes(current) ? current : '';
}

async function fetchPage(reset: boolean): Promise<void> {
  if (loading) return;
  if (!url || !key) {
    stateEl.hidden = false;
    stateEl.className = 'state error';
    stateEl.textContent =
      'Missing Supabase configuration: set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (see .env.example).';
    countEl.textContent = '';
    loadMoreBtn.hidden = true;
    return;
  }
  loading = true;
  if (reset) { offset = 0; hasMore = false; }
  render();
  try {
    const supabase = createSupabaseClient(url, key);
    const options: { status?: string; limit: number; offset: number } = {
      limit: PAGE_SIZE,
      offset,
    };
    if (statusEl.value) options.status = statusEl.value;
    const page = await listQuotes(supabase, options);
    quotes = reset ? page : quotes.concat(page);
    offset += page.length;
    hasMore = page.length === PAGE_SIZE;
    syncStatusOptions();
  } catch (error) {
    stateEl.hidden = false;
    stateEl.className = 'state error';
    stateEl.textContent = 'Could not load quotes: ' + (error instanceof Error ? error.message : String(error)) + ' Use Refresh to retry.';
    countEl.textContent = '';
    loadMoreBtn.hidden = true;
  } finally {
    loading = false;
    render();
  }
}

statusEl.addEventListener('change', () => { void fetchPage(true); });
searchEl.addEventListener('input', render);
refreshBtn.addEventListener('click', () => { void fetchPage(true); });
loadMoreBtn.addEventListener('click', () => { void fetchPage(false); });

void fetchPage(true);
