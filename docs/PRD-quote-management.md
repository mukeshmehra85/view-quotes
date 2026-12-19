# PRD: Quote Entry and Publishing Management

**Status:** Draft v1.0 — 2026-12-19
**Feature:** Add one or more quotes and change a quote's status between `pending` and `published`
**Audience:** Product owner, design, frontend, and backend implementation

## 1. Summary

Add an authenticated quote-management experience to The Curious Mind. Administrators can add a single quote or submit several quotes in one form, then change each quote's status from `pending` to `published` (and optionally back to `pending`) in the existing quote list.

The feature uses the existing `quotes` table JSONB payload and reuses the create, bulk-create, list, and update helpers in `src/logic/quotes.ts`.

## 2. Goals

- Allow an authenticated administrator to create a quote.
- Allow one form submission to create one or multiple quotes.
- Default newly created quotes to `pending`.
- Allow status changes from `pending` to `published` and, for publishing corrections, from `published` back to `pending`.
- Prevent invalid or duplicate quote submissions through clear validation.
- Keep public browsing limited to published quotes only.
- Preserve existing list, search, filter, refresh, pagination, and public-read behavior.

## 3. Non-goals

- Editing or deleting quote content is not required in this version.
- Bulk import from CSV, spreadsheet, or file upload is not required.
- Scheduling publication for a future date is not required.
- Author accounts, roles beyond an authenticated administrator, and moderation workflows are not required.
- Real-time updates across open browser sessions are not required.

## 4. User Stories

### US-1 Add a single quote

As an authenticated administrator, I want to open an Add Quote form and enter the required quote data so that I can create a pending quote.

### US-2 Add multiple quotes

As an authenticated administrator, I want to add more than one quote in the same form and submit them together so that I can enter a batch efficiently.

### US-3 Publish a pending quote

As an authenticated administrator, I want to change a quote's status from `pending` to `published` so that it becomes available to the public quote feed.

### US-4 Return a published quote to pending

As an authenticated administrator, I want to change a published quote back to `pending` so that I can remove it from public display or correct it before republishing.

## 5. Data Model

The existing `QuotePayload` schema remains the data contract.

| Field | Type | Required | Default | Rules |
|---|---|---:|---|---|
| `title` | string | Yes | - | Trimmed; 1-120 characters |
| `body` | string | Yes | - | Trimmed; 1-1,000 characters |
| `caption` | string | Yes | - | Trimmed; 1-500 characters |
| `hashtags` | string[] | No | `[]` | Comma-separated in the form; trim whitespace, remove empty values, normalize to lowercase, and remove duplicates |
| `status` | enum | No | `pending` | Only `pending` or `published` |
| `url` | string | No | `""` | Optional; accept only absolute `http://` or `https://` URLs |

The record remains stored as:

```ts
interface QuoteRecord {
  id: string;
  payload: QuotePayload;
  created_at: string;
  updated_at: string;
}
```

Status is metadata stored inside the `payload` JSONB. Existing data with no status must be normalized to `pending` by `quotePayloadSchema`.

## 6. Functional Requirements

### FR-1 Quote entry form

- Add an `Add Quote` button in the application header.
- Opening the button must display a modal or dedicated quote-entry view.
- The form must show `Title`, `Body`, `Caption`, `Hashtags`, `Status`, and `URL`.
- `Title`, `Body`, and `Caption` must be marked required.
- `Status` must default to `pending`.
- `URL` must only accept an absolute HTTP or HTTPS URL.
- The form must support keyboard submission and accessible labels/error messages.

### FR-2 Single quote submission

- Submitting valid data creates exactly one quote.
- The create operation must reuse `createQuote()`.
- On success, close or reset the form, show a success message, and refresh the quote list.
- New quotes must appear after a successful refresh because the list is ordered newest first.

### FR-3 Multiple quote submission

- The form must support repeatable quote entries.
- A new entry is added with an `Add another quote` action.
- Each entry has its own remove action; at least one entry must remain.
- Reusing the form's shared status selection is allowed: if provided, all entries receive the selected status.
- Submitting a batch calls `insertMultipleRecords()` once.
- The batch is atomic from the UI perspective: show a partial-failure warning only if the database/API explicitly reports rejected rows; otherwise retain submitted entries when the operation fails.
- Successful batch submission closes or resets the form and refreshes the list.

### FR-4 Status change

- Every quote card in the administrator view must include a status control.
- The control must allow `pending` and `published`.
- Changing status calls `updateQuote(id, { status })`.
- The UI must show a saving state and disable the control until the update succeeds or fails.
- On success, update the card immediately and show `Quote published` or `Quote moved to pending`.
- On failure, restore the previous status and show a concise error with retry capability.
- Publishing or pending changes must update `updated_at`.

### FR-5 Status filtering

- The existing status filter must include `All statuses`, `Pending`, and `Published`.
- Pending quotes must remain visible in the administrator view.
- Public browsing must display only quotes with `status: "published"`.

### FR-6 Authentication and authorization

- Quote creation and status updates must require an authenticated administrator.
- The browser's publishable key may be used only for public reads.
- Write operations must use a Supabase-authenticated session or a server-side secret.
- RLS policies must deny anonymous insert/update/delete operations.

## 7. Validation and Error Handling

- Validation must run in the form and again through Zod in `quotePayloadSchema`.
- Required-field errors must identify the field and remain associated with that field.
- Empty or duplicate hashtags must be normalized rather than rejected.
- Invalid URLs must be rejected before submission.
- Batch submission must prevent submission until every active entry is valid.
- Network or database failures must not claim that quotes were saved.
- Success and error messages must use an accessible live region.

## 8. UX Requirements

- Desktop: form can use a centered modal; quote entries may be stacked or displayed in a single responsive form section.
- Mobile: form controls must be full-width and fit the viewport without horizontal scrolling.
- Status control must use a clear, concise label rather than only a color.
- Status must be visually distinct using existing card badge styles.
- Loading states must prevent duplicate submissions.
- No quote content should be inserted using `innerHTML`.
- Existing quote cards must continue to display all stored fields.

## 9. Security and Data Requirements

- Never expose `SUPABASE_SECRET_KEY` or a service-role key in browser code or Vite variables.
- Use HTTPS URLs only for public quote links.
- Sanitize rendered text by DOM APIs or framework-safe text binding.
- Supabase RLS must allow public `SELECT` for published quotes and restrict writes to authenticated administrators.
- Before the public view switches to published-only filtering, existing `pending` records must remain hidden from the public list.

Example RLS direction:

```sql
create policy "Public can view published quotes"
  on public.quotes
  for select
  to anon
  using (payload->>'status' = 'published');

create policy "Administrators can manage quotes"
  on public.quotes
  for all
  to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() is not null);
```

The exact policy should match the project's Supabase user/role model and be deployed as a migration.

## 10. Acceptance Criteria

- [ ] An authenticated administrator can open the Add Quote form.
- [ ] The form shows all quote fields and marks `Title`, `Body`, and `Caption` required.
- [ ] A valid single quote can be submitted and stored with status `pending` by default.
- [ ] The administrator can add and remove repeatable entries and submit multiple valid quotes in one operation.
- [ ] Hashtags, URLs, and status are normalized and validated according to §5.
- [ ] A pending quote can be changed to `published` and the card/list refreshes with the new status.
- [ ] A published quote can be changed back to `pending`.
- [ ] Failed status changes restore the original control value and display an error.
- [ ] A failed batch submission does not close or discard the user's entries.
- [ ] Public quote reads show only published quotes.
- [ ] Anonymous users cannot create or update quotes.
- [ ] Loading, validation, empty, and error states remain accessible and readable.
- [ ] `npm run typecheck` passes.
- [ ] `npm run build` passes.

## 11. Technical Implementation Notes

1. Confirm the current Supabase table shape and whether `payload.status` is the canonical status field.
2. Update public fetching to filter on `payload.status = 'published'`; retain pending/published filtering in the administrator view.
3. Add an authenticated session check and sign-in/sign-out path if one is not already present.
4. Build a repeatable Add Quote form with one or more `QuoteInput` entries.
5. Add create and batch-create service calls through `createQuote()` and `insertMultipleRecords()`.
6. Add status update controls through `updateQuote()`.
7. Add RLS policies and targeted tests or manual Supabase verification.
8. Keep `toQuote()` and `quotePayloadSchema` as the shared normalization boundary.

## 12. Test Scenarios

### Functional

- Create a quote with all required fields and no optional fields; confirm `status` is `pending`.
- Create a quote with comma-separated hashtags; confirm trimming, deduplication, and normalization.
- Create three quotes in one submission; confirm all rows are inserted.
- Add a second entry and remove it; confirm the form remains usable.
- Change a quote from `pending` to `published`; confirm public visibility.
- Change a quote from `published` to `pending`; confirm public visibility is removed.

### Validation

- Submit with each required field empty.
- Submit with an invalid URL.
- Submit a batch where one entry is invalid; confirm no entries are submitted.
- Submit duplicate hashtags and verify they are stored once.

### Failure and Security

- Simulate a network/database write failure; confirm no success message appears and entries remain available.
- Simulate a status update failure; confirm the control reverts.
- Attempt writes with the anonymous key or anonymous session; confirm RLS rejects them.
- Confirm publishable browser configuration contains no secret key.

## 13. Open Decisions

| # | Decision | Recommendation |
|---|---|---|
| D1 | Authentication provider | Use Supabase Auth for MVP; confirm whether an existing sign-in flow exists |
| D2 | Administrator identification | Start with any authenticated Supabase user, then add a role claim or allow-list if stricter access is required |
| D3 | Public visibility filter | Filter by `payload.status = 'published'` in the query and enforce with RLS |
| D4 | Batch form interaction | Repeatable in-page form entries with “Add another quote”; no file import |
