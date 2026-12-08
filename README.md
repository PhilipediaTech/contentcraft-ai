# ContentCraft AI

Write first drafts of blog posts, emails and social posts from a few notes, then edit and organise them.

**Live:** https://contentcraft-ai-two.vercel.app (press *Try the demo*, no account needed)

## What it does

- Writes a draft from a topic, audience, tone and list of points
- Edits, copies and downloads drafts
- Keeps a searchable library, grouped into projects
- Counts monthly credits by plan (no real payments)

## How it is built

| Part | Tools |
| --- | --- |
| App | Next.js (App Router, server components and server actions), React, Tailwind CSS |
| Database | MongoDB with Prisma |
| Writing | OpenAI, with built-in templates when no key is set |
| Tests | Vitest against a real in-memory MongoDB |

Some decisions worth knowing:

- **Credits can't be overspent.** They are taken in a single database step, and given back if writing fails.
- **AI spending is capped** for the whole site each day, so a busy demo can't run up a bill.
- **Drafts say where they came from**: AI, a template or an example.
- **Sign-in keeps only a hash** of each session in the database, with an httpOnly cookie in the browser.
- **Each demo visitor gets their own account**, deleted after a day.

## Run it

```bash
npm install
npm run dev     # throwaway database in memory, AI off, no setup needed
npm test
```

Open http://localhost:3000. To put it online, add the variables in [`.env.example`](.env.example).
