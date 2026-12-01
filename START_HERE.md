# addiTrack: VS Code me kaise chalaye

1. Is folder ko VS Code me kholo (File -> Open Folder).
2. Node.js (v20 ya naya) install hona chahiye: https://nodejs.org
3. Supabase me SQL Editor kholo, `supabase/ALL_IN_ONE.sql` ka poora code paste karke Run karo (sirf ek baar).
4. `src/lib/config.ts` kholo aur apna Supabase URL + anon public key paste karo
   (Supabase -> Project Settings -> API).
5. VS Code ka terminal kholo (Ctrl + `) aur likho:

       npm install
       npm run dev

6. Browser me http://localhost:5173 kholo.

Deploy ke liye README.md ka step 4 (Vercel) dekho.
