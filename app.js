// Redo Buddy: screens and saving. The dates are worked out in schedule.js, Buddy in buddy.js.
const REAL_KEY = "redo-buddy";
const SURE = ["Guessed", "Kind of sure", "Very sure"];
const SUBJECTS = ["Maths", "Physics", "Chemistry", "Computer Science", "Other"];
let demo = false;
let demoSkipped = 0;
let damagedText = null;  // saved text that couldn't be read: never saved over until the student has a copy
let mistakes = load();
let look = loadLook();   // null until the student has made their Buddy

const app = document.getElementById("app");
const nav = document.getElementById("nav");

// ---------- saving ----------
function load() {
  let text = null;
  try {
    text = localStorage.getItem(REAL_KEY);
    if (text === null) return [];
    const list = JSON.parse(text);
    if (looksRight(list)) { damagedText = null; return list; }
  } catch (e) { /* damaged, handled below */ }
  // Damaged: keep the text (Home offers a download) and a copy, and don't save over it.
  damagedText = text;
  try { if (text) localStorage.setItem(REAL_KEY + "-broken", text); } catch (e) { /* nothing more we can do */ }
  return [];
}
let lastSaveError = "";   // why the last save failed: "full", "blocked" or "damaged"
let askedToKeep = false;  // asked the browser this visit to keep our data (see askToKeep)
function save() {
  if (demo) return true;                    // demo mode never touches real mistakes
  lastSaveError = "";
  if (damagedText !== null) {
    lastSaveError = "damaged";
    alert("Your saved mistakes couldn't be read. On the Home screen, download them, then tap Start again.");
    return false;
  }
  try { localStorage.setItem(REAL_KEY, JSON.stringify(mistakes)); askToKeep(); return true; }
  catch (e) {
    const full = e && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED" || e.code === 22);
    lastSaveError = full ? "full" : "blocked";
    alert(full ? "This phone's storage for Redo Buddy is full, so that wasn't saved. Save a backup in More, and add new mistakes without photos."
               : "This browser won't let Redo Buddy save (private mode, or a file opened directly?). Open it from its web link instead.");
    return false;
  }
}
// 5.2.2: ask the browser not to delete our data when the phone runs low on space ("persistent storage").
// Asked right after real mistakes were saved, not when the page opens (Firefox would pop up a question then), and once per visit.
// The browser decides by itself: Safari mostly says yes for a Home Screen app, Chrome for sites people use a lot.
function askToKeep() {
  if (askedToKeep || !(navigator.storage && navigator.storage.persist)) return;
  askedToKeep = true;
  const already = navigator.storage.persisted ? navigator.storage.persisted() : Promise.resolve(false);
  already.then(yes => yes || navigator.storage.persist()).catch(() => {});
}
function realToday() {   // today's real date, "2026-12-24"
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function today() { return demo ? addDays(realToday(), demoSkipped) : realToday(); }   // demo: the pretend date
// "2026-12-23" -> "Wed 23 Dec"
function nice(day) {
  const d = new Date(day + "T12:00:00");
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()] + " " + d.getDate() + " " +
    ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getMonth()];
}
// Another tab may have saved something, so get the newest list before changing it.
function refresh() { if (!demo) mistakes = load(); }

// ---------- small helpers ----------
// Makes one element. Text is always plain text, so nothing a student types can run as code.
function el(tag, text, className) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (className) e.className = className;
  return e;
}
function box(className, ...children) { const d = el("div", undefined, className); d.append(...children); return d; }
let onHome = false;
function show(tab, ...items) {
  onHome = false;
  app.className = "";                      // 6: "lesson" or "result" is set again by those screens
  nav.classList.remove("typing");          // a new screen: the menu is back (the text box that hid it is gone)
  const top = demo ? [demoBanner()] : [];
  app.replaceChildren(...top, ...items);
  drawNav(tab);
  if (tab === null) nav.hidden = true;     // 6: no bottom menu while teaching
  window.scrollTo(0, 0);
  const title = app.querySelector("h1");   // tells screen readers there is a new screen
  if (title) { title.tabIndex = -1; title.focus(); }
}
function button(text, action, kind) {
  const b = el("button", text, kind || "");
  b.type = "button";
  b.onclick = action;
  return b;
}
// answer = true: no auto-capitals or autocorrect (they would change "x = 5" or "CO2")
function field(labelText, long, value, answer) {
  const wrap = el("div");
  const label = el("label", labelText);
  const input = document.createElement(long ? "textarea" : "input");
  if (long) input.rows = 2; else input.type = "text";
  input.id = "f" + Math.random().toString(36).slice(2);
  label.htmlFor = input.id;
  if (value) input.value = value;
  if (answer) { input.setAttribute("autocapitalize", "off"); input.setAttribute("autocorrect", "off"); input.spellcheck = false; }
  wrap.append(label, input);
  return { wrap, input };
}
function errorLine() { const e = el("p", "", "error"); e.setAttribute("role", "alert"); return e; }
// A heading for a group of buttons (screen readers read it when they reach the group)
let groupCount = 0;
function groupLabel(text) { const p = el("p", text, "glabel"); p.id = "g" + (++groupCount); return p; }
function asGroup(row, label) { row.setAttribute("role", "group"); row.setAttribute("aria-labelledby", label.id); return row; }
// Buttons where one is picked, like "How sure were you?"
function chips(options, chosen, onPick) {
  const row = el("div", undefined, "chips");
  const all = options.map(o => {
    const b = button(o, () => { all.forEach(x => x.setAttribute("aria-pressed", String(x === b))); onPick(o); }, "chip");
    b.setAttribute("aria-pressed", String(o === chosen));
    return b;
  });
  row.append(...all);
  return row;
}
function buddyArt(mood, size) { return picture(look || DEFAULT_LOOK, mood, size); }
function says(text, mood) { return box("card buddy", buddyArt(mood, 96), el("div", text, "bubble")); }

// 6: simple line icons with words. Home shows a small number when something is due (drawn by CSS, so the button's words stay "Home").
const NAV_ICONS = {
  Home: '<path d="M4 11l8-7 8 7v9h-5v-6h-6v6H4z"/>',
  Add: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/>',
  Mistakes: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  More: '<circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/>'
};
function drawNav(tab) {
  nav.hidden = !look;
  const tabs = look ? [["Home", home], ["Add", addScreen], ["Mistakes", listScreen], ["More", moreScreen]] : [];   // 5.2.2: no menu before the Buddy exists
  const dueNow = look ? mistakes.filter(m => isDue(m, today())).length : 0;
  nav.replaceChildren(...tabs.map(([name, go]) => {
    const b = button(name, go);
    b.insertAdjacentHTML("afterbegin", '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + NAV_ICONS[name] + '</svg>');
    if (name === tab) b.setAttribute("aria-current", "page");
    if (name === "Home" && dueNow > 0) { b.dataset.badge = String(dueNow); b.setAttribute("aria-label", "Home, " + dueNow + " to teach"); }
    return b;
  }));
}

// ---------- home (6: one clear next step) ----------
// The iPhone tip: only in Safari (or another browser) on an iPhone or iPad, not when opened from the Home Screen.
function iPhoneTipNeeded(ua, standalone) {
  return /iPhone|iPad|iPod/.test(ua || "") && standalone !== true && !inAppBrowser(ua);
}
function home() {
  if (!look) { makeScreen(); return; }
  const due = mistakes.filter(m => isDue(m, today()));
  const waiting = mistakes.filter(m => !m.known).map(m => m.nextRedo).sort();
  let line, mood = "happy";
  if (due.length > 0) { line = due.length === 1 ? "I'm stuck on one. Can you help me?" : "I'm stuck on " + due.length + ". Can you help me?"; mood = "thinking"; }
  else if (mistakes.length === 0) line = "Hi, I'm " + look.name + "! Teach me something I'll get wrong!";
  else if (waiting.length > 0) line = "Nothing today. I'll need you on " + nice(waiting[0]) + ".";
  else line = "I know everything you taught me! Add a new mistake.";
  const items = [box("hd", el("h1", "Redo Buddy"), el("p", nice(today()), "sub")),
    box("stage", el("div", line, "say"), buddyArt(mood, 220))];
  const card = el("div", undefined, "due");
  if (due.length > 0) {
    card.append(el("small", (due[0].subject || "Other") + ", " + due.length + " to teach today"), el("p", due[0].question, "hand"),
      button("Teach " + look.name, () => teach(due, 0)));
    items.push(card, button("Add a mistake", addScreen, "link"));
  } else if (mistakes.length === 0) {
    card.append(el("small", "Nothing saved yet"), button("Add your first mistake", addScreen));
    if (!demo) card.append(button("Try it with a sample", startDemo, "link"));
    items.push(card);
  } else {
    card.append(el("small", waiting.length ? "Next one: " + nice(waiting[0]) : "Nothing to teach"), button("Add a mistake", addScreen, "plain"));
    if (!demo) card.append(button("Try it with a sample", startDemo, "link"));   // 6.1: something to teach while nothing is due
    items.push(card);
  }
  if (mistakes.length > 0) {
    const learning = mistakes.filter(m => !m.known).length;
    items.push(box("minis", box("mini", el("strong", String(learning)), el("span", "still learning")),
      box("mini", el("strong", String(mistakes.length - learning)), el("span", look.name + " knows"))));
  }
  // 5.2.2: a backup reminder, at the start and then every 7 days (cleared browser data can't be brought back without a file)
  if (!demo && damagedText === null && backupDue()) {
    const last = lastBackup();
    const bk = box("card note", el("strong", "Save a backup"),
      el("p", "Your " + mistakes.length + (mistakes.length === 1 ? " mistake is" : " mistakes are") + " saved only in this browser. " +
        "If its data is cleared, " + (mistakes.length === 1 ? "it's" : "they're") + " gone. A backup file keeps a copy outside the browser." + (last ? " Last backup: " + nice(last) + "." : ""), "small"));
    bk.append(button("Save backup", () => {
      saveBackup();
      bk.replaceChildren(el("strong", "Backup saved"), el("p", "Look for redo-buddy-backup.json in your Downloads (on iPhone: the Files app) " +
        "and keep it somewhere safe. Redo Buddy reminds you again in 7 days.", "small"));
    }, "plain"));
    items.push(bk);
  }
  // iPhone Safari (not from the Home Screen) may delete saved data after 7 days, and a redo can be 21 days away. The long version is in More.
  if (!demo && iPhoneTipNeeded(navigator.userAgent, navigator.standalone)) items.push(box("card note tip", el("strong", "On iPhone? Add it to your Home Screen"),
    el("p", "Share, then Add to Home Screen. Otherwise Safari may delete your mistakes after 7 days.", "small")));
  if (damagedText !== null && !demo) items.splice(2, 0, box("card note", el("strong", "Your saved mistakes couldn't be read"),
    el("p", "Nothing has been deleted. Download a copy and send it to us so we can fix it. Then tap Start again " +
      "(or load a backup in More). Until then, nothing new can be saved.", "small"),
    button("Download my old data", () => download("redo-buddy-damaged.txt", damagedText, "text/plain")),
    button("Start again", () => {
      if (!confirm("Start again with an empty list? Your old data stays in the file you downloaded.")) return;
      try { localStorage.setItem(REAL_KEY + "-broken", damagedText); }          // a copy in the browser too, if it fits
      catch (e) { if (!confirm("There's no room to keep a copy in the browser. Did you download it? Start again anyway?")) return; }
      try { localStorage.setItem(REAL_KEY, "[]"); damagedText = null; mistakes = []; }
      catch (e) { alert("This browser won't let Redo Buddy save. Send us the downloaded file."); }
      home();
    }, "plain")));
  if (inApp && !demo) items.splice(2, 0, inAppNote());
  show("Home", ...items);
  onHome = true;
}

// ---------- make your Buddy ----------
function makeScreen() {
  const now = JSON.parse(JSON.stringify(look || DEFAULT_LOOK));
  const preview = el("div");
  const name = field("1. Name", false, now.name);
  name.input.maxLength = 20;
  name.input.oninput = () => { now.name = name.input.value.trim(); draw(); };
  const error = errorLine();
  function draw() {
    const shown = Object.assign({}, now, { name: now.name || "Buddy" });
    preview.replaceChildren(box("card buddy", picture(shown, "happy", 110),
      box("", el("strong", shown.name + " the " + now.animal + " · " + now.personality), el("div", "\u201c" + LINES[now.personality].confused[0] + "\u201d", "small"))));
  }
  const extras = el("div", undefined, "chips");
  EXTRAS.forEach(x => {
    const b = button(EXTRA_LABELS[x] || x, () => {          // 5.3: "Cap" and "Tie" (saved as "hat" and "bow tie")
      now.extras = now.extras.includes(x) ? now.extras.filter(y => y !== x) : now.extras.concat(x);
      b.setAttribute("aria-pressed", String(now.extras.includes(x)));
      draw();
    }, "chip");
    b.setAttribute("aria-pressed", String(now.extras.includes(x)));
    extras.append(b);
  });
  const people = el("div", undefined, "chips");   // 6.1: names only, so they fit in a row
  const persButtons = Object.keys(TRAITS).map(p => {
    const b = button("", () => { now.personality = p; persButtons.forEach(x => x.setAttribute("aria-pressed", String(x === b))); draw(); }, "chip choice");
    b.append(el("span", p));   // 6.1: just the name (no "Neuroticism" or "Conscientiousness")
    b.setAttribute("aria-pressed", String(p === now.personality));
    return b;
  });
  people.append(...persButtons);
  draw();
  const gA = groupLabel("2. Animal"), gX = groupLabel("3. Accessories (any mix)"), gP = groupLabel("4. Personality (based on the Big Five)");
  const items = [el("h1", "Make your Buddy"), el("p", "You can change this later. Your mistakes stay.", "sub"), preview,
    name.wrap,
    gA, asGroup(chips(ANIMALS, now.animal, a => { now.animal = a; draw(); }), gA),
    gX, asGroup(extras, gX),
    gP, asGroup(people, gP),
    el("p", "3 animals \u00d7 8 accessory mixes \u00d7 5 personalities = 120 different Buddies", "small"),
    ...(artOn() ? [el("p", ART_CREDIT, "small")] : []),   // 5.3: credit for the art (not shown with the drawings)
    error,
    button("That's my Buddy", () => {
      if (!goodLook(now)) { error.textContent = "Give your Buddy a name first."; return; }
      look = now;
      saveLook(look);
      home();
    })];
  if (look) items.push(button("Cancel", moreScreen, "plain"));
  if (inApp) items.splice(2, 0, inAppNote());   // 5.2.2: the first screen a new student sees
  show("More", ...items);
}

// ---------- add a mistake ----------
function addScreen() {
  show("Add", el("h1", "Add a mistake"), el("p", "Type it in, or keep a photo too. Takes under a minute.", "sub"),   // 6.1: typing first
    box("card", el("h2", "Type it in"), el("p", "The question, your answer and the right answer.", "small"),
      button("Type it in", () => mistakeForm(null))),
    box("card", el("h2", "Add a photo of the paper"), el("p", "Keep a photo of the question with the mistake. You still type the boxes yourself.", "small"),
      button("Use a photo", photoScreen, "plain")));
}

// Shrinks a photo so many of them fit on the phone (about 100 to 200 KB each).
function shrinkPhoto(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (!img.width || !img.height) { URL.revokeObjectURL(img.src); reject(new Error("no size")); return; }
      const scale = Math.min(1, 1000 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL("image/jpeg", 0.7));
    };
    img.onerror = () => reject(new Error("not a picture"));
    img.src = URL.createObjectURL(file);
  });
}
// Free photo reading (Tesseract.js). It runs on the phone: the photo is never sent anywhere.
// Only the reading program and its English data are downloaded, the first time.
// PHOTO_READING = false hides the "Read my paper" button: the photo is still kept, the student types the boxes.
const PHOTO_READING = false;   // switched off 24 Dec 2026 (Hughez's choice): the student types the question in
const READER = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
let readerReady = null;
function loadReader() {
  if (!readerReady) readerReady = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = READER;
    s.crossOrigin = "anonymous";
    s.onload = () => { if (window.Tesseract) resolve(window.Tesseract); else { readerReady = null; reject(new Error("no reader")); } };
    s.onerror = () => { readerReady = null; reject(new Error("offline")); };
    document.head.append(s);
  });
  return readerReady;
}
async function readPhoto(photo) {
  const T = await loadReader();
  const result = await T.recognize(photo, "eng");
  return result.data.text.split("\n").map(l => l.trim()).filter(l => l !== "").join("\n").slice(0, 1000);
}
function photoScreen() {
  const spot = el("div");
  const error = errorLine();
  let photo = null;
  const pick = el("label", undefined, "filebtn");
  const input = document.createElement("input");
  input.type = "file"; input.accept = "image/*";
  pick.append(el("span", "Take or choose a photo"), input);
  const next = button("Use this photo", () => { if (photo) mistakeForm(photo); }, "");
  next.disabled = true; next.style.opacity = ".45";
  input.onchange = async () => {
    error.textContent = "";
    try {
      photo = await shrinkPhoto(input.files[0]);
      const img = el("img", undefined, "photo"); img.src = photo; img.alt = "Your photo of the test paper";
      spot.replaceChildren(img);
      next.disabled = false; next.style.opacity = "1";
    } catch (e) { error.textContent = "That file isn't a photo the app can open. Try another one."; }
  };
  const tips = el("ul"); ["Good light, no shadow over the paper", "The whole question shows, not cut off",
    "Your wrong answer and the teacher's correction are both in the photo"].forEach(t => tips.append(el("li", t)));
  show("Add", el("h1", "Add a mistake"), el("p", "One question per photo works best.", "sub"),
    box("card note", el("strong", "Make sure it's clear"), tips), spot, pick, error, next,
    button("Back", addScreen, "plain"));
}

function mistakeForm(photo) {
  const question = field("Question *", true);
  const wrong = field("My answer *", false, "", true);
  const right = field("Right answer *", false, "", true);
  let sure = "", long = false, subject = SUBJECTS[0];
  const stepFields = [1, 2, 3, 4].map(i => field("Step " + i + (i === 1 ? " *" : "")));
  const stepsBox = box("card", el("p", "Add 1 to 4 key steps. When you teach Buddy, you tick the ones you really used.", "small"), ...stepFields.map(f => f.wrap));
  stepsBox.hidden = true;
  function setLong(v) { long = v; longButton.setAttribute("aria-pressed", String(long)); stepsBox.hidden = !long; }
  const longButton = button("Yes, add key steps", () => setLong(!long), "chip");   // pressed = yes
  longButton.setAttribute("aria-pressed", "false");
  const gSure = groupLabel("How sure were you? *"), gLong = groupLabel("Is the right answer more than one word (like a sentence)?");
  const subjectLabel = el("label", "Subject");
  const subjectPick = document.createElement("select");
  subjectPick.id = "subjectPick"; subjectLabel.htmlFor = "subjectPick";
  SUBJECTS.forEach(s => subjectPick.append(el("option", s)));
  subjectPick.onchange = () => { subject = subjectPick.value; };
  const note = field("Note (optional)", true);
  const error = errorLine();

  const top = [el("h1", "Add a mistake"), el("p", "Starred boxes are needed.", "sub")];
  if (photo) {
    const img = el("img", undefined, "photo"); img.src = photo; img.alt = "Your photo of the test paper";
    const status = el("p", PHOTO_READING ? "Tap Read my paper to fill in the question, or copy it into the boxes yourself."
                                         : "Copy the question and both answers from your photo into the boxes.", "small");
    status.setAttribute("role", "status");
    const readButton = button("Read my paper", async () => {
      readButton.disabled = true;                        // stays off until this reading has really finished
      status.textContent = "Reading your paper... this takes a few seconds (longer the first time).";
      const job = readPhoto(photo);
      job.catch(() => {}).finally(() => { readButton.disabled = false; });
      const tooSlow = new Promise((_, reject) => setTimeout(() => reject(new Error("too slow")), 90000));
      try {
        const text = await Promise.race([job, tooSlow]);  // after 90 s, stop waiting (the reading may go on)
        if (!text) throw new Error("no text");
        if (question.input.value.trim() === "") {          // never write over what the student typed
          question.input.value = text;
          status.textContent = "Filled in from your photo. Check it: it often misreads handwriting, and it may have copied your answer or the teacher's correction too. Delete those, then type your answer and the right answer below.";
        } else status.textContent = "You had already typed the question, so it was kept.";
      } catch (e) {
        status.textContent = e.message === "too slow" ? "This is taking too long. Type the question in instead."
                                                      : "Couldn't read this photo (the first time needs internet). You can type it in instead.";
      }
    }, "plain");
    top.push(PHOTO_READING ? box("card", img, status, readButton) : box("card", img, status));
  }
  show("Add", ...top, question.wrap, wrong.wrap, right.wrap,
    gSure, asGroup(chips(SURE, "", s => { sure = s; }), gSure),
    gLong, asGroup(box("chips", longButton), gLong), stepsBox,
    subjectLabel, subjectPick, note.wrap, error,
    button("Save mistake", () => {
      const q = question.input.value.trim(), w = wrong.input.value.trim(), r = right.input.value.trim();
      const stepList = long ? stepFields.map(f => f.input.value.trim()).filter(s => s !== "") : [];
      const missing = [];
      if (!q) missing.push("the question");
      if (!w) missing.push("your answer");
      if (!r) missing.push("the right answer");
      if (!sure) missing.push("how sure you were");
      if (missing.length) {
        error.textContent = "Still needed: " + missing.join(", ") + ".";
        const empty = [question, wrong, right].find(f => !f.input.value.trim());
        if (empty) empty.input.focus();          // 5.2.2: on small phones that box is far above the Save button
        return;
      }
      if (sameAnswer(w, r, true)) { error.textContent = "Your answer and the right answer are the same."; return; }
      if (!isShort(r) && stepList.length === 0) {
        error.textContent = "The right answer is more than one word, so add at least 1 key step.";
        setLong(true);
        stepFields[0].input.focus();             // 5.2.2: the step boxes open far above the Save button
        return;
      }
      refresh();
      const m = { id: Date.now(), question: q, wrongAnswer: w, rightAnswer: r, steps: stepList, sure: sure,
        subject: subject, note: note.input.value.trim(), added: today(), nextRedo: addDays(today(), GAPS[0]), streak: 0, known: false };
      if (photo) m.photo = photo;
      mistakes.push(m);
      if (!save()) {
        mistakes = mistakes.filter(x => x !== m);
        // only "full" can be helped by leaving the photo out
        if (!m.photo || lastSaveError !== "full" || !confirm("Save this mistake without the photo instead?")) return;
        delete m.photo;                              // photos take the most space
        mistakes.push(m);
        if (!save()) { mistakes = mistakes.filter(x => x !== m); return; }
      }
      savedScreen(m);
    }));
}
function savedScreen(m) {
  show("Add", el("h1", "Saved"), says(look.name + " will bring this back on " + nice(m.nextRedo) + ", in " + GAPS[0] + " days. If you get it right then, the next gap is " +
    GAPS[1] + " days, then " + GAPS[2] + ".", "happy"),
    button("Add another", addScreen), button("Back to Home", home, "plain"),
    ...(demo ? [] : [button("Try it with a sample", startDemo, "link")]));   // 6.1: see teaching now, not in 2 days
}

// ---------- teach Buddy (6: one chat screen) ----------
// list = the mistakes due today, i = which one we are on.
// Mistakes with key steps are checked with the step list (you tick what you used); the rest automatically.
function usesSteps(m) { return m.steps.length > 0; }
// How long Buddy "types" before answering, in ms. 0, or Reduce Motion on the phone: no dots, no wait.
let CHAT_DELAY = 600;
// Patrick Hand has no √ π Ω → ≤ ≥ θ: an answer with one of those is shown in the normal font, so it stays readable.
function handClass(text) { return /[\u221A\u03C0\u03A9\u2126\u2192\u2264\u2265\u03B8\u221E\u2211\u222B\u00B5\u03BB\u0394]/.test(text) ? "ans plainfont" : "ans hand"; }
const SEND_SVG = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
const X_SVG = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
function teach(list, i) {
  const m = list[i];
  let myAnswer = "";
  // top row: x (= Stop for now), progress, "1 of 2"
  const x = button("", home, "x");
  x.innerHTML = X_SVG; x.append(el("span", "Stop for now", "sr")); x.setAttribute("aria-label", "Stop for now");
  const fill = el("i"); fill.style.width = Math.round(i / list.length * 100) + "%";   // 6.1: starts at 0
  const bar = box("bar", fill); bar.setAttribute("aria-hidden", "true");
  const top = box("lesson-top", x, bar, el("span", (i + 1) + " of " + list.length, "count"));
  // the question, pinned (scrolls by itself if it is long)
  const pinned = box("pinned", el("small", (m.subject || "Other") + ", from " + nice(m.added || today())), el("p", m.question, "qtext hand"));
  if (m.photo) {
    const d = el("details"); d.append(el("summary", "See your test paper"));
    const img = el("img", undefined, "photo"); img.src = m.photo; img.alt = "Your photo of the test paper"; d.append(img);
    pinned.append(d);
  }
  const chat = el("div", undefined, "chat");
  chat.setAttribute("role", "log"); chat.setAttribute("aria-live", "polite"); chat.setAttribute("aria-label", "Chat with " + look.name);
  const error = errorLine(); error.classList.add("chat-error");
  const compose = el("form", undefined, "compose");
  const label = el("label", "", "sr");
  let input = null;
  const send = el("button", undefined, "send"); send.type = "submit"; send.innerHTML = SEND_SVG; send.append(el("span", "Send", "sr"));
  compose.append(label);
  compose.append(send);
  const quick = () => CHAT_DELAY <= 0 || reducedMotion();
  let lastWho = null;
  function bubble(who, ...parts) {
    const row = el("div", undefined, "msg " + who + (quick() ? "" : " pop"));
    if (who === "buddy") {
      if (lastWho !== "buddy") { const f = buddyArt("thinking", 64); f.classList.add("face"); row.append(f); }   // the face only on a turn's first bubble
      else row.append(el("div", undefined, "gap"));
    }
    row.append(box("b", ...parts));
    lastWho = who;
    chat.append(row);
    chat.scrollTop = chat.scrollHeight;
    return row;
  }
  // Buddy answers: three dots first (unless Reduce Motion), then the bubbles, then what happens next.
  let busy = false;
  function buddySays(lines, then) {
    if (quick()) { lines.forEach(l => bubble("buddy", ...l)); if (then) then(); return; }
    busy = true;
    const prev = lastWho;
    const dots = bubble("buddy", box("typing-dots", el("span"), el("span"), el("span")));
    dots.setAttribute("aria-hidden", "true");
    setTimeout(() => {
      if (!dots.isConnected) return;                 // left the screen meanwhile
      dots.remove(); lastWho = prev;
      lines.forEach(l => bubble("buddy", ...l));
      busy = false;
      if (then) then();
    }, CHAT_DELAY);
  }
  function setBox(long, text) {
    const next = document.createElement(long ? "textarea" : "input");
    if (long) next.rows = 1; else next.type = "text";
    next.id = "chatbox";
    label.htmlFor = next.id; label.textContent = text;
    next.placeholder = text;
    if (!long) { next.setAttribute("autocapitalize", "off"); next.setAttribute("autocorrect", "off"); next.spellcheck = false; next.setAttribute("enterkeyhint", "send"); }
    else next.oninput = () => { next.style.height = "auto"; next.style.height = Math.min(120, next.scrollHeight) + "px"; };   // grows as you type
    if (input) input.replaceWith(next); else compose.insertBefore(next, send);
    input = next;
  }
  let stage = "answer";
  compose.onsubmit = e => {
    e.preventDefault();
    if (busy) return;
    const text = input.value.trim();
    if (stage === "answer") {
      if (!text) { error.textContent = "Type an answer first, even a guess."; return; }
      error.textContent = "";
      myAnswer = text; input.value = "";
      bubble("me", el("span", "I got "), el("span", text, handClass(text)));
      const sameAsBuddy = sameAnswer(text, m.wrongAnswer, sameAnswer(m.wrongAnswer, m.rightAnswer, false));
      const lines = sameAsBuddy
        ? [[el("span", "That's what I put too! "), el("span", m.wrongAnswer, handClass(m.wrongAnswer))], [el("span", "It was marked wrong. Where did we go wrong?")]]
        : [[el("span", "Huh? I put "), el("span", m.wrongAnswer, handClass(m.wrongAnswer))], [el("span", say(look, "confused"))], [el("strong", "Where did I go wrong?")]];
      stage = "wait";
      buddySays(lines, () => { stage = "why"; setBox(true, "Explain it to " + look.name); });
      return;
    }
    if (stage === "why") {
      if (!text) { error.textContent = look.name + " needs a reason."; return; }
      error.textContent = "";
      const why = text; input.value = "";
      bubble("me", el("span", why));
      stage = "done";
      // 6.1: right or wrong is decided once, here, after the explanation (so Buddy never gives it away earlier).
      // The same answer (any order, "x =" left out) = right. The old wrong answer, or different plain numbers = wrong.
      // Anything else: the student sees both answers and says if they are the same ("Carbon dioxide" for CO2).
      const decide = () => {
        if (isCorrect(m, myAnswer)) { result(list, i, true, why); return; }
        if (isClearlyWrong(m, myAnswer)) { result(list, i, false, why); return; }
        compose.hidden = true;
        const pair = box("same", box("", el("small", "You put"), el("span", myAnswer, handClass(myAnswer))),
          box("", el("small", "Right answer"), el("span", m.rightAnswer, handClass(m.rightAnswer))));
        const choose = box("chips", button("Yes, same", () => result(list, i, true, why)), button("No, I got it wrong", () => result(list, i, false, why), "plain"));
        buddySays([[el("strong", "Same answer?")], [pair, choose]]);
      };
      if (!usesSteps(m)) { decide(); return; }
      compose.hidden = true;
      // key steps: the right answer and the tick list. A win needs every tick AND the right final answer (6.1).
      const boxes = m.steps.map(step => {
        const lab = el("label", undefined, "tick");
        const b = document.createElement("input"); b.type = "checkbox";
        lab.append(b, el("span", step));
        return { lab, b };
      });
      const done = button("Done", () => {
        if (!boxes.every(x => x.b.checked)) { result(list, i, false, why); return; }
        done.disabled = true; boxes.forEach(x => { x.b.disabled = true; });
        decide();
      });
      const tickBox = box("", el("p", "Tick only the steps you really used:"), ...boxes.map(x => x.lab), done);
      buddySays([[el("span", "Show me the steps you used. The right answer is"), el("span", m.rightAnswer, "rightans hand")], [tickBox]]);
    }
  };
  setBox(false, "Your answer");
  show(null, top, pinned, chat, error, compose);
  app.className = "lesson";
  bubble("buddy", el("span", "You go first. What do you get?"));
  fitScreen();
}
// Phones: keep the chat's text box right above the keyboard (Android resizes the page itself; iPhone needs visualViewport).
function fitScreen() {
  const vv = window.visualViewport;
  document.documentElement.style.setProperty("--appH", (vv ? vv.height : window.innerHeight) + "px");
  if (app.classList.contains("lesson")) { window.scrollTo(0, 0); const c = app.querySelector(".chat"); if (c) c.scrollTop = c.scrollHeight; }
}
if (window.visualViewport) { visualViewport.addEventListener("resize", fitScreen); visualViewport.addEventListener("scroll", () => { if (app.classList.contains("lesson")) window.scrollTo(0, 0); }); }
window.addEventListener("resize", fitScreen);

// ---------- the result (6: a real moment when Buddy gets it) ----------
const TAUGHT_MAX = 300;
// The three stops: done ones are green ticks, the next shows its real date, later ones say how many days later.
function stops(m, justDone) {
  const ol = el("ol", undefined, "track");
  ol.setAttribute("aria-label", "Right in a row: " + (m.known ? NEEDED : m.streak) + " of " + NEEDED);
  for (let k = 1; k <= NEEDED; k++) {
    const done = m.known || k <= m.streak, next = !m.known && k === m.streak + 1;
    const li = el("li", undefined, done ? "on" : next ? "next" : "");
    const dot = el("span", done ? "\u2713" : String(k), "dot");
    const words = done ? (k === m.streak && justDone ? "Today" : "Done") : next ? nice(m.nextRedo) : GAPS[k - 1] + " days later";
    li.append(dot, el("span", words));
    ol.append(li);
  }
  return ol;
}
function moreTimes(m) {
  const n = NEEDED - m.streak;
  return "Teach it " + n + " more " + (n === 1 ? "time" : "times") + " and it's learned for good.";
}
function result(list, i, wasRight, taught) {
  refresh();
  const m = mistakes.find(x => x.id === list[i].id) || list[i];
  if (!isDue(m, today())) {          // already done (in another tab or window): don't count it twice
    show("Home", el("h1", "Already done"), says("We already did this one today, in another tab. It comes back " +
      (m.known ? "never: I know it!" : "on " + nice(m.nextRedo) + "."), "happy"), button("Back to Home", home));
    return;
  }
  const before = m.taught;            // what the student taught last time (shown on a wrong answer)
  updateAfterRedo(m, wasRight, today());
  if (wasRight && typeof taught === "string" && taught.trim()) m.taught = taught.trim().slice(0, TAUGHT_MAX);   // saved only when right
  save();
  const name = look.name;
  const hero = box("hero" + (wasRight ? " pop" : " calm"), buddyArt(wasRight ? "happy" : "sad", 250));
  const sheet = el("div", undefined, "sheet");
  if (wasRight) {
    sheet.append(el("h1", m.known ? name + " knows it for good!" : name + " gets it!"),
      el("p", "\u201c" + (m.known ? "I really know this one now! Thank you." : say(look, "right")) + "\u201d", "quote"));
    const fix = el("p", undefined, "fix hand");
    const old = el("span", m.wrongAnswer, "strike"); old.setAttribute("aria-label", "crossed out: " + m.wrongAnswer);
    fix.append(old, el("span", m.rightAnswer, "fixed"));
    sheet.append(fix, stops(m, true));
    sheet.append(el("p", m.known ? "It won't come back: " + name + " has it right 3 times in a row." : moreTimes(m), "small"));
    if (m.taught) sheet.append(box("taught", el("span", "What you taught " + name), el("span", m.taught, "hand")));
  } else {
    sheet.append(el("h1", "Not yet"), el("p", "\u201c" + say(look, "wrong") + "\u201d", "quote"),
      box("card good", el("div", "Right answer", "tag"), el("p", m.rightAnswer, "fix hand")));
    if (m.steps.length) { const ol = el("ol"); m.steps.forEach(s => ol.append(el("li", s))); sheet.append(box("card", el("div", "Key steps", "tag"), ol)); }
    if (before) sheet.append(box("taught", el("span", "Last time you taught me:"), el("span", before, "hand")));
    sheet.append(stops(m, false), el("p", "Comes back tomorrow. The count starts again from 0.", "small"));
  }
  if (m.note) sheet.append(box("card", el("div", "Your note", "tag"), el("p", m.note)));
  if (m.photo) {
    const d = el("details"); d.append(el("summary", "See your test paper"));
    const img = el("img", undefined, "photo"); img.src = m.photo; img.alt = "Your photo of the test paper"; d.append(img);
    sheet.append(box("card", d));
  }
  const left = list.length - i - 1;
  sheet.append(left > 0 ? button("Next mistake (" + left + " left)", () => teach(list, i + 1)) : button("Back to Home", home));
  sheet.append(button("Fix a typo in the right answer", () => fixAnswer(m, home), "link"));
  show("Home", hero, sheet);
  app.className = "result";
}

// ---------- what Buddy knows ----------
let listTab = "All";
function listScreen() {
  const items = [el("h1", "What " + look.name + " knows"), el("p", "Three right in a row and " + look.name + " knows it.", "sub"),
    chips(["All", "Still learning", "Knows"], listTab, t => { listTab = t; listScreen(); })];
  const shown = mistakes.filter(m => listTab === "All" || (listTab === "Knows") === m.known);
  if (shown.length === 0) items.push(el("p", mistakes.length === 0 ? "Nothing yet. Add a mistake first." : "None here yet.", "small"));
  shown.forEach(m => {
    const dots = el("div", undefined, "dots");
    for (let k = 0; k < NEEDED; k++) { const s = el("span"); if (k < m.streak || m.known) s.className = "on"; dots.append(s); }
    dots.setAttribute("role", "img");
    dots.setAttribute("aria-label", "Right in a row: " + (m.known ? NEEDED : m.streak) + " of " + NEEDED);
    items.push(box("card", el("div", (m.subject || "Other") + " \u00b7 " + (m.known ? "Knows it" : "Still learning"), "tag"),
      el("p", m.question), dots, el("div", m.known ? look.name + " knows it!" : "Comes back " + nice(m.nextRedo), "small"),
      ...(m.taught ? [(() => { const d = el("details"); d.append(el("summary", "What you taught " + look.name), el("p", m.taught, "hand")); return d; })()] : []),
      button("Fix the right answer", () => fixAnswer(m, listScreen), "link")));
  });
  show("Mistakes", ...items);
}

// For typos. This never counts as learning it.
function fixAnswer(old, back) {
  const right = field("The right answer", false, old.rightAnswer, true);
  const steps = field("Key steps, one per line (1 to 4)", true, old.steps.join("\n"));
  const error = errorLine();
  show("Mistakes", el("h1", "Fix the right answer"), box("card", el("p", old.question)), right.wrap, steps.wrap, error,
    button("Save", () => {
      const r = right.input.value.trim();
      const stepList = steps.input.value.split("\n").map(s => s.trim()).filter(s => s !== "");
      if (!r || stepList.length > 4 || (!isShort(r) && stepList.length === 0)) { error.textContent = "Add the answer, and 1 to 4 steps if it's more than one word."; return; }
      if (sameAnswer(old.wrongAnswer, r, true)) { error.textContent = "That's the same as your wrong answer."; return; }
      refresh();
      const m = mistakes.find(x => x.id === old.id) || old;
      m.rightAnswer = r;
      m.steps = stepList;
      save();
      back();
    }), button("Cancel", back, "plain"));
}

// ---------- more: Buddy, demo, backup, reminder ----------
// Is this a list of mistakes the app can safely use? (Checks saved data and backup files.)
function looksRight(list) {
  if (!Array.isArray(list)) return false;
  return list.every(m =>
    m && typeof m === "object" &&
    ["question", "wrongAnswer", "rightAnswer"].every(k => typeof m[k] === "string") &&    // the 3 texts
    Number.isFinite(m.id) &&                                                                 // a number id
    Array.isArray(m.steps) && m.steps.length <= 4 && m.steps.every(s => typeof s === "string") &&   // 0 to 4 key steps
    (isShort(m.rightAnswer) || m.steps.length > 0) &&                                        // long answers need steps
    (m.photo === undefined ||                                                                // no photo, or a JPEG photo
      (typeof m.photo === "string" && m.photo.startsWith("data:image/jpeg;base64,") && m.photo.length < 3000000)) &&
    Number.isInteger(m.streak) && m.streak >= 0 && m.streak <= NEEDED &&                     // 0 to 3 right in a row
    typeof m.known === "boolean" &&
    (m.taught === undefined || typeof m.taught === "string") &&                              // 6: what the student taught (optional)
    (m.known || (/^\d{4}-\d{2}-\d{2}$/.test(m.nextRedo) && m.streak < NEEDED &&             // not known: a real date
      addDays(m.nextRedo, 0) === m.nextRedo)));
}
function download(name, text, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);   // free the memory a minute later
}
// 5.2.2: backup reminder. The real date of the last "Save backup" tap is kept, like "2026-12-24".
const BACKUP_KEY = "redo-buddy-backup";
function lastBackup() {
  try { const d = localStorage.getItem(BACKUP_KEY); return /^\d{4}-\d{2}-\d{2}$/.test(d || "") ? d : null; }
  catch (e) { return null; }
}
// Remind when there are mistakes and no backup in the last 7 days (Safari may delete a site's data after 7 days without a visit).
// 6.1: only from 5 mistakes, so a new student isn't asked about files on day one (More always has the backup buttons).
const BACKUP_FROM = 5;
function backupDue() {
  const last = lastBackup();
  return mistakes.length >= BACKUP_FROM && (last === null || addDays(last, 7) <= realToday());
}
function backupLine() { const d = lastBackup(); return d ? "Last backup: " + nice(d) + "." : "No backup saved yet."; }
// The backup file has the newest list (another tab may have saved since this screen was drawn),
// but never less than this tab has (if the saved list is gone or damaged, back up what is on screen).
function saveBackup() {
  if (demo) return;                                  // never back up the samples
  const mine = mistakes;
  refresh();
  const list = damagedText !== null || (mistakes.length === 0 && mine.length > 0) ? mine : mistakes;
  download("redo-buddy-backup.json", JSON.stringify({ mistakes: list, look: look }, null, 2), "application/json");
  try { localStorage.setItem(BACKUP_KEY, realToday()); } catch (e) { /* only the reminder uses this */ }
}
// 5.2.2: in-app browsers (Instagram, Facebook, TikTok, LINE, Snapchat, apps' own web views on Android) keep saved data
// apart from Safari and Chrome, and the app can clear it. Only clear signs in the browser's name are used: most are caught, not all.
function inAppBrowser(ua) {
  return /Instagram|FBAN|FBAV|FB_IAB|Line\/|Snapchat|musical_ly|BytedanceWebview|; wv\)/.test(ua || "");
}
let inApp = inAppBrowser(navigator.userAgent);
function inAppNote() {
  return box("card note", el("strong", "Open Redo Buddy in Safari or Chrome"),
    el("p", "This page is open inside another app (like Instagram). Mistakes saved here can disappear, and Safari or Chrome can't see them. " +
      "Use the app's \u22ef menu and choose Open in browser.", "small"));
}
// A daily calendar reminder, as a file the phone's calendar app opens.
// Always the same UID, so adding it again (new time) replaces the old reminder instead of adding a second one.
function reminderFile(time) {
  const [h, min] = time.split(":");
  const start = realToday().replace(/-/g, "") + "T" + h + min + "00";   // real date, even in demo mode
  const title = ("Teach " + look.name + " (Redo Buddy)").replace(/([\\,;])/g, "\\$1");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Redo Buddy//EN", "BEGIN:VEVENT",
    "UID:redo-buddy-daily-reminder@redo-buddy", "SEQUENCE:" + Math.floor(Date.now() / 1000), "DTSTAMP:" + stamp, "DTSTART:" + start, "DURATION:PT10M",
    "RRULE:FREQ=DAILY", "SUMMARY:" + title, "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + title, "TRIGGER:PT0M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}
function moreScreen() {
  const message = errorLine();
  const file = document.createElement("input");
  file.type = "file"; file.accept = ".json,application/json";
  file.onchange = async () => {
    try {
      const data = JSON.parse(await file.files[0].text());
      const list = Array.isArray(data) ? data : data.mistakes;
      if (!looksRight(list)) throw new Error("wrong shape");
      refresh();                                     // the newest count, in case another tab saved
      const damaged = damagedText;
      if (damaged !== null && !confirm("Your saved mistakes couldn't be read. Replace them with this backup? (To keep the old data, download it on Home first.)")) return;
      if (damaged === null && mistakes.length > 0 && !confirm("Replace your " + mistakes.length + " saved mistakes?")) return;
      const old = mistakes;
      mistakes = list;
      damagedText = null;                            // the student chose to replace the damaged data
      if (!save()) { mistakes = old; damagedText = damaged; return; }   // didn't fit: keep what is really saved
      if (data.look && OLD_PERSONALITY[data.look.personality]) data.look.personality = OLD_PERSONALITY[data.look.personality];
      if (goodLook(data.look)) { look = data.look; saveLook(look); }
      home();
    } catch (e) { message.textContent = "That file isn't a Redo Buddy backup. Nothing was changed."; }
    finally { file.value = ""; }             // so the same file can be picked again
  };
  const loadLabel = el("label", undefined, "filebtn plain");
  loadLabel.append(el("span", "Load backup"), file);
  const lastLine = el("p", backupLine(), "small");

  const timeLabel = el("label", "Reminder time");
  const time = document.createElement("input");
  time.type = "time"; time.value = "19:00"; time.id = "remindTime"; timeLabel.htmlFor = "remindTime";
  const timeError = errorLine();

  const tips = el("ol"); ["Open Redo Buddy in Safari.", "Tap the Share button.", "Tap Add to Home Screen."].forEach(t => tips.append(el("li", t)));
  const demoCard = box("card", el("h2", "Demo mode"), el("p", "Sample mistakes, kept apart from your real ones. Your real mistakes are safe.", "small"));
  if (demo) demoCard.append(el("p", "Demo date: " + nice(today())), button("Skip 2 days", () => { demoSkipped += 2; moreScreen(); }), button("Leave demo", leaveDemo, "plain"));
  else demoCard.append(button("Start demo", startDemo, "plain"));

  show("More", el("h1", "More"),
    box("card buddy", buddyArt("happy", 72), box("", el("strong", "Change my Buddy"), el("div", "Name, animal, accessories, personality", "small"))),
    button("Change " + look.name, makeScreen, "plain"),
    demoCard,
    demo ? box("card", el("h2", "Backup"), el("p", "Leave demo mode first: a backup is always of your real mistakes.", "small"))   // never back up the samples
         : box("card", el("h2", "Backup"), el("p", "Mistakes live only in this browser. Save a backup file now and then, so a cleared browser doesn't lose them.", "small"),
             lastLine,
             button("Save backup", () => { saveBackup(); lastLine.textContent = backupLine(); }),
             loadLabel, message),
    box("card", el("h2", "Remind me daily"), el("p", "Saves one calendar file. Open it to add a daily \u201cTeach " + look.name + "\u201d reminder to your phone's calendar.", "small"),
      timeLabel, time, timeError,
      button("Add to my calendar", () => {
        if (!/^\d\d:\d\d$/.test(time.value)) { timeError.textContent = "Pick a time first."; return; }
        timeError.textContent = "";
        download("teach-" + (look.name.replace(/[^\w-]/g, "") || "buddy") + ".ics", reminderFile(time.value), "text/calendar");
      })),
    box("card note", el("strong", "On iPhone? Add it to your Home Screen"), tips, el("p", "This helps iPhone keep your saved mistakes.", "small")));
}

// ---------- demo mode ----------
function startDemo() {
  demo = true; demoSkipped = 0;
  const t = today();
  mistakes = [
    { id: 1, question: "Solve 3x + 2 = 5", wrongAnswer: "x = 7/3", rightAnswer: "x = 1", steps: ["Take 2 from both sides: 3x = 3", "Divide both sides by 3"], sure: "Very sure", subject: "Maths", added: addDays(t, -2), nextRedo: t, streak: 0, known: false },
    { id: 2, question: "What gas do plants take in for photosynthesis? (one word or formula)", wrongAnswer: "O2", rightAnswer: "CO2", steps: [], sure: "Kind of sure", subject: "Chemistry", added: t, nextRedo: addDays(t, 2), streak: 0, known: false },
    { id: 3, question: "What is the unit of resistance?", wrongAnswer: "Amps", rightAnswer: "Ohms", steps: [], sure: "Guessed", subject: "Physics", added: addDays(t, -30), nextRedo: null, streak: 3, known: true }
  ];
  home();
}
function leaveDemo() { demo = false; mistakes = load(); home(); }
// 6: one thin strip (48 px). "Skip" jumps to the next mistake's day, so the video can show one going from new to learned.
function demoSkipDays() {
  const waiting = mistakes.filter(m => !m.known).map(m => m.nextRedo).sort();
  if (!waiting.length || waiting[0] <= today()) return 2;
  const gap = Math.round((new Date(waiting[0] + "T12:00:00") - new Date(today() + "T12:00:00")) / 864e5);
  return gap === 2 ? 2 : gap;
}
function demoBanner() {
  const days = demoSkipDays();
  const strip = box("demo-strip", el("span", "Demo · " + nice(today())),
    box("", button("Skip " + days + (days === 1 ? " day" : " days"), () => { demoSkipped += days; home(); }), button("Exit", leaveDemo)));
  strip.lastChild.style.display = "flex"; strip.lastChild.style.gap = "6px";
  return strip;
}
// Coming back the next day: check again what is due, but never wipe a half-typed form.
document.addEventListener("visibilitychange", () => {
  if (document.hidden || !onHome) return;
  refresh();
  home();
});
// Another tab saved something: show it at once (only on Home, so a half-typed form is never wiped).
window.addEventListener("storage", e => { if (e.key === REAL_KEY && onHome && !demo) { refresh(); home(); } });
// Phones: hide the bottom menu while the keyboard is open, so it can't cover the box you're typing in.
if (window.matchMedia && matchMedia("(pointer: coarse)").matches) {
  document.addEventListener("focusin", e => nav.classList.toggle("typing", e.target.matches("input[type=text], textarea")));
  document.addEventListener("focusout", () => nav.classList.remove("typing"));
}

home();
