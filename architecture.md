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

## API routes
- `POST /api/start` : checks the code, creates an interview, sets a signed httpOnly cookie
- `POST /api/answer` : saves the answer, asks the AI, saves and returns the next question

## Folders
```
app/          pages and API routes
components/   ChatMessage, AnswerBox, PhaseProgress
lib/          db.ts, ai.ts, phases.ts, prompt.ts, session.ts
```

## Flow rules
- The code controls phases, not the AI.
- Each phase starts with its fixed opening question.
- Move on when `phase_done` is true **or** after 3 follow-ups.
- If the AI fails or returns bad JSON, retry once, then ask
  "Can you give me an example?"

## Security
- The browser never talks to Supabase or the AI directly.
- The interview id comes from the signed cookie, never from the request body.
- Limit answer length (1,000 characters) and requests per minute.
- Rate-limit access code attempts.

## Environment variables
`AI_API_KEY`, `AI_MODEL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`,
`ACCESS_CODE`, `COOKIE_SECRET`
