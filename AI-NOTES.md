# How we used AI

Cosmo Hacks allows AI if we say how we used it and can explain our project. This table is honest about who did what.

| Date | Tool | What we asked | What was ours | Can we explain it? |
|---|---|---|---|---|
| 20 Dec 2026 | Claude (Claude Code) | Help planning the project, the README and the Devpost text | The idea that Buddy fails and learns with you (Hughez) | Yes |
| 20 Dec 2026 | Claude | Write the first Python version (`app.py`: add, show, save) | Testing it | Yes |
| 20 Dec 2026 | Claude Duet | Critique the plan | Which changes to keep | Yes |
| 20–21 Dec 2026 | Claude | Write the website version (`index.html`, `app.js`, `buddy.js`, `schedule.js`) in small pieces, plus checks | The loop (solve first, then Buddy's old answer, then why), the 2/7/21 days, Make your Buddy (name, animal, accessories, personality) | **To do by 9 Jan:** each of us explains one part in our own words |
| 21 Dec 2026 | Claude Duet | A clickable design skeleton (6 screens) | The screen choices and the photo idea | Yes |
| 21 Dec 2026 | Claude | Add free photo reading (Tesseract.js) | The decision to keep it free and on the phone | To do |
| 21 Dec 2026 | Claude | Placeholder Buddy lines | Kelvin writes the real lines | — |
| 24 Dec 2026 | Claude | A bug review and fixes (test version 5.2) | Which fixes to keep, after testing on our phones | To do |
| 24 Dec 2026 | Claude | Switch photo reading off (one setting) and re-run the checks | The decision to switch it off (Hughez) | Yes |
| 24 Dec 2026 | Claude | More fixes (test version 5.2.2: menu bug, backup reminder) | Which fixes to keep | To do |
| 24–25 Dec 2026 | Claude | Art (removed on 2 Jan 2027): the red panda, the penguin, the extra faces and the movement; the glasses and tie redrawn from Fillia's designs; `buddy-player.js` and `buddy-motion.js` (draw the accessories on every frame) | The cap (Fillia), choosing and approving the art (Hughez) | Removed |
| 25 Dec 2026 | Claude (Claude Code) | Put the new art into the app (test version 5.3): Buddy on one canvas, the hat and bow tie shown as a cap and a tie, checks (113) | Testing on our phones | To do |
| 27 Dec 2026 | Claude | Study the screens of popular apps (Duolingo, WhatsApp and others) and design Redo Buddy 6: teaching as a chat, a real win screen, saving the student's explanation, a simpler Home | Asking for it, and choosing to build it and put it online (Hughez) | To do |
| 27 Dec 2026 | Claude (Claude Code) | Write the version 6 code and its checks (132, with Reduce Motion on and off) | Nothing yet: not tested on our phones yet | To do |
| 28 Dec 2026 | Claude | Test the live version 6 and list what to fix | Asking for it (Hughez) | To do |
| 28 Dec 2026 | Claude (Claude Code) | Write version 6.1: fairer marking (any order, a "Same answer?" check, a wrong final answer can't win), "Type it in" first, a sample to try, the backup box after 5 mistakes, and checks (154, with Reduce Motion on and off) | The Warm and Calm right/wrong lines (Kelvin); choosing to put it online (Hughez). Not tested on our phones yet | To do |
| 2 Jan 2027 | Claude | Test the live version 6.1 and fix a marking bug in `schedule.js`: for answers with two letters, like "x = 3, y = 2", the swapped wrong answer "x = 2, y = 3" was marked right. Claude found the bug, wrote the fix and ran 16 marking checks | Choosing to put the fix online (Hughez) | To do |
| 2 Jan 2027 | Claude (Claude Code) | Remove the animal pictures and their credit, and switch every Buddy to the drawing made in code | Asking for it (Hughez) | Yes |

**Inside the app:** no AI runs in the app. The code still has a photo-reading feature that would use Tesseract.js (itself a small AI model, a neural network that recognises printed text), but it is switched off (`PHOTO_READING = false` in `app.js`): there is no "Read my paper" button and the reading program is never downloaded. Everything that runs is ordinary code.

## What AI did NOT do
- Pick the idea or the features.
- Test it on our phones or run the classmate trial.
- Write Kelvin's Warm and Calm lines (the other lines are still Claude's placeholders), draw the cap (Fillia), or record the video.
