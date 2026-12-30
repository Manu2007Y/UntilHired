# UntilHired: TASKS

Do one stage at a time. Stop after each for testing and approval.

## Stage 1: Design with sample data
- [x] Create the Next.js project and GitHub repository
- [x] Theme, fonts, bottom bar
- [x] All user screens with sample Telugu and English questions
- **Check:** looks right on a 360 px phone in light and dark modes

## Stage 2: Database and login
- [ ] Set up Supabase tables
- [ ] Add the 13 categories with 12 months each
- [ ] Username login, logout, first admin
- **Check:** unknown name shows the error; capitals and spaces are ignored

## Stage 3: Admin panel
- [x] Manage users, categories, subcategories and questions
- [x] JSON upload with preview, duplicates, errors and language warning
- [x] Confirmations and backup download
- **Check:** a mixed-month file sorts correctly; a broken file is rejected; a new category has 12 months

## Stage 4: Practice
- [x] Answer flow, explanation, number grid, resume
- [x] Reset, progress, retry on failed save
- [x] Language switch, "0 questions · Coming soon"
- **Check:** answer is not visible to the browser before tapping; double tap counts once

## Stage 5: Streak, leaderboard and extras
- [x] Streak with India time
- [x] All-time leaderboard
- [x] Wrong Answers and Report question
- **Check:** 10 questions gives a streak day; reset and re-solve adds nothing to the leaderboard; edits and deletions behave as in PRD section 11

## Stage 6: Launch
- [x] Installable PWA
- [x] Deploy to Vercel and set environment variables
- [x] Test on friends' phones
- [x] Download the first backup
- **Check:** the full flow works on the live link
