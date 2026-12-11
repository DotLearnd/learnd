# LearnD

Free interview prep, built for people preparing on their own. A dark terminal look in black and gold, no ads, no paywall.

![Dashboard](docs/dashboard.png)

**Stage 1 (this version): the foundation and DSA.**

- A 19-step DSA path with 400+ items (391 problems with LeetCode links, plus concept checks), tagged Amazon, Blind 75 and Top 180.
- 25 original articles, every code example in Python, C++, Java and JavaScript (tabs; your choice sticks).
- 23 step-by-step visualizers: binary search, two pointers, sliding window, Kadane, prefix sums, sorting, hashing, recursion stack, monotonic stack, linked list reversal, tree traversals, BST search, heap, trie, union-find, BFS on a grid, topological sort, backtracking, DP tables, interval scheduling.
- A 5-question quiz after every article (125 questions) and a 12-question placement quiz that sets your starting level.
- A planner built from your interview date and daily hours. It re-plans from what is left every day, and keeps only must-do problems when time is short.
- Streaks, points, 15 badges, an activity heatmap, one global leaderboard and a public profile page.
- 14 roles built from shared subjects. DSA is live; the other subjects arrive in later stages.
- Installable on phones and laptops, with offline reading.

It works with no account at all (progress is kept in the browser). Add Supabase to get Google, GitHub and email sign-in, sync across devices, the leaderboard and public profiles.

## Run it on your computer

You need Node.js 20 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

Other commands:

```bash
npm test           # unit tests: progress, planner, content, visualizers
npm run lint       # type check
npm run build      # static site in out/
npm start          # serve out/ to try the installable app and offline mode
```

## Turn on accounts (Supabase, free)

1. Create a free account at supabase.com and a new project. Pick the region closest to your users (Mumbai for India).
2. Open **SQL Editor → New query**, paste all of [`supabase/schema.sql`](supabase/schema.sql) and press **Run**. It is safe to run again later.
3. Open **Project Settings → API** and copy the **Project URL** and the **anon public** key.
4. Create `.env.local` in this folder (it is ignored by git):

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

5. **Authentication → URL Configuration**: set **Site URL** to your live address (for example `https://learnd.vercel.app`) and add these **Redirect URLs**: `http://localhost:3000/**` and `https://learnd.vercel.app/**`.
6. **Email** sign-in works out of the box. Supabase's built-in mail sender is rate limited and meant for testing, so before a public launch add your own SMTP in the Authentication email settings (Brevo and Resend both have free tiers).
7. **Google**: in Google Cloud Console create an OAuth client (type *Web application*) and add `https://YOUR-PROJECT.supabase.co/auth/v1/callback` as an authorised redirect URI. Paste the client ID and secret into the Google provider under **Authentication → Providers**.
8. **GitHub**: in GitHub **Settings → Developer settings → OAuth Apps → New OAuth App**, set the callback URL to the same Supabase callback address. Paste the client ID and secret into the GitHub provider under **Authentication → Providers**.

The anon key is meant to be public. Every table has row-level security: people can only write their own rows, private profiles stay hidden, and nobody can make themselves an admin.

## Put it online (Vercel, free)

1. Sign in to vercel.com with GitHub and choose **Add New → Project → Import** this repository (it can stay private).
2. Framework: Next.js (detected). Leave the build settings as they are.
3. Under **Environment Variables** add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Press **Deploy**. Every push to `main` deploys again.

**GitHub Pages instead (after launch).** GitHub Pages needs a public repository on a free plan. When the repo goes public, open **Settings → Pages**, choose **GitHub Actions** as the source, add the two Supabase values as repository **variables**, then run the **Deploy to GitHub Pages** workflow from the Actions tab. The site will be at `https://USERNAME.github.io/learnd/`; add that address to Supabase's redirect URLs.

## Free-tier notes (checked December 2026)

- Supabase free: 50,000 monthly active users, 500 MB database, 5 GB egress, 2 active projects. A free project pauses after a week with no activity; opening the dashboard wakes it.
- Vercel Hobby: free with 100 GB of transfer a month. Hobby is meant for personal, non-commercial projects, which fits a free site with no ads.
- LearnD is a static site, so hosting costs nothing per visitor; only sign-in and sync touch Supabase.

## How it fits together

```
app/                 pages (Next.js app router, exported as a static site)
components/          UI: shell, store, visualizer, code tabs, quiz, planner …
content/dsa/         articles (Markdown), quizzes (JSON) and the path (path.json)
lib/                 pure logic: catalogue, DSA path, progress, planner, placement
lib/viz/             the step-by-step visualizers
supabase/schema.sql  database tables and security rules
public/sw.js         offline support
```

- Articles are Markdown with frontmatter. Four fenced code blocks in a row (python, cpp, java, javascript) become one tabbed block. A line `:::viz two-pointers` places a visualizer.
- `npm run build` checks every quiz and article before building.

## Known limits

- Points are counted in the browser and saved with the learner's own account, so a determined person could inflate their score. Fine for a friendly leaderboard; checks on the server can come later.
- There is no code runner on purpose: solve on LeetCode, tick it here.

## Roadmap

Stage 2: databases, OS, networks, OOP. Stage 3: low-level and system design. Then backend, frontend, data, ML, DevOps and the other role subjects, comments and interview experiences, reminders, an admin panel, company guides, behavioural prep, resume help and an AI mock interview with your own key.
