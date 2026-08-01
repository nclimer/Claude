# Hive Log

A small app for beekeepers to track apiaries, hives, inspections, and tasks (mite treatments, feeding, etc.) instead of a paper notebook.

## Features

- **Apiaries** — the yards/locations where you keep hives
- **Hives** — per-hive queen info, source, and status (active/swarmed/dead/combined/sold)
- **Inspections** — log queen sightings, brood pattern, temperament, stores, varroa mite counts, treatments, and notes per visit
- **Tasks** — reminders per hive (treatment, feeding, inspection, equipment, other) with due dates
- **Dashboard** — overdue/due-today tasks and hives that haven't been inspected in 14+ days

## Stack

- [Next.js](https://nextjs.org) (App Router, Server Actions)
- [Supabase](https://supabase.com) (Postgres + Auth), with row-level security so each user only sees their own data
- Tailwind CSS

## Setup

1. Create a project at [supabase.com](https://supabase.com).
2. In the Supabase SQL editor, run [`lib/schema.sql`](./lib/schema.sql) to create the tables and RLS policies.
3. Copy `.env.example` to `.env.local` and fill in your project's URL and anon key (Project Settings → API):

   ```bash
   cp .env.example .env.local
   ```

4. Install dependencies and run the dev server:

   ```bash
   npm install
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000), sign up for an account, and start adding apiaries.

By default Supabase requires email confirmation for new sign-ups. You can disable that in Authentication → Providers → Email for local testing, or confirm via the email link.

## Deploying

Any Next.js host (e.g. [Vercel](https://vercel.com/new)) works — just set the same two environment variables from `.env.example` in your deployment's project settings.
