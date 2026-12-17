# Results page (private)

This adds a dashboard, which `context.md` first listed as out of scope.

## Pages
- `/admin/login` : email and password (Supabase Auth)
- `/admin` : one card per interview: role, first problem answer, date, status
- `/admin/[id]` : full chat, plus a "Summarize" button

## Summary button
1. `POST /api/admin/summary` with the interview id.
2. Server checks that you are the admin.
3. Server loads the messages and sends the summary prompt (prompt.md, Part 3).
4. Save the result and show it. "Regenerate" replaces it.

```sql
alter table interviews add column summary text;
alter table interviews add column summary_at timestamptz;
```

## Security
- Create one user (you) and turn off public sign-ups.
- Every admin page and API route checks on the **server** that the
  logged-in email equals `ADMIN_EMAIL`. Hiding a button is not security.
- The secret key stays on the server.
- Show answers and summaries as plain text, never as raw HTML.

## Build steps
1. Login and the server check
2. List page
3. Detail page
4. Summary button

## Prompt for your AI tool
```text
Read AGENTS.md and docs/. Build docs/dashboard.md one step at a time.
Do not write code yet. First show your plan for step 1, then wait.
```
