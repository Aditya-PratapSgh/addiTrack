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
## New in this version
- **Practice tab (Learn → Practice):** your DSA pattern sheet (190 problems with LeetCode / GeeksforGeeks / video links) and a Full Stack sheet. "Today's problem" picks the next unsolved one for you.
- First-time setup wizard, Quick Add (＋ button or press `n`) with templates, global search (press `/`), Undo after complete/delete, Archive, reminder time + pause, text size, friendlier empty/error messages.

**IMPORTANT after updating the code:** open `supabase/ALL_IN_ONE.sql`, paste ALL of it in Supabase → SQL Editor → Run once more (safe to repeat). This adds the new tables and columns. The yellow "database setup" box inside the app tells you if anything is missing.
