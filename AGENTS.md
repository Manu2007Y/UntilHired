# UntilHired: AGENTS.md

Rules for any AI agent working on this project.

## Read first
1. `docs/PRD.md`: what to build and how it behaves
2. `docs/DESIGN.md`: how it looks (with the images in `docs/reference/`)
3. `docs/ARCHITECTURE.md`: how it is built
4. `docs/TASKS.md`: the order of work

If two files disagree, `docs/PRD.md` wins. Tell the user about the conflict.

## How to work
- Do **one stage** of `docs/TASKS.md` at a time. Show a short plan first.
- After a stage, explain how to test it in simple English, then stop and wait for approval.
- The user is a student. Explain setup steps (Supabase, Vercel, GitHub) one by one.
- Tick a task only after it has been checked and works.
- Commit after each approved stage with a clear message.
- If something is unclear, ask. Do not guess.

## Stack (do not change without asking)
Next.js (App Router) with TypeScript, Tailwind CSS, shadcn/ui, Motion, Lucide, Supabase (PostgreSQL), Zod, Vercel.

## Always
- Design for a phone first (360 px wide), then larger screens.
- Support Telugu and English text correctly (UTF-8).
- Access the database from server code only.
- Check the admin role on the server for every admin action.
- Never send the correct answer or explanation to the browser before the user answers.
- Keep keys in environment variables. Never commit them.
- Ask for confirmation before any destructive action.
- Use Asia/Kolkata time for days and streaks.

## Never
- Do not add passwords, sign-up, email or Google login. Username-only login is intentional.
- Do not add timed tests, negative marking or a weekly leaderboard.
- Do not add features that are not in `docs/PRD.md`.
- Do not delete or reset real data while testing.
