# Revenue OS Incentive Engine (Next.js + Supabase)

This repository is a deployable Next.js app with the original Revenue OS UI and calculation logic unchanged.

## Tech stack

- Next.js (App Router)
- React
- Tailwind CSS
- Supabase (`app_state` table for persisted app data)

## 1) Supabase setup

1. Create a Supabase project.
2. In Supabase SQL Editor, run [`supabase/schema.sql`](./supabase/schema.sql).
3. Copy `.env.example` to `.env.local` and add your values:

```bash
cp .env.example .env.local
```

Required env vars:

- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

Optional flag:

- `NEXT_PUBLIC_ENABLE_FALLBACK_DATA=false` (default)
  - set to `true` only when you explicitly want demo fallback data

How it works:

- The browser never talks to Supabase directly.
- The app calls Next.js API routes (`/api/state`, `/api/state/bootstrap`).
- Those routes use the service role key on the server only.
- On first load, defaults are auto-seeded into `public.app_state` if missing.

## 2) Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## 3) Deploy

Deploy to Vercel (or any Next.js host) and add the required env vars in the deployment settings.

## Notes

- UI and incentive logic are preserved from the original JSX file.
- Static in-file data is now persisted in Supabase.
- If Supabase is unavailable and fallback is disabled, the app shows a blocking data-source error screen.
- Demo fallback data is only shown when `NEXT_PUBLIC_ENABLE_FALLBACK_DATA=true`.
