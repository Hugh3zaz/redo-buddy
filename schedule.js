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
// 6.1: an answer cut into its parts, so the order doesn't matter and "x =" can be left out.
// "x = 4 or x = 3" -> ["3", "4"];  "x = 1" -> ["1"];  "1,000" stays one number.
function answerParts(text) {
  return text.replace(/(\d),(\d{3})\b/g, "$1$2")                   // 1,000 -> 1000 (a comma inside a number)
    .split(/\s*(?:,|;|&|\bor\b|\band\b)\s*/i)                       // "or", "and" or a comma between answers
    .map(p => p.trim().replace(/^[a-z]\s*=\s*/i, "").replace(/\.$/, "").trim())   // "x = 4" -> "4", no full stop at the end
    .filter(p => p !== "")
    .sort();
}
// Capitals only matter if they were the mistake, like Co and CO.
function capsMatter(mistake) { return sameAnswer(mistake.wrongAnswer, mistake.rightAnswer, false); }
// 6.2: two different letters ("x = 3, y = 2") mean it matters which number goes with which letter.
function hasTwoLetters(text) {
  return new Set((text.match(/\b[a-z](?=\s*=)/gi) || []).map(l => l.toLowerCase())).size > 1;
}
// Like answerParts, but "x = 3" keeps its letter.
function labelledParts(text) {
  return text.split(/\s*(?:,|;|&|\bor\b|\band\b)\s*/i).map(p => p.trim().replace(/\.$/, "").trim()).filter(p => p !== "");
}
// Right without asking: the same text (as before), or the same parts in any order.
function isCorrect(mistake, answer) {
  const caps = capsMatter(mistake);
  if (sameAnswer(answer, mistake.rightAnswer, caps)) return true;
  if (sameAnswer(answer, mistake.wrongAnswer, caps)) return false;   // 6.2: the old wrong answer never wins
  const parts = hasTwoLetters(mistake.rightAnswer) ? labelledParts : answerParts;
  const a = parts(answer), b = parts(mistake.rightAnswer);
  if (a.length === 0 || a.length !== b.length) return false;
  // sorted text can put numbers in a different order ("10" before "9"), so match each part with any unused part
  const left = b.slice();
  return a.every(x => { const k = left.findIndex(y => sameAnswer(x, y, caps)); if (k < 0) return false; left.splice(k, 1); return true; });
}
// Wrong without asking: the old wrong answer again, or only plain numbers on both sides that don't match.
// Anything else that doesn't match ("Carbon dioxide" for CO2) is shown to the student: "Same answer?"
function isClearlyWrong(mistake, answer) {
  if (isCorrect(mistake, answer)) return false;
  if (sameAnswer(answer, mistake.wrongAnswer, capsMatter(mistake))) return true;
  if (hasTwoLetters(mistake.rightAnswer) && !hasTwoLetters(answer)) return false;   // 6.2: "3, 2" for "x = 3, y = 2": ask
  const number = /^-?(\d+\.?\d*|\.\d+)$/, allNumbers = parts => parts.length > 0 && parts.every(p => number.test(tidy(p)));
  return allNumbers(answerParts(answer)) && allNumbers(answerParts(mistake.rightAnswer));
}
