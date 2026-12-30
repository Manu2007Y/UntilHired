# UntilHired: ARCHITECTURE

## Stack
| Part | Tool |
|---|---|
| Frontend and backend | Next.js (App Router), TypeScript |
| UI | Tailwind CSS, shadcn/ui, Motion, Lucide |
| Database | Supabase (PostgreSQL) |
| Validation | Zod |
| Hosting | Vercel |

One project. Server Actions and route handlers are the backend.

## Login and access
- Server looks up the trimmed, lower-cased username and sets a signed, HTTP-only, long-lived cookie.
- Every request rechecks that the user still exists; role is read from the database.
- The first admin is created during setup from an `ADMIN_USERNAME` environment variable.
- Only the server talks to Supabase. Turn on row level security with no public access.

## Data model
| Table | Main fields |
|---|---|
| users | id, username (unique, case-insensitive), display name, role, created |
| categories | id, Telugu name, English name, order |
| subcategories | id, category, name, month (optional), year (optional), order |
| questions | id, subcategory, language, text, 4 options, answer, explanation, source_line, source_page, note, upload batch, deleted flag |
| upload_batches | id, category, language, file names, created |
| attempts | id, user, question, chosen option, time |
| resets | user, subcategory, language, time |
| streak_days | user, date (India time), completed |
| reports | id, user, question, note, status |

## Calculations
- **Shown as answered:** an attempt newer than the latest reset.
- **Solved:** count of distinct non-deleted questions attempted.
- **Accuracy:** from the first attempt per question, compared with the current correct answer.
- **Wrong answers:** latest attempt is wrong.
- **Streak day:** saved once, when 10 distinct questions are attempted on that date.
- **Streak:** consecutive saved days ending today or yesterday.

Saving an attempt must be safe to retry: a repeated request never creates a second attempt.

## Upload file format
A JSON object with a `questions` list. Category and language are chosen in the admin panel.

| Field | Required | Meaning |
|---|---|---|
| month | yes, for month subcategories | 1 to 12 |
| year | yes, for month subcategories | for example 2026 |
| question | yes | may contain line breaks |
| options | yes | exactly A, B, C, D, all non-empty |
| answer | yes | A, B, C or D |
| explanation | yes | text |
| source_line | no | exact line from the PDF |
| source_page | no | number |
| note | no | admin only |
| fact_numbers | no | ignored by the site |

**Duplicate:** same subcategory, language, question text and options, after trimming spaces.

## Failure cases
- Database paused or unreachable (Supabase free plan can pause when idle): show a clear message with retry.
- Invalid file: reject that file with a readable reason; other files continue.
- Large uploads: process in batches to stay within Vercel limits.

## Backup
Admin downloads all tables as one JSON file. Restoring is manual.
