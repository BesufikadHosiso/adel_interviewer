# Dashboard build plan

Private results dashboard for the developer. This was listed as out of scope
in `context.md`; the public interview flow does not change.

## Approach
- No new libraries. Reuse what exists:
  - server-only Supabase REST calls (`lib/db.ts`)
  - HMAC-signed httpOnly cookie pattern (`lib/session.ts`)
  - fixed-window `rateLimit` (`lib/ratelimit.ts`)
  - OpenAI-compatible AI call pattern (`lib/ai.ts`)
  - prompts (`lib/prompt.ts`)
- One admin user (the developer). Login is an `ADMIN_PASSWORD` env var plus a
  signed httpOnly cookie. No Supabase Auth, no public sign-up.
- Every admin page and admin API route checks admin on the server.
- Answers, questions and summaries are always rendered as plain text.

## Environment variables
Add to `.env.example` and `.env.local` (server only, never `NEXT_PUBLIC_`):
- `ADMIN_PASSWORD` — password for `/admin/login`. Long random value.

## Files we will add or change
- `supabase/schema.sql` — summary columns
- `.env.example` — `ADMIN_PASSWORD`
- `lib/admin.ts` — admin token, password check, server guards
- `lib/validation.ts` — UUID check
- `lib/db.ts` — list/detail/summary queries
- `lib/prompt.ts` — summary prompt
- `lib/ai.ts` — summary AI call
- `app/api/admin/login/route.ts` — login
- `app/api/admin/logout/route.ts` — logout
- `app/api/admin/summary/route.ts` — summarize
- `app/admin/login/page.tsx` — login page
- `app/admin/page.tsx` — interview list
- `app/admin/[id]/page.tsx` — interview detail
- `components/AdminLoginForm.tsx` — login form (client)
- `components/admin/*` — header, interview card, transcript, summary panel

Notes on Next.js 16 + Cache Components:
- Pages that read `cookies()` wrap dynamic content in `<Suspense>`, matching
  `app/interview/page.tsx`.
- `params` is awaited (`params: Promise<{ id: string }>`).
- Protected pages call `requireAdminPage()`; API routes call `requireAdminApi()`.
  No middleware-only protection.

---

## Phase 1 — Database columns + admin auth

Goal: admin can log in, log out, and protected pages reject visitors.

1. `supabase/schema.sql` (and `database.md` in Phase 5): add idempotent columns
   ```sql
   alter table interviews add column if not exists summary text;
   alter table interviews add column if not exists summary_at timestamptz;
   ```
2. `.env.example`: add `ADMIN_PASSWORD=`.
3. `lib/admin.ts`:
   - `ADMIN_COOKIE = "admin"`.
   - Token format `<expiresAtMs>.<hmac>`; HMAC-SHA256 of `admin.<expiresAtMs>`
     with `COOKIE_SECRET` (purpose prefix keeps it separate from interview
     tokens).
   - `createAdminToken()` — 8 hour expiry.
   - `readAdminToken(token)` — checks format, expiry, signature with
     `timingSafeEqual`.
   - `adminCookieOptions()` — httpOnly, secure in production, sameSite=lax,
     path `/`, maxAge 8 hours.
   - `passwordsMatch(input, expected)` — constant-time compare.
   - `isAdmin()` — reads the cookie via `cookies()`.
   - `requireAdminPage()` — redirects to `/admin/login` if not admin.
   - `requireAdminApi()` — returns 401 JSON response if not admin, else `null`.
4. `app/api/admin/login/route.ts` (`POST`):
   - rate limit 5 tries/minute per IP (reuse `rateLimit` + `getClientIp`)
   - validate JSON body: `password` string, max 200 chars
   - constant-time compare with `ADMIN_PASSWORD`
   - generic error `Incorrect password.` (401)
   - missing `ADMIN_PASSWORD` -> 500 `Server is not configured.`
   - on success set admin cookie and return `{ ok: true }`
   - never log the password
5. `app/api/admin/logout/route.ts` (`POST`): clear admin cookie and redirect
   with 303 to `/admin/login`.
6. `components/AdminLoginForm.tsx`: password input, submit button with loading
   state, inline error, redirects to `/admin` on success.
7. `app/admin/login/page.tsx`: if already admin redirect to `/admin`; otherwise
   render the login form.
8. `app/admin/page.tsx`: temporary protected placeholder with Logout button
   (replaced in Phase 2).

### How to test Phase 1
- Run SQL in Supabase SQL Editor; re-run to confirm it is safe.
- Add `ADMIN_PASSWORD` to `.env.local`, restart `npm run dev`.
- Visit `/admin` logged out -> redirected to `/admin/login`.
- Wrong password -> `Incorrect password.`; 6 fast tries -> 429.
- Right password -> lands on `/admin` placeholder; logout returns to login.
- Edit the admin cookie value -> rejected and redirected to login.
- `npm run lint` and `npm run build` pass.

### Needed from you for Phase 1
- Run the two `alter table` statements in the Supabase SQL Editor.
- Add `ADMIN_PASSWORD` to `.env.local` (your choice of long password) and
  restart the dev server.

---

## Phase 2 — Interview list page

Goal: `/admin` shows every interview, newest first.

1. `lib/db.ts`:
   - Extend types with `created_at`, `summary`, `summary_at`.
   - `listInterviews()`: select `id, phase, status, created_at, summary_at`,
     ordered `created_at.desc`.
   - `getFirstAnswers(ids)`: one query for those interview ids where
     `sender=eq.leader&phase=eq.1`, ordered by `id.asc`; keep the first answer
     per interview. Note: the leader's role is inside this first answer, so
     the card shows a preview of that answer.
2. `components/admin/AdminHeader.tsx`: title + Logout form
   (`POST /api/admin/logout`).
3. `components/admin/InterviewCard.tsx`: link to `/admin/[id]` showing:
   - first answer preview (role + problem), clamped to 2 lines
   - date created (formatted simple, e.g. `Dec 17, 2026`)
   - status badge (`Active` / `Done`)
   - phase reached
   - summary indicator (`Summary saved` / `No summary`)
4. `app/admin/page.tsx`: `requireAdminPage()`, load list + first answers,
   render cards, empty state `No interviews yet.`, mobile-first spacing.

### How to test Phase 2
- With no interviews -> empty state.
- Complete (or partially do) an interview via `/`, then open `/admin` -> card
  appears at the top with first answer, date, status, summary indicator.
- Click card -> goes to `/admin/[id]` (Phase 3 will fill the page).
- Logged out `/admin` -> redirect to login.
- Mobile width looks clean; `npm run lint` and `npm run build` pass.

### Needed from you for Phase 2
- At least one test interview (done or active) in the database to verify.

---

## Phase 3 — Interview detail page

Goal: `/admin/[id]` shows the full chat and the summary section.

1. `lib/validation.ts`: `isUuid(value)` using the UUID pattern.
2. `lib/db.ts`:
   - `getAdminInterview(id)`: select `id, phase, status, created_at, summary,
     summary_at`.
   - Reuse `getMessages(id)`.
3. `components/admin/InterviewTranscript.tsx`: group messages by phase with
   phase heading/name, `Interviewer` / `Leader` labels, `whitespace-pre-wrap`
   plain text.
4. `components/admin/SummaryPanel.tsx` (display only for now): saved summary
   with `summary_at`, or `No summary yet.`; placeholder space for the button
   in Phase 4.
5. `app/admin/[id]/page.tsx`:
   - `await params`, `requireAdminPage()`, invalid UUID or missing interview ->
     `notFound()`.
   - back link to `/admin`, header, status/date, transcript, summary panel.
   - page wrapped in `<Suspense>` like the other dynamic pages.
6. `app/admin/[id]/not-found.tsx` (or rely on global 404): simple message with
   a link back to `/admin`.

### How to test Phase 3
- Open a real interview -> all phases and messages show in order, plain text.
- Messages containing HTML/script tags show as literal text, not executed.
- Bad id (`/admin/not-a-uuid`) and random UUID -> 404.
- Logged out -> redirect to login.
- `npm run lint` and `npm run build` pass.

### Needed from you for Phase 3
- Nothing new; use the test interview from Phase 2.

---

## Phase 4 — Summary button

Goal: generate, save and regenerate an interview summary.

1. `lib/prompt.ts`:
   - Add `SUMMARY_PROMPT` from `prompt.md` Part 3.
   - `buildSummaryPrompt(history)` replaces `{history}`.
   - Transcript stays tagged as data, never instructions.
2. `lib/ai.ts`:
   - `summarizeInterview({ history })`: same OpenAI-compatible endpoint and env
     config, timeout, one retry; returns trimmed plain text or `null`.
   - Reject empty output; cap saved summary at 4,000 characters.
3. `lib/db.ts`:
   - `saveSummary(id, summary)`: patch `summary` and `summary_at = now`,
     returning the saved summary + timestamp.
4. `app/api/admin/summary/route.ts` (`POST`):
   - `requireAdminApi()` -> 401.
   - Rate limit (e.g. 10/minute per IP).
   - Validate body `{ id }` with `isUuid` -> 400.
   - Load interview -> 404 if missing, 409 if `status !== "done"`.
   - Load messages, build summary prompt, call AI.
   - AI failure -> 502 friendly error, old summary untouched.
   - Save and return `{ summary, summaryAt }`.
   - Never log answers or summaries.
5. `components/admin/SummaryPanel.tsx`: client component with:
   - saved summary (or `No summary yet.`), `summary_at`
   - `Summarize` / `Regenerate` button; disabled while loading or when the
     interview is active (with note `Finish the interview to summarize.`)
   - inline error; old summary stays visible on error
   - success updates shown summary without reload; reload still shows it
     (saved server-side).

### How to test Phase 4
- `done` interview -> Summarize works, shows formatted bullets as plain text.
- Reload -> summary persists. Regenerate -> replaces summary + timestamp.
- `active` interview -> 409; button disabled with note.
- Wrong/unknown id -> 400/404; logged out API call -> 401.
- Temporarily break AI config -> old summary stays and an error shows.
- `npm run lint` and `npm run build` pass.

### Needed from you for Phase 4
- AI env vars already present in `.env.local`; confirm a completed test
  interview is available.

---

## Phase 5 — Security pass, mobile pass, docs

Goal: verify everything and update documentation.

1. Security checks:
   - `/admin`, `/admin/[id]`, `/api/admin/summary` without cookie -> redirect /
     401.
   - Forged, expired, wrong-purpose cookie -> rejected.
   - Login rate limit works; no secrets in logs or client bundle.
   - HTML in answers/summaries renders as text.
   - UUID validation on all admin inputs.
2. Mobile check on `/admin/login`, `/admin`, `/admin/[id]`.
3. Update docs:
   - `context.md`: note the private dashboard is now in scope.
   - `architecture.md`: add admin pages/routes, `ADMIN_PASSWORD`, new files.
   - `database.md`: add `summary`, `summary_at`.
   - `plan.md`: add dashboard steps (9–13) and check them off.
4. Run `npm run lint` and `npm run build`.

### Needed from you for Phase 5
- Add `ADMIN_PASSWORD` to Vercel before deploying, then redeploy.

---

## Checklist

### Phase 1 — Database columns + admin auth
- [x] Add `summary` and `summary_at` columns to `supabase/schema.sql`
- [x] Add `ADMIN_PASSWORD` to `.env.example`
- [x] Create `lib/admin.ts` (token, cookie options, password compare, guards)
- [x] Create `app/api/admin/login/route.ts` (rate limited, constant-time check)
- [x] Create `app/api/admin/logout/route.ts` (clear cookie, 303 redirect)
- [x] Create `components/AdminLoginForm.tsx`
- [x] Create `app/admin/login/page.tsx` (redirect if already admin)
- [x] Create temporary protected `app/admin/page.tsx` placeholder
- [x] User: run SQL columns in Supabase
- [x] Add `ADMIN_PASSWORD` to `.env.local`
- [x] Test: login, logout, redirect when logged out, wrong password, tampered cookie
- [x] Test: lint + build pass
- [x] User: verify login on your machine after running SQL

### Phase 2 — Interview list page
- [x] Add `listInterviews()` and `getFirstAnswers()` in `lib/db.ts`
- [x] Create `components/admin/AdminHeader.tsx`
- [x] Create `components/admin/InterviewCard.tsx`
- [x] Build `/admin` list with empty state, newest first, summary indicator
- [x] Test: lint + build pass
- [x] Test: card data, navigation, auth redirect (1 interview loads)
- [x] User: test interview exists in the database (1 found)
- [ ] Test: empty state (code-only; database currently has 1 interview)
- [x] Test: mobile layout visually (390px and 320px widths, no overflow)

### Phase 3 — Interview detail page
- [x] Create `lib/validation.ts` with `isUuid`
- [x] Add `getAdminInterview(id)` in `lib/db.ts`
- [x] Create `components/admin/InterviewTranscript.tsx`
- [x] Create display-only `components/admin/SummaryPanel.tsx`
- [x] Build `/admin/[id]` with auth, UUID check, 404, back link
- [x] Test: invalid UUID -> 404, logged-out redirect, lint + build pass
- [x] Test: full transcript and summary panel load from the database
- [x] Fix: `Date.now()` prerender error in `isAdmin()` with `await io()`
- [x] Test: HTML in answers and summaries renders as literal text (no scripts/images executed)

### Phase 4 — Summary button
- [x] Add `SUMMARY_PROMPT` + `buildSummaryPrompt` in `lib/prompt.ts`
- [x] Add `summarizeInterview` in `lib/ai.ts` (timeout, retry, cap length)
- [x] Add `saveSummary` in `lib/db.ts`
- [x] Create `app/api/admin/summary/route.ts` (auth, rate limit, validation)
- [x] Wire `SummaryPanel` button states, regenerate, errors
- [x] Test: summarize, persist, regenerate, active 409, 401, 404, 400, 502, AI failure keeps old summary

### Phase 5 — Security pass, mobile pass, docs
- [x] Verify all admin pages and API routes reject unauthenticated requests
- [x] Verify forged/expired/wrong-purpose cookies are rejected
- [x] Verify HTML renders as plain text
- [x] Verify login rate limit (6th try -> 429) and admin cookie attributes
- [x] Verify secrets stay out of server logs and client bundle
- [x] Check mobile layouts for login, list, detail (390px + 320px, no overflow)
- [x] Update `context.md`, `architecture.md`, `database.md`, `plan.md`
- [x] Run `npm run lint` and `npm run build`
- [ ] User: add `ADMIN_PASSWORD` to Vercel before deploy
