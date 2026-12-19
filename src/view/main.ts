import {
  createBrowserSupabaseClient,
  createQuote,
  insertMultipleRecords,
  listQuotes,
  quotePayloadSchema,
  updateQuote,
  type Quote,
  type QuoteInput,
  type QuotePayload,
} from '../logic/index.js';
import { matchesSearch, quoteCard } from './render.js';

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
const addQuoteBtn = document.getElementById('add-quote') as HTMLButtonElement;
const signInBtn = document.getElementById('sign-in') as HTMLButtonElement;
const signOutBtn = document.getElementById('sign-out') as HTMLButtonElement;
const signInDialog = document.getElementById('sign-in-dialog') as HTMLDialogElement;
const signInForm = document.getElementById('sign-in-form') as HTMLFormElement;
const signInError = document.getElementById('sign-in-error') as HTMLElement;
const signInCancel = document.getElementById('sign-in-cancel') as HTMLButtonElement;
const signInSubmit = document.getElementById('sign-in-submit') as HTMLButtonElement;
const addQuoteDialog = document.getElementById('add-quote-dialog') as HTMLDialogElement;
const addQuoteForm = document.getElementById('add-quote-form') as HTMLFormElement;
const addQuoteCancel = document.getElementById('add-quote-cancel') as HTMLButtonElement;
const addQuoteSubmit = document.getElementById('add-quote-submit') as HTMLButtonElement;
const addQuoteError = document.getElementById('add-quote-error') as HTMLElement;
const quoteEntries = document.getElementById('quote-entries') as HTMLElement;
const addAnotherBtn = document.getElementById('add-another') as HTMLButtonElement;
const messageEl = document.getElementById('message') as HTMLElement;

let quotes: Quote[] = [];
let offset = 0;
let hasMore = false;
let loading = false;
let isAdmin = false;

const supabase =
  url && key ? createBrowserSupabaseClient(url, key) : null;

function showMessage(text: string, error = false): void {
  messageEl.textContent = text;
  messageEl.className = error ? 'message error' : 'message';
}

function render(): void {
  const term = searchEl.value.trim().toLowerCase();
  const visible = quotes.filter((quote) => matchesSearch(quote, term));
  listEl.replaceChildren(...visible.map((quote) =>
    quoteCard(quote, {
      canManage: isAdmin,
      onStatusChange: changeStatus,
    }),
  ));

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
    if (!supabase) {
      throw new Error('Supabase client is not configured.');
    }
    const options: { status?: string; limit: number; offset: number } = {
      limit: PAGE_SIZE,
      offset,
    };
    if (isAdmin) {
      if (statusEl.value) options.status = statusEl.value;
    } else {
      options.status = 'published';
    }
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

function makeField(label: string, name: string, kind: 'input' | 'textarea' | 'select' = 'input'): HTMLDivElement {
  const wrapper = document.createElement('div');
  wrapper.className = 'field';
  const labelEl = document.createElement('label');
  labelEl.textContent = label;
  const control = document.createElement(kind === 'textarea' ? 'textarea' : kind === 'select' ? 'select' : 'input');
  control.id = name + '-' + crypto.randomUUID();
  control.setAttribute('name', name);
  labelEl.htmlFor = control.id;
  if (control instanceof HTMLInputElement) {
    control.type = name === 'url' ? 'url' : 'text';
  }
  if (control instanceof HTMLTextAreaElement) {
    control.rows = 3;
  }
  wrapper.append(labelEl, control);
  return wrapper;
}

function addQuoteEntry(): void {
  const entry = document.createElement('section');
  entry.className = 'quote-entry';

  const heading = document.createElement('div');
  heading.className = 'entry-heading';
  const headingText = document.createElement('h3');
  headingText.textContent = 'Quote ' + (quoteEntries.children.length + 1);
  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'remove-entry';
  removeBtn.textContent = 'Remove';
  removeBtn.addEventListener('click', () => {
    entry.remove();
    renumberEntries();
  });
  heading.append(headingText, removeBtn);

  const title = makeField('Title', 'title');
  title.querySelector('input')?.setAttribute('required', '');
  const body = makeField('Body', 'body', 'textarea');
  body.querySelector('textarea')?.setAttribute('required', '');
  const caption = makeField('Caption', 'caption', 'textarea');
  caption.querySelector('textarea')?.setAttribute('required', '');

  const hashtags = makeField('Hashtags', 'hashtags');
  hashtags.querySelector('input')?.setAttribute('placeholder', 'curious, motivation, science');

  const statusField = makeField('Status', 'status', 'select');
  const statusSelect = statusField.querySelector('select');
  if (statusSelect) {
    statusSelect.append(new Option('Pending', 'pending'), new Option('Published', 'published'));
  }

  const url = makeField('URL', 'url');
  url.querySelector('input')?.setAttribute('placeholder', 'https://example.com');

  entry.append(heading, title, body, caption, hashtags, statusField, url);
  quoteEntries.append(entry);
  renumberEntries();
}

function renumberEntries(): void {
  const entries = [...quoteEntries.querySelectorAll<HTMLElement>('.quote-entry')];
  entries.forEach((entry, index) => {
    const heading = entry.querySelector('h3');
    if (heading) heading.textContent = 'Quote ' + (index + 1);
  });
  entries.forEach((entry) => {
    const remove = entry.querySelector<HTMLButtonElement>('.remove-entry');
    if (remove) remove.disabled = entries.length === 1;
  });
  addQuoteSubmit.textContent = entries.length === 1 ? 'Save quote' : 'Save ' + entries.length + ' quotes';
}

function openAddQuote(): void {
  quoteEntries.replaceChildren();
  addQuoteError.textContent = '';
  addQuoteEntry();
  addQuoteDialog.showModal();
}

function readEntry(entry: HTMLElement): QuoteInput {
  const getValue = (name: string): string =>
    (entry.querySelector('[name="' + name + '"]') as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null)?.value.trim() ?? '';

  return {
    title: getValue('title'),
    body: getValue('body'),
    caption: getValue('caption'),
    hashtags: getValue('hashtags')
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean),
    status: getValue('status') === 'published' ? 'published' : 'pending',
    url: getValue('url'),
  };
}

async function changeStatus(quote: Quote, status: 'pending' | 'published'): Promise<void> {
  if (!supabase) return;
  try {
    const updated = await updateQuote(supabase, quote.id, { status });
    if (!updated) throw new Error('The quote no longer exists.');
    const index = quotes.findIndex((item) => item.id === quote.id);
    if (index >= 0) {
      quotes[index] = updated;
    }
    quote.status = updated.status;
    if (updated.updated_at) {
      quote.updated_at = updated.updated_at;
    }
    showMessage(status === 'published' ? 'Quote published.' : 'Quote moved to pending.');
    if (!isAdmin) {
      await fetchPage(true);
    } else {
      render();
    }
  } catch (error) {
    showMessage(error instanceof Error ? error.message : 'Could not update quote status.', true);
  }
}

signInBtn.addEventListener('click', () => {
  signInError.textContent = '';
  signInDialog.showModal();
});
signInCancel.addEventListener('click', () => signInDialog.close());

signInForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!supabase) return;
  signInError.textContent = '';
  signInSubmit.disabled = true;
  try {
    const formData = new FormData(signInForm);
    const email = String(formData.get('email') ?? '').trim();
    const password = String(formData.get('password') ?? '');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    signInDialog.close();
    signInForm.reset();
  } catch (error) {
    signInError.textContent = error instanceof Error ? error.message : 'Sign-in failed.';
  } finally {
    signInSubmit.disabled = false;
  }
});

signOutBtn.addEventListener('click', async () => {
  if (!supabase) return;
  await supabase.auth.signOut();
});

addQuoteBtn.addEventListener('click', openAddQuote);
addQuoteCancel.addEventListener('click', () => addQuoteDialog.close());
addAnotherBtn.addEventListener('click', addQuoteEntry);

addQuoteForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!supabase || !isAdmin) return;

  addQuoteError.textContent = '';
  addQuoteSubmit.disabled = true;
  addAnotherBtn.disabled = true;

  try {
    const entries = [...quoteEntries.querySelectorAll<HTMLElement>('.quote-entry')];
    const inputs: QuoteInput[] = entries.map(readEntry);
    const payloads: QuotePayload[] = inputs.map((input) => quotePayloadSchema.parse(input));

    if (entries.length === 1) {
      await createQuote(supabase, payloads[0] as QuoteInput);
      showMessage('Quote created.');
    } else {
      await insertMultipleRecords(supabase, payloads as QuoteInput[]);
      showMessage(entries.length + ' quotes created.');
    }

    addQuoteDialog.close();
    await fetchPage(true);
  } catch (error) {
    addQuoteError.textContent = error instanceof Error ? error.message : 'Could not save quotes.';
  } finally {
    addQuoteSubmit.disabled = false;
    addAnotherBtn.disabled = false;
  }
});

function setAdminState(admin: boolean): void {
  isAdmin = admin;
  addQuoteBtn.hidden = !admin;
  signInBtn.hidden = admin;
  signOutBtn.hidden = !admin;
  statusEl.replaceChildren(
    new Option('All statuses', ''),
    new Option('Pending', 'pending'),
    new Option('Published', 'published'),
  );
  if (!admin) statusEl.value = '';
  render();
  void fetchPage(true);
}

async function initializeAuth(): Promise<void> {
  if (!supabase) {
    await fetchPage(true);
    return;
  }

  const { data } = await supabase.auth.getUser();
  setAdminState(data.user !== null);

  supabase.auth.onAuthStateChange((_event, session) => {
    setAdminState(session?.user !== null);
  });
}

void initializeAuth();
