# UntilHired: PRD

## 1. Goal
**UntilHired** is a private, phone-first website where a small group of friends practise current affairs multiple-choice questions in Telugu or English.

## 2. Users
| Role | Can do |
|---|---|
| User | Practise, reset, view leaderboard and wrong answers, report a question |
| Admin | Everything a user can do, plus full control of all data |

## 3. Login
- One page, one field: **username**. No password, no sign-up, no separate admin login.
- Unknown name: show "Username does not exist".
- The admin's username opens the admin panel.
- Only the admin creates users.
- Ignore capital letters and extra spaces. Duplicate usernames are rejected.
- Users stay logged in until they tap Logout.
- Accepted risk: anyone who knows a username can log in. Use a hard-to-guess admin username.

## 4. Categories and subcategories
Starting categories:

| No. | Telugu | English |
|---|---|---|
| 1 | తెలంగాణ ప్రత్యేకం | Telangana Special |
| 2 | సదస్సులు, సమావేశాలు, వేదికలు | Summits, Meetings and Forums |
| 3 | పథకాలు, విధానాలు, చట్టాలు, పోర్టళ్లు | Schemes, Policies, Laws and Portals |
| 4 | జాతీయ అంశాలు, రాష్ట్రాలు | National Affairs and States |
| 5 | అంతర్జాతీయ సంబంధాలు, ఒప్పందాలు | International Relations and Agreements |
| 6 | ఆర్థిక వ్యవస్థ, బ్యాంకింగ్ | Economy and Banking |
| 7 | సూచీలు, ర్యాంకులు, నివేదికలు | Indices, Rankings and Reports |
| 8 | సైన్స్, అంతరిక్షం, పర్యావరణం | Science, Space and Environment |
| 9 | రక్షణ – విన్యాసాలు, ఆయుధాలు | Defence: Exercises and Weapons |
| 10 | నియామకాలు, రాజీనామాలు | Appointments and Resignations |
| 11 | అవార్డులు, గౌరవాలు | Awards and Honours |
| 12 | క్రీడలు | Sports |
| 13 | దినోత్సవాలు, థీమ్‌లు, మరణాలు, పుస్తకాలు | Days, Themes, Obituaries and Books |

- Every new category automatically gets **January to December** (default year 2026; admin can choose another).
- Admin can add, rename, reorder or remove any category or subcategory, including subcategories that are not months.
- An empty subcategory shows **"0 questions · Coming soon"** (for the selected language).
- Renaming keeps questions and progress. Removing something that has questions needs confirmation.

## 5. Language
- Each username has a default language (**Telugu** by default; admin can choose Telugu or English when creating the user, and cannot change it later).
- The user can switch between Telugu and English anytime in their **Profile** settings (saved to their account). No language toggle is shown in the top bar.
- Telugu and English questions are uploaded separately. **No translation on the site.**
- Only questions of the selected language are shown. Progress is kept per language.
- Category cards show both Telugu and English names. Buttons and menus stay in English.

## 6. Practice
- One question at a time with 4 options, shown in the uploaded order.
- On tap: mark the correct option green (and a wrong choice red), then show the explanation and, if present, "From the PDF: …".
- Only the first tap counts.
- A number grid shows done and pending questions and lets the user jump.
- Reopening a set starts at the first unanswered question.
- Show progress on each subcategory, for example 12/25.
- New questions added later appear as unattempted.
- **Reset** clears the answers shown for that user, subcategory and language. History, leaderboard and streak are not changed.
- If saving fails: "Not saved, tap to retry". It counts only after it is saved.

## 7. Wrong answers and reports
- "Wrong Answers" lists questions whose latest answer was wrong. A correct answer removes it.
- "Report question" sends the question to an admin list with an optional note.

## 8. Streak
- A day counts after **10 different questions** are answered that day (India time).
- Re-solving after reset counts for the streak. The same question counts once per day.
- If fewer than 10 new questions are left, the user can reset and re-solve.
- The current streak stays visible during today if yesterday was completed.
- Earned streak days are never removed, even if questions are deleted.

## 9. Leaderboard
- **All-time only**, one board for both languages.
- Rank by **unique questions solved**, right or wrong. Each question counts once, ever.
- Ties: higher accuracy ranks first.
- Show rank, username, questions solved, accuracy and current streak. Streak does not affect rank.
- Accuracy = correct first answers ÷ unique questions solved.

## 10. Admin panel
- Users: add (choosing default language: Telugu or English), rename, delete, reset progress. Admin cannot delete their own account or change a user's language later.
- A deleted user leaves the leaderboard and is sent to the login page.
- Categories and subcategories: full control.
- Questions: search, add, edit, delete, move.
- Upload: choose category and language, select one or more JSON files.
  - Sorted into months using `month` and `year` in each question. For a non-month subcategory, the admin picks it as the target.
  - Preview table per month: new, duplicates, errors. Publish the valid ones; list the errors.
  - A month that was removed is reported as an error, not recreated silently.
  - Warn if the chosen language does not match the script of the text.
  - A whole upload can be moved or deleted later.
- Reports: view, edit the question, mark as resolved.
- Backup: download all data.

## 11. Effects of admin changes
- Changed answer: accuracy is recalculated; solved count and streak stay.
- Deleted question: removed from leaderboard count and accuracy; streak days stay.

## 12. Out of scope
Passwords, sign-up, timed tests, negative marking, weekly leaderboard, translation, question generation inside the site.
