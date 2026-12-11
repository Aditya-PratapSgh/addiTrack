# addiTrack: run it in VS Code

1. Open this folder in VS Code (File -> Open Folder). Node.js v20+ must be installed.
2. Open `src/lib/config.ts` and paste your Supabase Project URL and anon public key (Supabase -> Project Settings -> API).
3. In the VS Code terminal run:

       npm install
       npm run dev

4. Open http://localhost:5173 and log in. If a yellow "database setup" box appears, click
   "Copy setup SQL", open the Supabase SQL Editor, paste, and press Run (one time only).
   You can also run `supabase/ALL_IN_ONE.sql` manually.

---
## New: Monthly Timetable (Today -> Timetable)
**One-time database step:** Supabase -> SQL Editor -> paste `supabase/schema_v10.sql` (or all of `ALL_IN_ONE.sql`) -> Run.
It only ADDS columns (category, start_date, end_date on schedule_items; status on schedule_log). No data is changed, no new tables, RLS unchanged. Safe to run again.

Quick test: open Today -> Timetable, press ＋ Add, add an activity, refresh the page (it stays). Try "Multiple dates", "Selected days" with an end date, Copy (day/week), and Edit/Skip/Delete on a repeating activity ("Only this date" leaves the rest of the series alone).

---
## New in this version
- **Practice tab (Learn → Practice):** your DSA pattern sheet (190 problems with LeetCode / GeeksforGeeks / video links) and a Full Stack sheet. "Today's problem" picks the next unsolved one for you.
- First-time setup wizard, Quick Add (＋ button or press `n`) with templates, global search (press `/`), Undo after complete/delete, Archive, reminder time + pause, text size, friendlier empty/error messages.

**IMPORTANT after updating the code:** open `supabase/ALL_IN_ONE.sql`, paste ALL of it in Supabase → SQL Editor → Run once more (safe to repeat). This adds the new tables and columns. The yellow "database setup" box inside the app tells you if anything is missing.

---
## Phase 1: Advanced DSA Pattern Mastery (Learn → Patterns)

**1. Update the database (once).** Supabase → SQL Editor → paste ALL of `supabase/ALL_IN_ONE.sql` → Run.
(If you only want the new part, run `supabase/schema_v8.sql`. Both are safe to run again.)
It adds `dsa_problems` and `revision_log`, and four columns on `sheet_progress`, all with Row Level Security.

**2. Run it locally**
```
npm install
npm run dev
```
Open the link it prints, log in, then go to **Learn → Patterns**.

**3. Quick test checklist**
- 16 pattern cards show; a new account shows 0 solved everywhere (nothing is pre-filled).
- Open a pattern, tick a problem: the counts, ring and "Solved per week" bars update. Tap Undo.
- ＋ Add problem: title, link (LeetCode/GFG/Codeforces), pattern, difficulty, notes, solved date.
- Tap ☆ on a problem, then open **Learn → Revision**: it appears under "DSA problems". Press "Revised ✓" and check "Revision history".
- Press `/` and search one of your own problems.
- Log in with a second account: it must NOT see your problems (RLS).

**4. Put it live:** copy the project files into your project folder (keep your own `src/lib/config.ts` with your Supabase URL and anon key), then
```
git add .
git commit -m "DSA Pattern Mastery"
git push
```
Vercel redeploys automatically.

---
## Dashboard upgrade (Today → Dashboard)

**1. Update the database (once).** Supabase → SQL Editor → paste ALL of `supabase/ALL_IN_ONE.sql` → Run.
(Only want the new part? Run `supabase/schema_v9.sql`. Safe to run again.)
It adds: `priority` and `due_time` on tasks, and the tables `schedule_items` (timetable activities and habits) and `schedule_log` (what you completed each day), all with Row Level Security.

**2. Run it locally:** `npm install` then `npm run dev`.

**3. Test checklist**
- Greeting changes with the time of day, shows your name (Settings → Profile), today's date, and ↻ shows another quote.
- Quick actions: Add New Task (title, date, priority, due time), Create Timetable (pick a day, add activities), Add New Habit, Open Weekly Planner.
- Add an activity for today that covers the current time: it is highlighted "Now". Tick it: it turns "Done" and the overview shows 1/N. Undo works.
- Add tasks with priority and due time: they appear under Upcoming tasks, sorted by date then time. Tick one: it completes, Undo brings it back.
- Switch theme in Settings → Appearance: the whole dashboard follows it.
- Resize the window: 1 column on phones, 2 columns on large screens.
- Log in with a second account: it must not see your tasks, timetable or habits.

**4. Deploy:** copy the files into your project (keep your own `src/lib/config.ts`), then `git add .`, `git commit -m "Premium dashboard"`, `git push`.
