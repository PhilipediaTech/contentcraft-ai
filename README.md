# ContentCraft AI

Write blog posts, emails and social posts from a few notes, with an AI editor that asks before it changes a word.

**Live:** https://contentcraft-ai-two.vercel.app (press *Try the demo*, no account needed)

![The editor, showing a suggested change](public/preview-light.webp)

## What it does

- **Writes in front of you**: drafts stream in word by word
- **Suggests, never overwrites**: ask for shorter, clearer or anything else, see each word it would cut and add, then accept or not
- **Sounds like you**: describe your voice once and every request uses it
- **Checks as you type**: reading level, length, subject line, unfinished notes, words you avoid
- **Keeps history**: the last 20 versions of each draft, compared word by word
- **Reuses work**: one draft into another format, and a calendar for what goes out when
- Keeps a searchable library, grouped into projects
- Counts monthly credits by plan (no real payments)

## How it is built

| Part | Tools |
| --- | --- |
| App | Next.js (App Router, server components and server actions), React, Tailwind CSS |
| Database | MongoDB with Prisma |
| Writing | OpenAI (streaming), with built-in templates when no key is set |
| Tests | Vitest against a real in-memory MongoDB; Playwright and axe in a real browser |

```mermaid
sequenceDiagram
  participant B as Browser
  participant S as Next.js route
  participant D as MongoDB
  participant A as OpenAI
  B->>S: POST /api/draft
  S->>D: Take credits (one atomic step)
  S->>A: Ask, streaming
  loop each piece
    A-->>S: text
    S-->>B: {"text": "..."}
  end
  Note over S,A: If it fails, a template takes over
  S->>D: Save draft (or refund credits)
  S-->>B: {"id": "..."}
```

Some decisions worth knowing:

- **Credits can't be overspent.** They are taken in a single database step, and given back if writing fails.
- **Leaving early loses nothing.** If the tab closes, the server finishes and saves what was paid for.
- **The comparison is written from scratch** ([`src/lib/diff.js`](src/lib/diff.js)): longest common subsequence over words, tested by rebuilding both texts from the result.
- **Tests never call OpenAI.** [`scripts/fake-ai.mjs`](scripts/fake-ai.mjs) speaks the same streaming format, including failing half-way.
- **AI spending is capped** for the whole site each day, so a busy demo can't run up a bill.
- **Drafts say where they came from**: AI, a template or an example.
- **Sign-in keeps only a hash** of each session in the database, with an httpOnly cookie in the browser.
- **Each demo visitor gets their own account**, deleted after a day.

## Run it

```bash
npm install
npm run dev     # throwaway database and stand-in AI, no setup needed
npm test        # unit and API tests
npm run build && npm run e2e   # browser and accessibility tests (first time: npx playwright install chromium)
```

Open http://localhost:3000. To put it online, add the variables in [`.env.example`](.env.example).
