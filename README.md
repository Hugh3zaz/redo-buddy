# Redo Buddy

A study buddy that makes the same mistakes you did. You teach it the right answer, and you both learn.

Made for Cosmo Hacks 2026, Middle/High School division, by Hughez and Kelvin.

**Try it:** https://hugh3zaz.github.io/redo-buddy/ (works on a phone; add it to your Home Screen)

## Why
After a test, we look at a wrong answer, think "okay, I get it", and never try that question again. A mistake notebook only helps if you reopen it. Redo Buddy brings each mistake back on the right day, and makes you explain it instead of just reading the answer.

## How it works
1. **Save a mistake** in under a minute:
   - type in the question, your wrong answer, the right answer and how sure you were;
   - you can add a photo of your test paper too (you copy the question from it yourself; the app doesn't read photos);
   - not ready yet? "Try it with a sample" lets you teach Buddy straight away.
2. **Two days later Buddy needs help, in a chat.**
   - You solve the question first ("You go first. What do you get?").
   - Then Buddy shows your old wrong answer and you explain where it went wrong.
   - Short answers are checked automatically, in any order ("x = 4 or x = 3" counts for "x = 3 or x = 4", and "1" counts for "x = 1").
   - If your words are different from the right answer (say "Carbon dioxide" for "CO2"), Buddy shows both and asks "Same answer?", and you decide.
   - For longer ones you tick the key steps you really used, and the final answer still has to be right.
   - The app doesn't hint whether you were right until you've explained.
3. **Get it right:** Buddy celebrates, your old answer is crossed out in red and the right one written in green, and three stops show when it comes back (7 days, then 21). Three right in a row means Buddy knows it. Your explanation is kept and shown again later.
   **Get it wrong:** a calm "Not yet", the right answer, and it comes back tomorrow (the count starts again).
4. **Make your Buddy:**
   - a name;
   - a dog, penguin or red panda;
   - glasses, a cap and/or a tie;
   - one of 5 personalities (Warm, Calm, Dependable, Expressive, Sensitive), based on the Big Five.
   That gives 120 different Buddies. Buddy is drawn from real artwork and moves, and the cap, glasses and tie move with its head (it stays still if your phone is set to reduce motion).
5. **Demo mode** (More → Start demo) uses sample mistakes and a pretend date ("Skip 2 days"), so you can see the whole loop in 2 minutes without touching your real mistakes.

## Your data stays on your phone
- No account and no server. Mistakes are saved in your browser only.
- **Save a backup** in More now and then.
- On iPhone, add it to your Home Screen first, so Safari doesn't clear it.
- Photos are shrunk and kept on your phone, and never uploaded. You copy the question and answers from the photo yourself.

## How it's built
Plain HTML, CSS and JavaScript: no frameworks, no build step.

| File | What it does |
|---|---|
| `index.html` | the page |
| `style.css` | the look: exercise-book paper, chat bubbles, the win screen |
| `fonts/` | Patrick Hand, the handwriting font (SIL Open Font License) |
| `schedule.js` | when a mistake comes back (2 / 7 / 21 days) and how answers are compared |
| `buddy.js` | Buddy's look, personalities and lines |
| `buddy-player.js` | draws Buddy and what it wears on one canvas, frame by frame |
| `buddy-motion.js` | where the cap, glasses and tie sit on every frame (data only) |
| `art/` | the pictures: `still/` (one picture per face), `sheet/` (36 frames of movement per face), `wear/` (cap, glasses, tie) |
| `app.js` | the screens, saving, photos, demo mode, backup and the calendar reminder |

## Credits
- Photo reading (switched off in this version: `PHOTO_READING` in `app.js`): [Tesseract.js](https://github.com/naptha/tesseract.js) (Apache 2.0), loaded from jsDelivr only if the switch is turned on.
- Art (details in [art/CREDITS.md](art/CREDITS.md)):
  - the dog: drawn by Felicia;
  - the cap: drawn by Fillia; <!-- TO CHECK: Fillia's credit name -->
  - the glasses and tie: redrawn from Fillia's designs with Claude's help;
  - the red panda, the penguin, the extra faces and the movement: made with Claude's help, in the style of Felicia's dog.
- Handwriting font: [Patrick Hand](https://fonts.google.com/specimen/Patrick+Hand) by Patrick Wagesreiter (SIL Open Font License 1.1).
- Screen ideas: we looked at how popular apps (Duolingo, WhatsApp) show one clear next step, characters that react, and chat. Nothing was copied: no icons, colours or sounds from other apps.
- AI use: see [AI-NOTES.md](AI-NOTES.md).
