# UntilHired: DESIGN

## Feel
Premium, calm and professional. Clear text, generous spacing, subtle motion. Phone first.

## Reference images
- `reference/mobile-screens.png`: phone screens
- `reference/design-system.png`: colours, type, desktop and dark views

Follow their layout, spacing, colours and card style. They are pictures with **sample data and some text mistakes**. If an image disagrees with `PRD.md` or this file, the documents win:
- Questions, options and explanations show **one language only**, never Telugu with English below.
- No search button and no profile photos (use initials).
- Show the source line text, not a PDF line number.
- Wrong Answers and Profile are separate tabs.
- Admin Panel link is shown only to the admin.
- Use the full category names from `PRD.md`.

## Colours
| Use | Colour |
|---|---|
| Primary | #4F46E5 (hover #6366F1, dark #3730A3, soft #EEF2FF) |
| Streak | #F59E0B (dark #D97706, soft #FEF3C7) |
| Correct | #10B981 |
| Wrong | #EF4444 |
| Light mode | page #F8FAFC, text #0F172A |
| Dark mode | page #020617, card #0F172A, text #F8FAFC |

## Theme
- Light and dark modes, following the phone setting, with a manual switch.
- Primary colour: indigo. Accent for streaks: warm amber.
- Green and red are used only for correct and wrong. Always add a tick or cross icon too.
- Each category card has its own soft colour. In order 1 to 13: red, blue, green, purple, teal, orange, slate, sky, yellow, indigo, pink, orange, light slate.
- Category cards show both the Telugu and English names, as in the reference.
- Rounded corners (12 to 16 px), thin borders, soft shadows.

## Type
- English: Inter. Telugu: Noto Sans Telugu.
- Question text at least 17 px; line height about 1.6 for Telugu.
- Long names and options wrap. Never cut them off.
- Keep line breaks inside questions (statement and match-the-following types).

## Navigation
Bottom bar: **Home · Leaderboard · Wrong Answers · Profile**

On desktop, use a top bar instead, and Home also shows leaderboard, wrong answers and streak summaries.

## Screens
| Screen | Content |
|---|---|
| Login | App name "UntilHired", username field, Continue button, error message |
| Home | Language switch, streak flame, today's x/10, category cards with progress rings |
| Category | Month list with question count, progress, or "0 questions · Coming soon" |
| Practice | Progress bar, question, 4 large option buttons, explanation card, Previous and Next, number grid, Reset, Report |
| Leaderboard | Top 3 highlighted, your row always visible |
| Wrong Answers | Grouped by category, with retry |
| Profile | Username, solved, accuracy, streak, theme, Logout |
| Admin | Sections: Users, Categories, Questions, Upload, Reports, Backup |

## Behaviour
- Touch targets at least 44 px.
- Answer reveal under 250 ms. Respect "reduce motion".
- Loading skeletons, friendly empty states and clear error messages.
- Reset and delete always ask for confirmation.
- Admin tables become cards on phones.
- Installable to the home screen (PWA) as "UntilHired"; use this name in the header and browser tab.
