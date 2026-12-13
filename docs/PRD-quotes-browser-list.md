Drafting your PRD for a browser quote list — first checking the attached notes and current Supabase helpers to ground it in the existing code. 

Read 
Completed with input: {
  "path": "C:\\Users\\mukes\\AppData\\Roaming\\Code\\agentSessionData\\518a9915-e2ba-4922-8623-992c7eeba832\\attachments\\30179bad-ce17-4e44-8da5-0545c4b613c1\\file_Untitled-1.txt"
}

Read 
Completed with input: {
  "path": "H:\\DailyQuotes\\generate-ai-quotes\\src\\supabase\\quotes.ts"
}

Read 
Completed with input: {
  "path": "H:\\DailyQuotes\\generate-ai-quotes\\src\\supabase\\types.ts"
}

Read 
Completed with input: {
  "path": "H:\\DailyQuotes\\generate-ai-quotes\\src\\supabase\\client.ts"
}

Read 
Completed with input: {
  "path": "H:\\DailyQuotes\\generate-ai-quotes\\package.json"
}

Read 
Completed with input: {
  "path": "H:\\DailyQuotes\\generate-ai-quotes\\src\\supabase\\test.ts"
}

"Search" failed
Tool execution failed: rg: ["H:\\DailyQuotes\\generate-ai-quotes"]: IO error for operation on ["H:\\DailyQuotes\\generate-ai-quotes"]: The filename, directory name, or volume label syntax is incorrect. (os error 123)

Find files matching `**/*.md`

Read 
Completed with input: {
  "path": "H:\\DailyQuotes\\generate-ai-quotes\\src\\supabase\\index.ts"
}

# PRD: Browser Quote List from Supabase

**Status:** Draft v1.0 — 2026-12-12  
**Scope:** Read-only web page listing all quotes stored in Supabase, showing every field.  
**Note:** This PRD is provided in chat for review. Save it as `docs/PRD-quotes-browser-list.md` and implement it in Agent mode.

## 1. Problem

Quotes exist in the Supabase `quotes` table and are accessible only via scripts such as `test.ts`. There is no browser view to inspect, verify, or browse the stored quotes.

## 2. Goals

- Fetch all quotes from Supabase and display them in a browser list.
- Show **all fields** for every quote.
- Reuse existing data code in `quotes.ts` and `types.ts` where possible.
- Handle loading, empty, and error states clearly.

**Non-goals (MVP):** create/edit/delete in the browser, authentication, realtime updates, public deployment.

## 3. Data Model

Canonical fields from `types.ts` (`Quote`, flattened from the `payload` JSONB column):

| Field | Type | Display |
|---|---|---|
| `id` | string (UUID) | Monospace, truncated with full value on hover/title |
| `title` | string | Heading |
| `body` | string | Main text |
| `caption` | string | Secondary text block |
| `hashtags` | string[] | Chips, one per tag; `—` if empty |
| `status` | string | Badge (e.g. `pending`) |
| `url` | string | Link if non-empty, else `—` |
| `created_at` | ISO timestamp | Localized date/time |
| `updated_at` | ISO timestamp | Localized date/time |

**Discrepancy to resolve:** the attached sample quotes use `type`, `content`, `attribution`, `category`, and `source`, which are **not** in `quotePayloadSchema` and would be stripped on insert. Decision D2 below must be made before implementation: either extend the schema/payload to store them, or map `content → body` and drop the rest. The page must show every field actually stored.

## 4. Functional Requirements

- **FR-1 Fetch all:** Retrieve every quote, newest first (existing order in `listQuotes`), using pagination (e.g. 50 per page with “Load more”) rather than one unbounded query.
- **FR-2 List display:** Render one list item/card per quote containing all fields in §3.
- **FR-3 Status filter:** Dropdown to filter by `status` (values derived from data, plus “All”).
- **FR-4 Search:** Client-side text search over `title`, `body`, `caption`, and `hashtags`.
- **FR-5 Refresh:** Button to re-fetch and re-render.
- **FR-6 States:** Loading indicator, empty state (“No quotes found”), and error message with retry on failure.
- **FR-7 Count:** Show total number of quotes loaded/matching.

## 5. UX Requirements

- Responsive single-column list on mobile; centered max-width column on desktop.
- Semantic markup (`<ul>`, headings, labelled controls), keyboard-accessible filter/search/refresh, sufficient contrast.
- Long `body`/`caption` text wraps fully; no truncation of any field.

## 6. Technical Design (Recommended MVP)

A small local Node server reuses the existing server-side Supabase code, so the secret key never reaches the browser. `client.ts` uses `dotenv`/`process.env` and cannot run in a browser unchanged.

```mermaid
flowchart LR
    B[Browser] -->|GET /api/quotes?status=&limit=&offset=| S[Local Node server<br/>tsx]
    S -->|listQuotes| Q[quotes.ts]
    Q -->|Supabase JS| DB[(Supabase<br/>quotes table)]
    DB --> Q
    Q --> S
    S -->|JSON: Quote[]| B
```

**Proposed files (to create in Agent mode):**

- `src/web/server.ts` — serves the page and `GET /api/quotes`, delegating to `listQuotes()`; validates query params.
- `src/web/public/index.html`, `app.ts`, `styles.css` — list UI, filter, search, refresh.
- `package.json` — add `"web": "tsx src/web/server.ts"`.

**API contract:** `GET /api/quotes?status=pending&limit=50&offset=0` → `Quote[]` as defined in §3.

**Known issue to verify first:** `listQuotes` filters with `.eq('status', …)`, but `status` lives inside the `payload` JSONB. Confirm the live table schema; if there is no `status` column, filter via `payload->>'status'` or a generated column.

**Security:** never expose `SUPABASE_SECRET_KEY`/`SUPABASE_SERVICE_ROLE_KEY` to the browser; render quote text via `textContent` (no unescaped `innerHTML`) to prevent XSS; only link `http(s)` URLs with `rel="noopener"`.

**Alternative considered:** browser-direct Supabase with the publishable key — simpler hosting, but requires a browser client refactor, RLS `SELECT` policies, and Data API grants.

## 7. Acceptance Criteria

- [ ] Page loads in a browser and lists every quote in the table, newest first.
- [ ] Every field in §3 is visible for each quote; empty values show `—`.
- [ ] Status filter, search, refresh, and “Load more” pagination work.
- [ ] Loading, empty, and error states display correctly (including with Supabase unreachable).
- [ ] No secret key is present in browser-delivered code.
- [ ] `npx tsc --noEmit` passes for the new files.

## 8. Verification

1. Run `npm run test:supabase` to confirm seed data exists.
2. Run `npm run web`, open the local URL, and compare the list against `listQuotes()` output.
3. Test filter/search/pagination and the error state (temporarily invalid `.env`).

## 9. Open Decisions

| # | Decision | Recommendation |
|---|---|---|
| D1 | Server proxy vs browser-direct Supabase | Server proxy for MVP (reuses existing code, keeps secret server-side) |
| D2 | Store `type`/`attribution`/`category`/`source`/`content` from the sample? | Extend `quotePayloadSchema` if these must be shown; otherwise map `content → body` |
| D3 | `status` filter: JSONB path vs generated column | Verify live schema first, then choose |

## 10. Implementation Steps

1. Resolve D2/D3; verify live `quotes` table schema.
2. Fix/confirm the `status` filter in `listQuotes`.
3. Add `src/web/server.ts` with `GET /api/quotes`.
4. Build the list UI with all fields, states, filter, search, and pagination.
5. Add the `web` npm script; typecheck and manually verify per §8.