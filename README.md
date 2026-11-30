# addiTrack

A simple daily task tracker. React + Vite + TypeScript + Tailwind CSS, with Supabase (Auth + PostgreSQL + Row Level Security).

## 1. Create the Supabase project
1. Go to https://supabase.com, sign in, click **New project**, pick a name, a database password and a region.
2. Open **SQL Editor -> New query**, paste everything from `supabase/schema.sql`, click **Run**. This creates the `tasks` table and the RLS policies.
3. Run `supabase/schema_v2.sql` the same way (adds profile + roadmap tables).
4. Open **Project Settings -> API** and copy the **Project URL** and the **anon public** key. (Never use the `service_role` key.)
5. Optional: **Authentication -> Providers -> Email** lets you turn "Confirm email" off if you don't want to click a confirmation link on signup.

## 2. Add your Supabase details (no .env needed)
Open `src/lib/config.ts` and replace the two `PASTE_...` values with your Project URL and anon public key.
(Advanced: you can use a `.env` file or Vercel environment variables instead, see `.env.example`. They override config.ts.)

## 3. Run locally
```
npm install
npm run dev
```
Open http://localhost:5173, sign up, and add tasks.

## 4. Deploy to Vercel
1. Push this folder to a GitHub repository (make sure `config.ts` already has your URL and anon key).
2. On https://vercel.com click **Add New -> Project**, import the repo. Framework preset: **Vite** (auto-detected).
3. Click **Deploy** (no environment variables needed if you filled `src/lib/config.ts`).
4. In Supabase go to **Authentication -> URL Configuration** and set **Site URL** to your Vercel URL (needed for the email confirmation link).

## Notes
- Tasks are only deleted when you press Delete. Nothing runs on a new day.
- The anon key is safe in the frontend because Row Level Security restricts every query to the logged-in user's own rows.
