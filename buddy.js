// Who Buddy is: name, animal, accessories and personality.
// None of this changes how answers are checked.
const LOOK_KEY = "redo-buddy-look";
const ANIMALS = ["dog", "penguin", "red panda"];
// The accessories. Since 5.3 the art has a cap and a tie, so "hat" is shown and drawn as a cap and "bow tie" as a tie.
// The saved names stay the same, so Buddies saved before 5.3, old backup files and older test versions all keep working.
const EXTRAS = ["glasses", "hat", "bow tie"];
const EXTRA_LABELS = { glasses: "Glasses", hat: "Cap", "bow tie": "Tie" };
const DEFAULT_LOOK = { name: "Mochi", animal: "red panda", extras: ["glasses"], personality: "Expressive" };

// Five personalities, based on the Big Five.
const TRAITS = {
  Warm: "Agreeableness",
  Calm: "Steady, low stress",
  Dependable: "Conscientiousness",
  Expressive: "Extraversion",
  Sensitive: "Neuroticism"
};

// Lines. 6.1: the Warm and Calm "right" and "wrong" lines are Kelvin's (28 Dec), put in word for word.
// Everything else (all "confused" lines, and Dependable, Expressive and Sensitive) is still Claude's placeholder.
// "confused" = Buddy defends the old wrong answer, "right" = Buddy learned it, "wrong" = you both missed it.
const LINES = {
  Warm: {
    confused: ["I tried my best on this one. Is it okay?", "I hope this is right. I really wanted to get it for you.", "I thought hard about this one!"],
    right: ["Yes! I'm so proud of you, that's exactly right!", "I knew you'd figure it out!", "Nailed it! You're doing great!", "Yay! I'm so happy you got it right!", "Correct! You're doing amazing!"],
    wrong: ["Ah, not quite, keep trying!", "That's not it, don't worry and keep trying!", "Oops, that's not it! Keep trying!", "Incorrect, don't worry and keep going!", "Missed the mark, keep going!"]
  },
  Calm: {
    confused: ["Pretty sure that's fine? No rush either way.", "That's what I got. Seems okay.", "Looks right to me, but tell me if it isn't."],
    right: ["Got it, nice and easy.", "Correct, let's move on to the next one.", "Solved, keep this momentum.", "Correct, let's go to the next one.", "Nice, keep it up."],
    wrong: ["Not quite. Don't rush, let's keep going.", "Missed that one. We're doing good though, keep going.", "That's not it. It's not over yet, let's continue.", "Not quite. Don't sweat it and let's go to the next one.", "Incorrect. Don't worry, let's go to the next one."]
  },
  Dependable: {
    confused: ["I checked it twice, so it must be right.", "I followed every step. I'm sure of it.", "I wrote it down carefully. It's correct."],
    right: ["Noted. I'll do it this way from now on.", "Good. I'm adding that step to my list.", "That's the method. Thank you."],
    wrong: ["Then my method has a gap. Same time tomorrow.", "I'll put this back on the list for tomorrow.", "We'll check it again tomorrow."]
  },
  Expressive: {
    confused: ["I'm SO sure about this one!", "This is my best answer EVER!", "Nobody could get this wrong. Right?"],
    right: ["I GET IT NOW! You're amazing!", "Best teacher in the world!", "Somebody write this moment down!"],
    wrong: ["NOOO! We'll get it tomorrow, I promise!", "Ugh! Tomorrow we try again!", "That one beat us both. Rematch tomorrow!"]
  },
  Sensitive: {
    confused: ["Um... is that wrong? Please don't laugh.", "I wasn't sure, so I just wrote something.", "Maybe I'm wrong. Probably. Sorry."],
    right: ["Oh... thank you. I think I get it.", "That really helped. I feel better now.", "I might even put my hand up next time."],
    wrong: ["Sorry... I got it wrong too.", "It's okay. Can we try again tomorrow?", "At least we're confused together."]
  }
};
// Version 4 had three personalities. Map them so nobody has to make their Buddy again.
const OLD_PERSONALITY = { dramatic: "Expressive", chill: "Calm", shy: "Sensitive" };

function goodLook(look) {
  return !!look && typeof look.name === "string" && look.name.trim() !== "" && look.name.length <= 20 &&
    !/[\r\n]/.test(look.name) &&           // no line breaks (they could add lines to the calendar file)
    ANIMALS.includes(look.animal) && Array.isArray(look.extras) && look.extras.every(x => EXTRAS.includes(x)) &&
    Object.keys(LINES).includes(look.personality);
}
function loadLook() {
  try {
    const look = JSON.parse(localStorage.getItem(LOOK_KEY));
    if (look && OLD_PERSONALITY[look.personality]) look.personality = OLD_PERSONALITY[look.personality];
    return goodLook(look) ? look : null;
  } catch (e) { return null; }
}
function saveLook(look) {
  try { localStorage.setItem(LOOK_KEY, JSON.stringify(look)); } catch (e) { /* Buddy still works until the page closes */ }
}
// One random line that fits the personality. kind is "right", "wrong" or "confused".
function say(look, kind) {
  const list = LINES[look.personality][kind];
  return list[Math.floor(Math.random() * list.length)];
}

// What a screen reader says about the picture ("looks thinking" isn't English). 5.2.2
const MOOD_WORDS = { happy: "looks happy", sad: "looks sad", thinking: "is thinking" };

// ---------- Buddy art (test version 5.3, art pack v2) ----------
// The real pictures are drawn by buddy-player.js on one <canvas>, so the cap, glasses and tie move with the head:
//   art/still/<animal>-<face>.webp   one picture (480 x 430)
//   art/sheet/<animal>-<face>.webp   36 frames of movement (3 seconds, 12 a second)
//   art/wear/cap.webp, glasses.webp, tie.webp   placed on every frame by buddy-motion.js
// <animal> = dog, red-panda or penguin. If a picture can't be shown, the drawing below is used instead, so the app always works.
// The faces that exist for every animal. A future sad or thinking picture is switched on by adding "sad" or "thinking" here
// (it also needs its places in buddy-motion.js).
const ART_FACES = ["neutral", "warm", "calm", "dependable", "expressive", "sensitive"];
let ART_BASE = "art/";    // the art folder, next to index.html. null = always the drawing
let ART_DATA = null;      // the one-file phone version puts its pictures here (path like "still/dog-warm.webp" -> data: address)
const ART_WEAR = { glasses: "glasses", hat: "cap", "bow tie": "tie" };   // saved accessory name -> picture in art/wear/
// From art/CREDITS.txt. TO CHECK: Fillia's credit name isn't confirmed yet.
const ART_CREDIT = "Dog drawn by Felicia. Cap drawn by Fillia. Made with Claude's help: the red panda, the penguin, the extra faces, " +
  "the movement, and the glasses and tie (redrawn from Fillia's designs).";
const artFailed = new Set();    // pictures that didn't load: the drawing is used instead of them from now on
const artPlayers = new Set();   // Buddies drawn by the player ({canvas, player}); each is stopped when its picture leaves the screen

// True when the real art can be shown: an art folder (or pictures inside the file) and both player files.
function artOn() {
  return !!(ART_BASE || ART_DATA) && typeof createBuddy === "function" && typeof BUDDY_MOTION === "object" && BUDDY_MOTION !== null;
}
// Which face goes with a mood. happy = the personality's own face (a Warm dog = dog-warm);
// sad = the sensitive face (6), thinking = neutral, until sad or thinking pictures exist (see ART_FACES).
function artFace(look, mood) {
  if (ART_FACES.includes(mood)) return mood;
  if (mood === "happy") return look.personality.toLowerCase();
  if (mood === "sad") return "sensitive";   // 6: the shy face for "Not yet" (exists for all three animals); thinking = neutral
  return "neutral";
}
function reducedMotion() { return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
// What the player should draw, or null for the drawing. Movement only when the phone allows motion, and never for
// small pictures (80 px or less, like the one on More): those use the still picture. So does a one-file version without the sheets.
function artPlan(look, mood, size) {
  const face = artFace(look, mood), animal = look.animal.replace(" ", "-");
  if (!artOn() || !ART_FACES.includes(face) || !BUDDY_MOTION[animal] || !BUDDY_MOTION[animal][face]) return null;
  const sheet = "sheet/" + animal + "-" + face + ".webp";
  const still = (size || 120) <= 80 || reducedMotion() || (!!ART_DATA && !ART_DATA[sheet]);
  const wear = EXTRAS.filter(x => look.extras.includes(x)).map(x => ART_WEAR[x]);
  const files = [still ? "still/" + animal + "-" + face + ".webp" : sheet].concat(wear.map(w => "wear/" + w + ".webp"));
  const urls = files.map(f => ART_DATA ? ART_DATA[f] : ART_BASE + f);
  if (urls.some(u => !u || artFailed.has(u))) return null;    // missing from the one-file version, or failed before: the drawing
  return { animal: animal, face: face, still: still, wear: wear, files: files, urls: urls };
}
// Stop a Buddy as soon as its picture is no longer on the screen (a new screen replaces the old one),
// so old moving pictures don't keep using the battery.
let artWatch = null;
function watchArt() {
  if (artWatch || typeof MutationObserver !== "function") return;
  artWatch = new MutationObserver(() => artPlayers.forEach(x => { if (!x.canvas.isConnected) { x.player.destroy(); artPlayers.delete(x); } }));
  artWatch.observe(document.documentElement, { childList: true, subtree: true });
}

// The drawing (used when there is no picture). Every animal uses the same head, so the same accessories fit all of them.
// With the art: one <canvas>, drawn by buddy-player.js with the accessories on it (nothing is loaded ahead).
function picture(look, mood, size) {
  const color = { dog: "#d79a5b", penguin: "#34495e", "red panda": "#c4552d" }[look.animal];
  const behind = {
    dog: '<ellipse cx="38" cy="92" rx="20" ry="44" fill="#8a5a33"/><ellipse cx="162" cy="92" rx="20" ry="44" fill="#8a5a33"/>',
    penguin: '<ellipse cx="36" cy="122" rx="12" ry="32" fill="#243342" transform="rotate(25 36 122)"/><ellipse cx="164" cy="122" rx="12" ry="32" fill="#243342" transform="rotate(-25 164 122)"/>',
    "red panda": '<path d="M44 78 L38 26 L86 44 Z" fill="#fbe7c8"/><path d="M156 78 L162 26 L114 44 Z" fill="#fbe7c8"/><path d="M52 68 L48 38 L76 50 Z" fill="#5a2415"/><path d="M148 68 L152 38 L124 50 Z" fill="#5a2415"/>'
  }[look.animal];
  const face = {
    dog: '<ellipse cx="100" cy="126" rx="34" ry="28" fill="#fbe7c8"/><ellipse cx="100" cy="112" rx="11" ry="8" fill="#2b2118"/>',
    penguin: '<ellipse cx="100" cy="104" rx="46" ry="46" fill="#ffffff"/><path d="M86 108 H114 L100 124 Z" fill="#f2a516"/>',
    "red panda": '<ellipse cx="72" cy="64" rx="13" ry="7" fill="#fbe7c8"/><ellipse cx="128" cy="64" rx="13" ry="7" fill="#fbe7c8"/>' +
      '<ellipse cx="54" cy="114" rx="14" ry="13" fill="#fbe7c8"/><ellipse cx="146" cy="114" rx="14" ry="13" fill="#fbe7c8"/>' +
      '<path d="M70 94 Q66 116 78 134 L86 128 Q78 112 82 94 Z M130 94 Q134 116 122 134 L114 128 Q122 112 118 94 Z" fill="#7a2f1a"/>' +
      '<ellipse cx="100" cy="130" rx="27" ry="23" fill="#fbe7c8"/><ellipse cx="100" cy="116" rx="10" ry="7" fill="#2b2118"/>'
  }[look.animal];
  const mouth = { happy: "M82 134 Q100 150 118 134", sad: "M84 144 Q100 130 116 144", thinking: "M88 139 H112" }[mood];
  const has = x => look.extras.includes(x);
  const glasses = '<g class="wear-glasses" fill="none" stroke="#2F45C8" stroke-width="5"><circle cx="76" cy="86" r="17"/><circle cx="124" cy="86" r="17"/><path d="M93 86 H107"/></g>';
  // 5.3: a cap and a tie, to match the art (their saved names are still "hat" and "bow tie", see EXTRAS)
  const hat = '<g class="wear-cap"><path d="M56 52 C56 26 74 14 100 14 C126 14 144 26 144 52 Z" fill="#1B1F2A"/><path d="M100 16 V50" stroke="#3a4152" stroke-width="2"/>' +
    '<circle cx="100" cy="15" r="4" fill="#f2c230"/><path d="M52 52 Q100 40 148 52 Q100 66 52 52 Z" fill="#f2c230"/></g>';
  const tie = '<g class="wear-tie"><path d="M92 151 H108 L104 162 H96 Z" fill="#8c1228"/><path d="M96 162 H104 L110 177 L100 185 L90 177 Z" fill="#c01f3a"/></g>';
  const label = look.name + " the " + look.animal + " " + (MOOD_WORDS[mood] || "looks " + mood);
  const box = document.createElement("div");
  box.className = "art";
  // Only fixed drawings go in here, never anything the student typed (the name only goes in through setAttribute).
  const drawing = () => {
    box.removeAttribute("style");
    box.innerHTML = '<svg viewBox="0 0 200 185" role="img" width="' + (size || 120) + '">' + behind + '<circle cx="100" cy="96" r="62" fill="' + color + '"/>' + face +
      '<circle cx="76" cy="86" r="8" fill="#2b2118"/><circle cx="124" cy="86" r="8" fill="#2b2118"/>' +
      '<path d="' + mouth + '" fill="none" stroke="#2b2118" stroke-width="4" stroke-linecap="round"/>' +
      (has("glasses") ? glasses : "") + (has("hat") ? hat : "") + (has("bow tie") ? tie : "") + '</svg>';
    box.firstChild.setAttribute("aria-label", label);
  };
  const plan = artPlan(look, mood, size);
  if (!plan) { drawing(); return box; }
  // The picture: one canvas that carries what a screen reader says. Room above the head only when the cap is worn.
  // Its size is the player's own (400 x 359, plus 120 above for the cap, times 2), set now so nothing jumps when it loads.
  const w = size || 120, headroom = plan.wear.includes("cap");
  const canvas = document.createElement("canvas");
  canvas.width = 800; canvas.height = headroom ? 958 : 718;
  canvas.style.cssText = "display:block;width:" + w + "px;height:auto";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", label);
  canvas.dataset.art = plan.files.join(" ");   // which pictures it shows (for checks; never anything the student typed)
  box.style.cssText = "width:" + w + "px";
  box.append(canvas);
  const entry = { canvas: canvas, player: null };
  entry.player = createBuddy(canvas, {
    animal: plan.animal, face: plan.face, wear: plan.wear, still: plan.still, headroom: headroom,
    base: ART_BASE || "", files: ART_DATA || undefined,
    onerror: e => {   // a picture is missing or broken: remember which, and show the drawing instead
      const msg = String((e && e.message) || ""), url = msg.indexOf("Could not load ") === 0 ? msg.slice(15) : null;
      (url && plan.urls.includes(url) ? [url] : plan.urls).forEach(u => artFailed.add(u));
      entry.player.destroy(); artPlayers.delete(entry); drawing();
    }
  });
  artPlayers.add(entry);
  watchArt();
  return box;
}
