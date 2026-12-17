# Architecture

Stack: Next.js (App Router), TypeScript, Tailwind, Supabase, Vercel, one AI API.

```
Browser -> Next.js server -> Supabase
                          -> AI API
```

## Pages
- `/` : what this is, consent notice, access code
- `/interview` : chat, with phase progress
- `/done` : thank you
- `/admin/login` : admin password login
- `/admin` : private interview list (admin only)
- `/admin/[id]` : private interview detail, chat and summary (admin only)

## API routes
- `POST /api/start` : checks the code, creates an interview, sets a signed httpOnly cookie
- `POST /api/answer` : saves the answer, asks the AI, saves and returns the next question
- `POST /api/admin/login` : checks `ADMIN_PASSWORD`, sets a signed httpOnly admin cookie
- `POST /api/admin/logout` : clears the admin cookie
- `POST /api/admin/summary` : checks admin, summarizes a finished interview, saves it

## Folders
```
app/               pages and API routes (includes app/admin and app/api/admin)
components/        ChatMessage, AnswerBox, PhaseProgress, admin/*
lib/               db.ts, ai.ts, phases.ts, prompt.ts, session.ts, ratelimit.ts,
                   admin.ts, validation.ts
```

## Flow rules
- The code controls phases, not the AI.
- Each phase starts with its fixed opening question.
- Move on when `phase_done` is true **or** after 3 follow-ups.
- If the AI fails or returns bad JSON, retry once, then ask
  "Can you give me an example?"
- Summaries are generated from the transcript with the Part 3 prompt and
  saved on the interview (`summary`, `summary_at`).

## Security
- The browser never talks to Supabase or the AI directly.
- The interview id comes from the signed cookie, never from the request body.
- Admin pages and `/api/admin/*` routes check the signed admin cookie on the
  server. The admin cookie is separate from the interview cookie.
- Admin login has a generic error, constant-time password check and rate limit.
- Limit answer length (1,000 characters), summary length (4,000 characters)
  and requests per minute. Admin summary route is rate-limited too.
- Answers, questions and summaries render as plain text, never raw HTML.
- Validate interview ids as UUIDs on the server.

## Environment variables
`AI_API_KEY`, `AI_MODEL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`,
`ACCESS_CODE`, `COOKIE_SECRET`, `ADMIN_PASSWORD`
