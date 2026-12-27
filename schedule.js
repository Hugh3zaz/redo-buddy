// Decides when a mistake comes back. Dates are text like "2026-12-22".
const GAPS = [2, 7, 21];   // days to wait after 0, 1 and 2 right answers in a row
const NEEDED = 3;          // right answers in a row before "Buddy knows it"

// Add days to a date. Noon avoids problems when clocks change.
function addDays(day, days) {
  const d = new Date(day + "T12:00:00");
  d.setDate(d.getDate() + days);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

// Update one mistake after a redo.
function updateAfterRedo(mistake, wasRight, today) {
  if (mistake.known) return;          // already learned (e.g. finished in another tab): change nothing
  if (wasRight) {
    mistake.streak = mistake.streak + 1;
    if (mistake.streak >= NEEDED) {
      mistake.known = true;
      mistake.nextRedo = null;
    } else {
      mistake.nextRedo = addDays(today, GAPS[mistake.streak]);
    }
  } else {
    mistake.streak = 0;
    mistake.nextRedo = addDays(today, 1);
  }
}

// A mistake is due if its day is today or already passed.
function isDue(mistake, today) {
  return !mistake.known && mistake.nextRedo <= today;
}

// Short answers have at most one real word, so the app can check them itself:
// "x = 5", "3.5 cm", "CO2" and "Paris" are short; "plants make glucose" is not.
// (A "real word" = has 2 letters in a row. Single letters like x and numbers don't count.)
function isShort(answer) {
  const words = answer.trim().split(/\s+/).filter(w => /[a-z]{2,}/i.test(w));
  return words.length <= 1;
}
// Ignore things that don't matter: spaces, curly quotes and the different minus signs.
function tidy(text) {
  return text.replace(/\s+/g, "").replace(/[\u2212\u2013]/g, "-").replace(/[\u2018\u2019]/g, "'");
}
function sameAnswer(a, b, capitalsMatter) {
  let x = tidy(a), y = tidy(b);
  const number = /^-?(\d+\.?\d*|\.\d+)$/;
  if (number.test(x) && number.test(y)) return Number(x) === Number(y);   // 3.0 is the same as 3
  if (!capitalsMatter) { x = x.toLowerCase(); y = y.toLowerCase(); }
  return x === y;
}
// Capitals only matter if they were the mistake, like Co and CO.
function isCorrect(mistake, answer) {
  return sameAnswer(answer, mistake.rightAnswer, sameAnswer(mistake.wrongAnswer, mistake.rightAnswer, false));
}
