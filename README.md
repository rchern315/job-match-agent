# Job Match Agent

An AI job-search agent for job seekers. Tell it what you want in plain words, and it:

1. Finds listings (LinkedIn, Indeed and more through Google for Jobs, plus company job boards you watch)
2. Scores each one against your resume, with the reasons: what you meet and what's missing
3. Shows only the jobs at or above your cutoff (70% by default)
4. Tailors your resume and writes a cover letter for a job, without inventing anything. Every change is traced to a line of your real resume
5. Waits for you to edit and approve, then hands you the documents and the application link

Nothing is ever submitted automatically. This is the job-seeker side of the marketplace plan. The recruiter side comes later and will use the `discoverable` opt-in already in the database.

## Stack

- **Next.js 16** (App Router, TypeScript), deployed on **Vercel**
- **Supabase**: Postgres, email sign-in, row-level security
- **Claude API**: Haiku 5.5 reads searches and scores jobs; Sonnet 5.5 reads resumes and writes the tailored documents
- **JSearch on RapidAPI** (optional) for Google for Jobs results, plus the free **Greenhouse** and **Lever** public job board APIs

## Set up (about 20 minutes)

### 1. Supabase
1. Create a free project at [supabase.com](https://supabase.com) under your personal account.
2. In **SQL Editor**, paste and run each file in `supabase/migrations/`, in order.
3. In **Authentication > URL Configuration**, set **Site URL** to `http://localhost:3000` for now, and add `http://localhost:3000/auth/callback` to **Redirect URLs**. Add your Vercel URL to both later.
4. From **Project Settings > API Keys**, copy the project URL, the publishable key and the secret key.

### 2. API keys
- **Anthropic:** create a key at [console.anthropic.com](https://console.anthropic.com).
- **RapidAPI (optional):** subscribe to the JSearch API (it has a free tier) and copy your key. Without it, searches only cover the companies you watch.

### 3. Run it locally
```bash
cp .env.example .env.local   # then fill in your own values
npm install
npm run dev
```
If Windows blocks Next.js's native compiler ("An Application Control policy has blocked this file"), run `npm run dev:webpack` instead. It uses the WebAssembly compiler, which is slower but isn't blocked.

Open http://localhost:3000, sign in with your email, upload your resume on **Profile**, then search from **Matches**.

### 4. Deploy
1. Import this repo into a **personal** Vercel account (keep it separate from any work team).
2. Add the same environment variables from `.env.local` in **Settings > Environment Variables**.
3. Add your Vercel URL to Supabase's Site URL and Redirect URLs (`https://<your-app>.vercel.app/auth/callback`).
4. The daily scan runs from `vercel.json` once a day, for users who set a daily search on their Profile.

## How it's organized

| Path | What it does |
|---|---|
| `lib/agent/intent.ts` | Turns a plain-English request into search parameters |
| `lib/agent/score.ts` | Scores one job against the resume (the matching rubric lives here) |
| `lib/agent/tailor.ts` | Writes the tailored resume and cover letter, with the no-invention rules |
| `lib/agent/resume.ts` | Reads a PDF, .docx or pasted resume into a structured profile |
| `lib/jobs/` | Job sources: JSearch, Greenhouse, Lever |
| `lib/pipeline.ts` | The agent loop: understand → find → save → score |
| `app/api/` | Routes for search, resume upload, preferences, tailoring, status, daily cron |
| `supabase/migrations/` | Database tables and row-level security |

## Cost guards
- Each search scores at most 15 new jobs, and jobs already scored for you are skipped.
- `DAILY_SEARCH_LIMIT` caps searches per user per day (default 10).
- Job descriptions are trimmed before they're sent to Claude.

## Next up
- Download the tailored resume as .docx and PDF
- Browser extension: score a LinkedIn job you're looking at, and fill in applications
- Recruiter side: post a role, get pinged about opted-in candidates at 80%+
- Stripe billing
