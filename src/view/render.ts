import type { Quote } from '../logic/index.js';

function formatDate(value: string | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function textOrDash(value: string | undefined): string {
  return value && value.trim() ? value : '—';
}

function field(label: string, valueEl: Node): HTMLDivElement {
  const wrapper = document.createElement('div');
  const dt = document.createElement('dt');
  dt.textContent = label;
  const dd = document.createElement('dd');
  dd.append(valueEl);
  wrapper.append(dt, dd);
  return wrapper;
}

export function quoteCard(
  quote: Quote,
  options?: {
    canManage?: boolean;
    onStatusChange?: (quote: Quote, status: 'pending' | 'published') => Promise<void>;
  },
): HTMLLIElement {
  const item = document.createElement('li');
  item.className = 'quote';

  const heading = document.createElement('h2');
  heading.textContent = textOrDash(quote.title);
  item.append(heading);

  const body = document.createElement('p');
  body.className = 'body';
  body.textContent = textOrDash(quote.body);
  item.append(body);

  const caption = document.createElement('p');
  caption.className = 'caption';
  caption.textContent = textOrDash(quote.caption);
  item.append(caption);

  const meta = document.createElement('dl');
  meta.className = 'meta';

  const idEl = document.createElement('span');
  idEl.className = 'id';
  idEl.textContent = textOrDash(quote.id);
  idEl.title = textOrDash(quote.id);
  meta.append(field('ID', idEl));

  const statusEl = document.createElement('span');
  if (options?.canManage && options.onStatusChange) {
    const control = document.createElement('div');
    control.className = 'status-control';
    const select = document.createElement('select');
    select.setAttribute('aria-label', 'Status for ' + textOrDash(quote.title));
    select.append(new Option('Pending', 'pending'), new Option('Published', 'published'));
    select.value = quote.status === 'published' ? 'published' : 'pending';
    select.addEventListener('change', () => {
      const nextStatus = select.value === 'published' ? 'published' : 'pending';
      select.disabled = true;
      void options.onStatusChange?.(quote, nextStatus).finally(() => {
        select.disabled = false;
        select.value = quote.status === 'published' ? 'published' : 'pending';
      });
    });
    control.append(select);
    meta.append(field('Status', control));
  } else {
    statusEl.className = 'badge';
    statusEl.textContent = textOrDash(quote.status);
    meta.append(field('Status', statusEl));
  }

  if (Array.isArray(quote.hashtags) && quote.hashtags.length > 0) {
    const tags = document.createElement('ul');
    tags.className = 'tags';
    for (const tag of quote.hashtags) {
      const li = document.createElement('li');
      li.textContent = tag;
      tags.append(li);
    }
    meta.append(field('Hashtags', tags));
  } else {
    meta.append(field('Hashtags', document.createTextNode('—')));
  }

  if (quote.url && /^https?:\/\//i.test(quote.url)) {
    const link = document.createElement('a');
    link.href = quote.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = quote.url;
    meta.append(field('URL', link));
  } else {
    meta.append(field('URL', document.createTextNode(textOrDash(quote.url))));
  }

  meta.append(field('Created', document.createTextNode(formatDate(quote.created_at))));
  meta.append(field('Updated', document.createTextNode(formatDate(quote.updated_at))));

  item.append(meta);
  return item;
}

export function matchesSearch(quote: Quote, term: string): boolean {
  if (!term) return true;
  const haystack = [quote.title, quote.body, quote.caption, ...(quote.hashtags ?? [])]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return haystack.includes(term);
}
