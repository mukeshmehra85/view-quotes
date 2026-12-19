# The Curious Mind — Quotes Viewer

A read-only browser list of quotes stored in Supabase, built with Vite +
TypeScript and deployed to GitHub Pages.

## Project structure

```
src/
  logic/    Environment-agnostic core: Supabase client factory, quote
            queries (list/create/update/delete), Zod types. Runs in both
            the browser and Node — no dotenv, no process.env.
  server/   Node-only layer: loads .env, provides the shared client
            (secret key), and the seed/test script.
  view/     Browser UI: index.html, main.ts (data + state), render.ts
            (DOM building), styles.css.
public/
  logo.png  Site logo (header + favicon).
```

## Local development

```bash
cp .env.example .env   # fill in SUPABASE_URL + publishable key (see below)
npm install
npm run dev            # http://localhost:5173
```

`.env` needs:

| Variable | Used by | Notes |
|---|---|---|
| `SUPABASE_URL` | server scripts | |
| `SUPABASE_SECRET_KEY` | server scripts | Bypasses RLS — never expose in the browser |
| `VITE_SUPABASE_URL` | view | Same URL, inlined at build time |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | view | Publishable (anon) key — safe to expose, RLS makes it read-only |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server for the view |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Preview the production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test:supabase` | Server-side showcase against the `quotes` table |

## Deploying to GitHub Pages

1. Push to `main`. The workflow in `.github/workflows/deploy.yml` builds
   with Vite and publishes `dist/` via the official Pages actions.
2. In the repo settings, set **Settings → Pages → Source: GitHub Actions**.
3. Set repository variables **Settings → Secrets and variables → Actions →
   Variables**: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
   (For a public project you can instead commit a `.env` with just these
   two publishable values — never commit the secret key.)

The build uses `base: './'`, so assets resolve correctly under the
project subpath (`https://<user>.github.io/<repo>/`).

## Database requirements

The browser uses the publishable key, so RLS must allow public reads:

```sql
create policy "Public can view quotes"
  on public.quotes for select to anon using (true);
```

Writes remain restricted to authenticated users / the secret key.

## Quote management

The browser supports Supabase Auth sign-in for authenticated quote management:

- signed-out users can read published quotes only;
- authenticated users can add single or multiple quotes;
- authenticated users can change quote status between `pending` and `published`.

Apply `supabase/migrations/20261219184551_quote_management_rls.sql` to the
Supabase project. The migration enables RLS, grants public read access only to
published quotes, and allows authenticated users to insert and update quotes.
