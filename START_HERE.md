# addiTrack: run it in VS Code

1. Open this folder in VS Code (File -> Open Folder). Node.js v20+ must be installed.
2. Open `src/lib/config.ts` and paste your Supabase Project URL and anon public key (Supabase -> Project Settings -> API).
3. In the VS Code terminal run:

       npm install
       npm run dev

4. Open http://localhost:5173 and log in. If a yellow "database setup" box appears, click
   "Copy setup SQL", open the Supabase SQL Editor, paste, and press Run (one time only).
   You can also run `supabase/ALL_IN_ONE.sql` manually.
