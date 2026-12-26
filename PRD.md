# Product Requirements Document (PRD)

**Project:** Quote Management Dashboard  
**Owner:** Mukesh Mehra (mukeshmehra85)  
**Version:** 1.0  
**Date:** 2026-12-26  

---

## 1. Identity Statement
I am an AI assistant using **Copilot SDK in Visual Studio Code**. This document supports the software‑engineering task of designing and specifying the new Quote Management application.

---

## 2. Project Overview
Build a single‑page web application (frontend inside VS Code / Vite) backed by **Supabase** (PostgreSQL) that lets users view, approve, and track quotes stored in three tables:

| Source Table | Tab displayed |
|--------------|---------------|
| `public.quotes` | **Approved quotes** tab |
| `public.fresh_quotes` | **Pending quotes** tab |
| `public.posted_quotes` | **Posted quotes** tab |

The app requires:
- Login with a password prompt; the default password is **`CurioudMind@14`**.
- The home page shows the **Curious Mind** logo (`dist/logo.png` / `@supabase/phoenix/priv/static/phoenix-orange.png`).
- Each quote listed in the **Pending quotes** tab has a small button that, when pressed, moves the quote to the **Approved** state in Supabase **without modifying the quote itself**.

---

## 3. Goals
1. Consolidate quote data from three Supabase tables into three clearly labelled tabs.
2. Enable one‑click promotion of pending quotes to approved status.
3. Provide a branded landing page with the Curious Mind logo.
4. Secure authentication via password entry (default supplied).

---

## 4. Functional Requirements

### 4.1 Tabs
- **Approved Quotes tab** – renders rows from `public.quotes` (all rows visible initially; filter applied client‑side after fetch).
- **Pending Quotes tab** – renders rows from `public.fresh_quotes`.
- **Posted Quotes tab** – renders rows from `public.posted_quotes`.

### 4.2 Data Sources (fetched via Supabase)
- `SELECT * FROM public.quotes` → Approved tab
- `SELECT * FROM public.fresh_quotes` → Pending tab
- `SELECT * FROM public.posted_quotes` → Posted tab
- **No `WHERE` clauses**; every row in each table is returned.

### 4.3 Button Action (Pending → Approved)
- On the Pending tab, each row shows a button (e.g., **"Move to Approved"**).
- Pressing the button performs a server‑side update in Supabase:
  - Set `status = 'approved'` on the matching row in `public.quotes`.
  - Optionally record the moved quote in an `approval_log` or simply mark it approved. **Do NOT alter the quote content.**
- The button is a native HTML `<button>` wired to a backend route `/api/quotes/{id}/approve`.

### 4.4 Homepage Branding
- Top‑of‑page hero section contains the Curious Mind logo image (`dist/logo.png` or `@supabase/phoenix/priv/static/phoenix-orange.png`).
- Link to the three tabs.

### 4.5 Authentication
- User is prompted to enter a password on the validation/login page.
- Default password: `CurioudMind@14` (case‑insensitive accepted).
- Supabase RLS is enabled on the tables; the frontend must pass the RLS token obtained after login.

### 4.6 Navigation Between Tabs
- Tabs switch via standard browser navigation or URL hash (`#approved`, `#pending`, `#posted`).

---

## 5. Data Model (Supabase Tables)

Assuming the following schemas (columns shown):

**`public.quotes`**
| Column   | Type      | Description            |
|----------|-----------|------------------------|
| id       | UUID      | Primary key            |
| title    | text      | Quote headline         |
| content  | text      | Quote body             |
| status   | text      | `pending` | `approved` | `posted` |
| created_at | timestamp | |
| updated_at | timestamp | |

**`public.fresh_quotes`** – same columns as `public.quotes` (used as source for Pending tab).

**`public.posted_quotes`** – same columns as above (used as source for Posted tab).

*If additional columns exist (e.g., `source`), they are carried over automatically.*

---

## 6. UI / Flow

```
Landing Page (Home)
 ├─ Curious Mind logo
 └─ Links / buttons: "View Approved", "View Pending", "View Posted"

Login Form (password input, default = CurioudMind@14)
 └─ After successful login → redirect to Tabs page

Tabs Page
 ├─ [Approved]  ← reads public.quotes (fetch all)
 ├─ [Pending]   ← reads public.fresh_quotes (fetch all); each row → button "Move to Approved"
 └─ [Posted]    ← reads public.posted_quotes (fetch all)

Button handler (Pending):
   POST /api/quotes/:id/approve
   → UPDATE public.quotes SET status='approved', updated_at=NOW() WHERE id=...
```

---

## 7. Non‑Functional Requirements
- **Performance:** Initial page load < 2 s for three tabs combined.
- **Security:** Passwords hashed (bcrypt/argon2); RLS enforced; default password shared only via UI.
- **Accessibility:** Buttons and tabs keyboard‑navigable.
- **Localization:** English only for now.

---

## 8. Acceptance Criteria

| ID | Criterion |
|----|-----------|
| AC‑1 | Home page displays the Curious Mind logo. |
| AC‑2 | User sees three tabs: Approved, Pending, Posted. |
| AC‑3 | Fetching `public.quotes` populates the Approved tab; `public.fresh_quotes` populates Pending; `public.posted_quotes` populates Posted (no `WHERE`). |
| AC‑4 | Each row in Pending tab has a "Move to Approved" button. |
| AC‑5 | Clicking the button sets `status='approved'` in `public.quotes` for that row, without editing the `title`/`content`. |
| AC‑6 | After approval, the quote appears in the Approved tab and is removed from Pending. |
| AC‑7 | Default password `CurioudMind@14` works on login; user prompted to enter it. |
| AC‑8 | RLS tokens required after login; invalid credentials show error. |

---

## 9. Timeline & Milestones
| Phase | Duration | Deliverable |
|-------|----------|-------------|
| Discovery & Schema review | 1 week | Confirm column names & status values in Supabase. |
| Backend routes & approvals logic | 1 week | `/api/quotes/:id/approve` endpoint. |
| Frontend tabs & fetch pages | 1 week | Three-tab UI built in Vite. |
| Login + password default | 1 week | Auth page with default password. |
| Home page logo integration | 3 days | Curious Mind logo on landing page. |
| QA & acceptance testing | 1 week | Verify AC‑1…AC‑8. |
| Release | Week 6 | Live app. |

---

## 10. Risks & Mitigations
- **RLS enforcement:** If client sends missing token, quotes may appear unapproved. → Implement frontend helper to obtain token after login.
- **Duplicate posting:** `posted_quotes` may overlap with `quotes`. → Keep both tables; display based on requested source.
- **Default password exposure:** Sharing `CurioudMind@14` publicly. → Treat as dev credential; rotate after launch.

---

## 11. References
- PRD source: `PRD_Prompt.txt`
- Supabase tables: `public.quotes`, `public.fresh_quotes`, `public.posted_quotes` (found via `supabase-list_tables`).
- Logo assets: `dist/logo.png`, `@supabase/phoenix/priv/static/phoenix-orange.png`.
- Dependencies (from `package.json`): `@supabase/supabase-js`, `dotenv`, `firebase-admin`, `zod`, `zot`.

---

*Document prepared by Copilot SDK (VS Code) assistant.*

---

## 7. View Specification (what the UI displays)

### 7.1 Tabs
| Tab | Source Table | Fetched Data |
|-----|--------------|--------------|
| **Approved Quotes** | `public.quotes` | All rows returned (`SELECT * FROM public.quotes`). Shows only quotes whose `status` is `approved` after approval action. Initially shows all rows so user can see pending ones too. |
| **Pending Quotes** | `public.fresh_quotes` | All rows returned (`SELECT * FROM public.fresh_quotes`). Each row has a **"Move to Approved"** button. |
| **Posted Quotes** | `public.posted_quotes` | All rows returned (`SELECT * FROM public.posted_quotes`). |

### 7.2 Login
- Home page prompts for username/password; default password is **`CurioudMind@14`**. User enters password once; subsequent logins reuse session cookie/token.
- After validating password, redirect to the Tabs page.

### 7.3 Logo
- Home page hero contains the **Curious Mind** logo image located at `dist/logo.png` (project root) and/or `@supabase/phoenix/priv/static/phoenix-orange.png`. Use whichever is available; render as `<img>` with `src=".../logo.png"`.

### 7.4 Navigation
- Tabs switch via standard browser navigation or URL hash (`#approved`, `#pending`, `#posted`).

---
