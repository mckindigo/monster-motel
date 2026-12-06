(() => {
  "use strict";

  const SAVE_KEY = "monster-motel-v1";
  const TICK = 250;
  const OFFLINE_CAP = 3 * 60 * 60 * 1000;
  const OFFLINE_POPUP_MIN = 8000;
  const MAX_QUEUE = 4;
  const DAY_MS = 40000;
  const PAY_BASE = 8;
  const MAX_REVIEWS = 40;

  const SPECIES = {
    goblin:   { id: "goblin",   name: "Goblin Traveler", pay: 1.00, stay: 10000, rarity: 0,   weight: 8, quirk: null,        need: "",                 color: "#62b844" },
    mothman:  { id: "mothman",  name: "Mothman Drifter", pay: 1.15, stay: 11000, rarity: 0,   weight: 6, quirk: null,        need: "",                 color: "#6a4a8a" },
    slime:    { id: "slime",    name: "Slime",           pay: 1.35, stay: 12000, rarity: 0,   weight: 6, quirk: "goo",       need: "Leaves goo",       color: "#5ee0a0" },
    ghost:    { id: "ghost",    name: "Ghost",           pay: 1.60, stay: 14000, rarity: 2.0, weight: 4, quirk: "scare",     need: "Scares neighbors", color: "#c8e0ff" },
    vampire:  { id: "vampire",  name: "Vampire",         pay: 1.90, stay: 14000, rarity: 2.2, weight: 3.4, quirk: "windowless", need: "Needs no windows", color: "#8a1a2a" },
    werewolf: { id: "werewolf", name: "Werewolf",        pay: 1.80, stay: 13000, rarity: 2.5, weight: 3.2, quirk: "loud",    need: "Loud at night",    color: "#8a5a32" },
    yeti:     { id: "yeti",     name: "Yeti",            pay: 2.20, stay: 15000, rarity: 2.7, weight: 2.8, quirk: "ac",      need: "Needs A/C",        color: "#e8f0f8" },
    witch:    { id: "witch",    name: "Witch",           pay: 2.60, stay: 16000, rarity: 3.2, weight: 2.2, quirk: null,      need: "",                 color: "#6a3aa0" },
    dragon:   { id: "dragon",   name: "Wyrmling",        pay: 4.00, stay: 18000, rarity: 3.6, weight: 1.4, quirk: "deluxe",  need: "Wants a fancy room", color: "#e05a2a" },
    kraken:   { id: "kraken",   name: "Kraken",          pay: 5.00, stay: 20000, rarity: 4.0, weight: 1.0, quirk: "swamp",   need: "Wants a swamp suite", color: "#1a6a6a" },
    lich:     { id: "lich",     name: "Ancient Lich",    pay: 8.00, stay: 22000, rarity: 4.5, weight: 0.7, quirk: "crypt",   need: "Wants the crypt",  color: "#c8b06a" }
  };

  const NAMES = {
    goblin:   ["Grimble", "Snik", "Nubbin", "Grot", "Wazzle", "Pipz", "Dreg", "Mossbag"],
    mothman:  ["Velour", "Lumen", "Duskwing", "Mothra Jr", "Lampy", "Noct"],
    slime:    ["Blorbo", "Gloo", "Pudding", "Drip", "Wobble", "Sploot", "Gel", "Jelly"],
    ghost:    ["Pearl", "Wisp", "Agnes", "Hollow", "Maude", "Chill", "Boooo"],
    vampire:  ["Countess Vex", "Lord Dusk", "Natalia", "Igor Jr", "Carmilla", "Vesper"],
    werewolf: ["Luna", "Grimm", "Howell", "Fang", "Rita", "Barkley"],
    yeti:     ["Flurry", "Nanuq", "Shag", "Avalanche", "Puff", "Tundra"],
    witch:    ["Hecate", "Brim", "Nettle", "Mags", "Hexa", "Willow"],
    dragon:   ["Cinder", "Pufflet", "Scorch", "Nibbles", "Ember", "Gilt"],
    kraken:   ["Inky", "Maelstrom", "Suction", "Brine", "Lurky"],
    lich:     ["Ossian", "Gravemind", "Phyl", "Bones", "The Unpaid"]
  };

  const WINGS = {
    main:    { id: "main",    name: "Roadside Row",   cost: 0,    rooms: 0, mult: 1.00, blurb: "Peeling paint and personality." },
    swamp:   { id: "swamp",   name: "Swamp Suites",   cost: 400,  rooms: 2, mult: 1.15, blurb: "Sticky luxury. Slimes adore it, and a kraken might drop by." },
    crypt:   { id: "crypt",   name: "Crypt Floor",    cost: 1100, rooms: 2, mult: 1.25, blurb: "No windows, no sunshine, no complaints from the undead." },
    haunted: { id: "haunted", name: "Haunted Annex",  cost: 1800, rooms: 2, mult: 1.20, blurb: "Ghosts feel at home and stop scaring the neighbors." },
    frozen:  { id: "frozen",  name: "Frozen Wing",    cost: 2400, rooms: 2, mult: 1.30, blurb: "The A/C is the architecture. Yetis pack extra snow." }
  };

  const STAFF = {
    maid:    { id: "maid",    name: "Ghost Maid",      max: 3, costs: [180, 450, 1100], interval: [4500, 2600, 1400], blurb: "Automatically cleans dirty rooms. Higher levels work faster." },
    bellhop: { id: "bellhop", name: "Zombie Bellhop",  max: 3, costs: [300, 750, 1800], interval: [5000, 3000, 1600], blurb: "Checks waiting guests into the best open room." },
    manager: { id: "manager", name: "Witch Manager",   max: 2, costs: [500, 1400],      interval: [],                 blurb: "More arrivals, and reviews come out a little kinder." }
  };

  const QUIRK_GOOD = {
    windowless: ["Finally, a room that understands me. Five coffins out of five.", "I hung my cape in true darkness. Divine."],
    ac:         ["Crisp. I could see my breath. Perfection.", "Cold enough to keep a snowman employed. I will return."],
    deluxe:     ["Gold fixtures! I almost felt like a respectable dragon.", "This is a lair, not a room. I approve."],
    swamp:      ["The carpet squelched in B-flat. Chef's kiss.", "Smells like home, if home is a haunted bog."],
    crypt:      ["The sarcophagus was firm but fair. I slept like the dead."],
    goo:        ["Very absorbent towels. I left a little souvenir.", "They did not scream at the slime trail. Professionals."],
    scare:      ["I walked through the walls anyway, but the vibes were chef's kiss."],
    loud:       ["They let me rehearse my howl. The moon would be proud."],
    ok:         ["Bed was lumpy. I also stole a lamp. Four stars.", "The ice machine growled at me. Kindred spirit.", "Parking was haunted. Convenient."]
  };
  const QUIRK_BAD = {
    windowless: ["The sunrise was a personal attack. Do better.", "A skylight? In this economy? I hissed the whole stay."],
    ac:         ["I sweated through three snowmen. Unacceptable.", "It was so warm my icicles filed a complaint."],
    deluxe:     ["I asked for a lair and got a closet. My hoard is insulted."],
    swamp:      ["Too dry. I had to bring my own puddle. Rude."],
    crypt:      ["I could still hear the living. Very off-brand for a crypt stay."],
    loud:       ["They asked me to keep it down. I am a werewolf, not a librarian."],
    scare:      ["Someone hung a dreamcatcher. I nearly had a living moment."]
  };
  const GENERIC_OK = [
    "The vending machine ate a finger. I have more.",
    "Pillows: acceptable. Closet: suspiciously coffin-shaped. Love it.",
    "Front desk was a skull. Very on theme.",
    "I would stay again, assuming I am still corporeal."
  ];
  const WAIT_LINES = [
    "I waited in the lot. The moths were better company.",
    "Checked out of the parking lot instead. Not a compliment."
  ];
  const SCARE_LINES = ["Something walked through my wall and borrowed my spleen.", "The ghost next door held a seance during my nap."];
  const LOUD_LINES = ["The howling started a drum circle I did not RSVP to.", "I thought it was a storm. It was the neighbor."];

  const MAIN_ROOM_COSTS = [0, 0, 0, 40, 110, 250, 520];
  const FEATURE_COST = { ac: 70, blackout: 55, soundproof: 90 };

  // ---------- helpers ----------
  const $ = (id) => document.getElementById(id);
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const uid = () => Math.random().toString(36).slice(2, 9);

  function fmt(n) {
    n = Math.floor(n + 1e-9);
    const sign = n < 0 ? "-" : "";
    n = Math.abs(n);
    if (n < 10000) return sign + "$" + n.toLocaleString("en-US");
    if (n < 1e6) return sign + "$" + (n / 1e3).toFixed(n < 100000 ? 1 : 0) + "k";
    return sign + "$" + (n / 1e6).toFixed(2) + "M";
  }

  function fmtTime(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (h && m) return h + "h " + m + "m";
    if (h) return h + " hour" + (h === 1 ? "" : "s");
    if (m) return m + " minute" + (m === 1 ? "" : "s");
    return s + " seconds";
  }

  function isNight(state) {
    return (state.clock % (DAY_MS * 2)) >= DAY_MS;
  }

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (k === "class") el.className = v;
        else if (k === "html") el.innerHTML = v;
        else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
        else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
        else if (v === false || v == null) continue;
        else el.setAttribute(k, String(v));
      }
    }
    for (const c of kids.flat()) {
      if (c == null || c === false) continue;
      el.append(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return el;
  }

  // ---------- art ----------
  function svg(inner) {
    return `<svg viewBox="0 0 64 64" class="art" aria-hidden="true">${inner}</svg>`;
  }

  const ART = {
    goblin: svg(`
      <ellipse cx="12" cy="30" rx="8" ry="13" fill="#4a9a32"/>
      <ellipse cx="52" cy="30" rx="8" ry="13" fill="#4a9a32"/>
      <ellipse cx="32" cy="36" rx="18" ry="20" fill="#62b844"/>
      <ellipse cx="25" cy="33" rx="5" ry="6.2" fill="#fff"/>
      <ellipse cx="39" cy="33" rx="5" ry="6.2" fill="#fff"/>
      <circle cx="26" cy="34" r="2.4" fill="#1a1020"/>
      <circle cx="40" cy="34" r="2.4" fill="#1a1020"/>
      <path d="M24 43 Q32 50 40 43" stroke="#1a1020" fill="none" stroke-width="2" stroke-linecap="round"/>
      <path d="M30 44 L32 50 L34 44" fill="#f4e6c8"/>`),
    mothman: svg(`
      <path d="M8 36 Q6 12 24 22 Q32 8 40 22 Q58 12 56 36 Q46 28 32 34 Q18 28 8 36" fill="#4a2a6e"/>
      <ellipse cx="32" cy="38" rx="12" ry="16" fill="#2a1848"/>
      <circle cx="27" cy="36" r="5" fill="#ff4e4e"/>
      <circle cx="37" cy="36" r="5" fill="#ff4e4e"/>
      <circle cx="27" cy="36" r="2" fill="#1a1020"/>
      <circle cx="37" cy="36" r="2" fill="#1a1020"/>
      <ellipse cx="32" cy="48" rx="4" ry="2" fill="#1a1020"/>`),
    slime: svg(`
      <path d="M10 40 Q12 16 32 14 Q54 16 54 42 Q50 56 32 56 Q14 56 10 40" fill="#5ee0a0"/>
      <path d="M20 22 Q32 16 42 24" fill="#8af0c0"/>
      <ellipse cx="25" cy="34" rx="5.5" ry="7" fill="#fff"/>
      <ellipse cx="39" cy="34" rx="5.5" ry="7" fill="#fff"/>
      <circle cx="26" cy="36" r="2.6" fill="#1a1020"/>
      <circle cx="40" cy="36" r="2.6" fill="#1a1020"/>
      <ellipse cx="20" cy="42" rx="4" ry="2.4" fill="#ff9ab8" opacity="0.8"/>
      <ellipse cx="44" cy="42" rx="4" ry="2.4" fill="#ff9ab8" opacity="0.8"/>
      <path d="M26 46 Q32 51 38 46" stroke="#1a1020" fill="none" stroke-width="1.8" stroke-linecap="round"/>`),
    ghost: svg(`
      <path d="M18 30 Q18 12 32 12 Q46 12 46 30 L46 52 L40 46 L32 52 L24 46 L18 52 Z" fill="#d8ecff" opacity="0.9"/>
      <ellipse cx="26" cy="30" rx="3.2" ry="5" fill="#1a1020"/>
      <ellipse cx="38" cy="30" rx="3.2" ry="5" fill="#1a1020"/>
      <ellipse cx="32" cy="40" rx="4" ry="3" fill="#1a1020" opacity="0.35"/>`),
    vampire: svg(`
      <path d="M14 56 L20 28 L32 40 L44 28 L50 56 Z" fill="#4a1020"/>
      <ellipse cx="32" cy="28" rx="14" ry="16" fill="#f0d8d0"/>
      <path d="M18 20 Q32 8 46 20 L44 28 L20 28 Z" fill="#1a1020"/>
      <ellipse cx="26" cy="28" rx="3" ry="3.4" fill="#fff"/>
      <ellipse cx="38" cy="28" rx="3" ry="3.4" fill="#fff"/>
      <circle cx="26" cy="29" r="1.6" fill="#8a1020"/>
      <circle cx="38" cy="29" r="1.6" fill="#8a1020"/>
      <path d="M28 38 L30 43 L32 38 L34 43 L36 38" fill="#f4e6c8" stroke="#1a1020" stroke-width="0.6"/>
      <path d="M26 36 Q32 40 38 36" stroke="#1a1020" fill="none" stroke-width="1.4"/>`),
    werewolf: svg(`
      <ellipse cx="32" cy="40" rx="16" ry="18" fill="#8a5a32"/>
      <path d="M14 22 L20 32 L12 34 Z" fill="#6a4020"/>
      <path d="M50 22 L44 32 L52 34 Z" fill="#6a4020"/>
      <ellipse cx="32" cy="36" rx="11" ry="10" fill="#a07048"/>
      <ellipse cx="32" cy="42" rx="7" ry="6" fill="#b88860"/>
      <circle cx="26" cy="34" r="2.4" fill="#1a1020"/>
      <circle cx="38" cy="34" r="2.4" fill="#1a1020"/>
      <ellipse cx="32" cy="40" rx="2" ry="1.4" fill="#1a1020"/>
      <path d="M26 46 Q32 50 38 46" stroke="#1a1020" fill="none" stroke-width="1.6"/>`),
    yeti: svg(`
      <ellipse cx="32" cy="38" rx="20" ry="20" fill="#eef4fa"/>
      <ellipse cx="18" cy="22" rx="7" ry="8" fill="#eef4fa"/>
      <ellipse cx="46" cy="22" rx="7" ry="8" fill="#eef4fa"/>
      <circle cx="25" cy="36" r="3.2" fill="#1a1020"/>
      <circle cx="39" cy="36" r="3.2" fill="#1a1020"/>
      <ellipse cx="32" cy="44" rx="5" ry="3.4" fill="#f2a0b4"/>
      <path d="M26 46 Q32 50 38 46" stroke="#1a1020" fill="none" stroke-width="1.6" stroke-linecap="round"/>`),
    witch: svg(`
      <path d="M32 6 L54 30 L10 30 Z" fill="#2a1040"/>
      <ellipse cx="32" cy="30" rx="20" ry="5" fill="#1a0828"/>
      <ellipse cx="32" cy="40" rx="14" ry="15" fill="#8ecf6a"/>
      <circle cx="26" cy="38" r="2.2" fill="#1a1020"/>
      <circle cx="38" cy="38" r="2.2" fill="#1a1020"/>
      <circle cx="42" cy="44" r="1.6" fill="#4a8a30"/>
      <path d="M26 46 Q32 50 38 46" stroke="#1a1020" fill="none" stroke-width="1.6"/>
      <path d="M8 50 Q20 40 24 50 Q20 56 8 50" fill="#6a3aa0"/>`),
    dragon: svg(`
      <path d="M10 40 Q8 22 22 28 L32 22 L48 28 Q58 18 56 36 Q60 50 44 50 L20 50 Q8 50 10 40" fill="#e05a2a"/>
      <path d="M44 24 L58 16 L50 28" fill="#c04020"/>
      <path d="M16 34 L8 20 L20 30" fill="#c04020"/>
      <circle cx="36" cy="34" r="2.4" fill="#ffd56a"/>
      <path d="M30 40 L36 44 L44 40" stroke="#1a1020" fill="none" stroke-width="1.6"/>
      <path d="M48 36 Q56 30 58 38" stroke="#ffd56a" fill="none" stroke-width="2"/>`),
    kraken: svg(`
      <ellipse cx="32" cy="28" rx="18" ry="16" fill="#1a8a86"/>
      <path d="M16 38 Q12 56 8 58" stroke="#1a8a86" fill="none" stroke-width="5" stroke-linecap="round"/>
      <path d="M24 40 Q22 58 18 60" stroke="#15706c" fill="none" stroke-width="5" stroke-linecap="round"/>
      <path d="M32 42 Q34 60 32 62" stroke="#1a8a86" fill="none" stroke-width="5" stroke-linecap="round"/>
      <path d="M40 40 Q44 58 48 60" stroke="#15706c" fill="none" stroke-width="5" stroke-linecap="round"/>
      <path d="M48 38 Q54 56 58 56" stroke="#1a8a86" fill="none" stroke-width="5" stroke-linecap="round"/>
      <circle cx="24" cy="26" r="4" fill="#ffd56a"/>
      <circle cx="40" cy="26" r="4" fill="#ffd56a"/>
      <circle cx="24" cy="27" r="2" fill="#1a1020"/>
      <circle cx="40" cy="27" r="2" fill="#1a1020"/>`),
    lich: svg(`
      <path d="M22 18 L32 6 L42 18" fill="#c8b06a"/>
      <ellipse cx="32" cy="34" rx="14" ry="16" fill="#e8e0d0"/>
      <ellipse cx="32" cy="52" rx="16" ry="10" fill="#3a2060"/>
      <circle cx="26" cy="32" r="3" fill="#3affe0"/>
      <circle cx="38" cy="32" r="3" fill="#3affe0"/>
      <path d="M24 24 L28 22 M36 22 L40 24" stroke="#1a1020" stroke-width="1.6"/>
      <path d="M26 42 Q32 40 38 42" stroke="#1a1020" fill="none" stroke-width="1.6"/>
      <path d="M20 16 Q32 10 44 16" fill="none" stroke="#c8b06a" stroke-width="3"/>`)
  };

  // ---------- audio ----------
  let audioCtx = null;
  function getCtx() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }
  function unlockAudio() {
    try { getCtx(); } catch (_) {}
  }
  function tone(freq, dur, type, gain, slide) {
    if (!state || state.muted) return;
    try {
      const ctx = getCtx();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slide) o.frequency.linearRampToValueAtTime(slide, ctx.currentTime + dur);
      g.gain.setValueAtTime(gain || 0.06, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      o.connect(g).connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + dur + 0.02);
    } catch (_) {}
  }
  function sfx(name) {
    if (!state || state.muted || autoPlaying) return;
    if (name === "tap") tone(420, 0.05, "triangle", 0.03);
    if (name === "clean") { tone(240, 0.08, "sine", 0.05, 520); setTimeout(() => tone(640, 0.07, "sine", 0.04), 50); }
    if (name === "checkin") { tone(880, 0.09, "sine", 0.06); setTimeout(() => tone(1320, 0.12, "sine", 0.05), 80); }
    if (name === "cash") tone(1240, 0.08, "square", 0.03);
    if (name === "good") { tone(523, 0.1, "sine", 0.05); setTimeout(() => tone(659, 0.1, "sine", 0.05), 90); setTimeout(() => tone(784, 0.16, "sine", 0.05), 180); }
    if (name === "bad") { tone(247, 0.16, "triangle", 0.05); setTimeout(() => tone(196, 0.2, "triangle", 0.05), 120); }
    if (name === "buy") { tone(392, 0.08, "sine", 0.05); setTimeout(() => tone(523, 0.08, "sine", 0.05), 70); setTimeout(() => tone(784, 0.16, "sine", 0.06), 150); }
    if (name === "open") { tone(330, 0.12, "sine", 0.05, 660); }
  }

  // ---------- state ----------
  let state = null;
  let selectedId = null;
  let openSheet = null;
  let lastRender = 0;
  let running = false;
  let pendingAway = null;
  let started = false;
  let toastTimer = 0;
  let autoPlaying = false;

  function newRoom(wing, index, extras) {
    const room = {
      id: "r" + uid(),
      wing,
      index,
      level: 1,
      dirty: true,
      goo: false,
      guest: null,
      upgrades: { ac: false, blackout: false, soundproof: false },
      nuisance: { scare: false, loud: false }
    };
    if (wing === "crypt") room.upgrades.blackout = true;
    if (wing === "frozen") room.upgrades.ac = true;
    if (extras) Object.assign(room, extras);
    return room;
  }

  function newGame() {
    const rooms = [newRoom("main", 1), newRoom("main", 2), newRoom("main", 3)];
    rooms[0].dirty = false;
    return {
      version: 1,
      cash: 25,
      lifetime: 0,
      prestige: 0,
      prestigeMult: 1,
      stars: 2.0,
      peakStars: 2.0,
      reviews: [],
      rooms,
      wings: { main: true, swamp: false, crypt: false, haunted: false, frozen: false },
      staff: { maid: 0, bellhop: 0, manager: 0 },
      queue: [],
      time: 0,
      clock: DAY_MS,
      lastTick: Date.now(),
      arriveIn: 600,
      maidCd: 0,
      bellCd: 0,
      muted: false,
      flags: { tutClean: false, tutCheck: false, firstReview: false },
      stats: { served: 0, walked: 0 },
      toast: null
    };
  }

  function migrate(raw) {
    const base = newGame();
    if (!raw || typeof raw !== "object") return base;
    const s = Object.assign(base, raw);
    s.staff = Object.assign(base.staff, raw.staff || {});
    s.wings = Object.assign({ main: true, swamp: false, crypt: false, haunted: false, frozen: false }, raw.wings || {});
    s.flags = Object.assign(base.flags, raw.flags || {});
    s.stats = Object.assign(base.stats, raw.stats || {});
    s.reviews = Array.isArray(raw.reviews) ? raw.reviews : [];
    s.queue = Array.isArray(raw.queue) ? raw.queue : [];
    s.rooms = Array.isArray(raw.rooms) && raw.rooms.length ? raw.rooms : base.rooms;
    s.prestigeMult = Math.pow(1.25, s.prestige || 0);
    return s;
  }

  function persist() {
    if (!state) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function save() {
    if (!state || window._qaSkipSave) return;
    state.lastTick = Date.now();
    persist();
  }

  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      return migrate(JSON.parse(raw));
    } catch (_) {
      return null;
    }
  }

  function addCash(s, n) {
    if (n <= 0) return;
    s.cash += n;
    s.lifetime += n;
  }

  function spend(s, n) {
    if (s.cash < n) return false;
    s.cash -= n;
    return true;
  }

  function nextMainRoomCost(s) {
    const n = s.rooms.filter((r) => r.wing === "main").length;
    if (n >= 6) return null;
    return MAIN_ROOM_COSTS[n];
  }

  function upgradeCost(room) {
    return Math.round(30 * Math.pow(2.15, room.level - 1));
  }

  function featureLabel(key) {
    return key === "ac" ? "A/C" : key === "blackout" ? "Blackout" : "Soundproof";
  }

  function roomReady(room) {
    return room && !room.guest && !room.dirty && !room.goo;
  }

  function quirkMet(room, guest) {
    const q = SPECIES[guest.type].quirk;
    if (!q || q === "goo") return true;
    if (q === "scare") return room.wing === "haunted";
    if (q === "loud") return room.upgrades.soundproof;
    if (q === "windowless") return room.upgrades.blackout || room.wing === "crypt";
    if (q === "ac") return room.upgrades.ac || room.wing === "frozen";
    if (q === "deluxe") return room.level >= 3;
    if (q === "swamp") return room.wing === "swamp";
    if (q === "crypt") return room.wing === "crypt";
    return true;
  }

  function makeGuest(type) {
    const sp = SPECIES[type];
    return {
      id: "g" + uid(),
      type,
      name: pick(NAMES[type]),
      patience: 42000,
      left: sp.stay,
      arrivedAt: 0,
      quick: false,
      met: false
    };
  }

  function pickSpecies(s) {
    const night = isNight(s);
    const pool = Object.values(SPECIES).filter((sp) => s.peakStars + 0.01 >= sp.rarity);
    const weights = pool.map((sp) => {
      let w = sp.weight;
      if (night && sp.id === "werewolf") w *= 1.6;
      if (night && sp.id === "vampire") w *= 1.3;
      if (!night && (sp.id === "werewolf" || sp.id === "vampire")) w *= 0.7;
      return w;
    });
    let total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) return pool[i].id;
    }
    return pool[0].id;
  }

  function nextArrival(s) {
    const busy = s.queue.length;
    const empty = s.rooms.some(roomReady);
    let t = 5500;
    if (empty && busy === 0) t = 2000;
    else if (busy === 0) t = 3500;
    else if (busy >= 3) t = 8500;
    t /= 1 + 0.2 * s.staff.manager;
    t /= 1 + 0.04 * Math.max(0, s.stars - 2);
    t *= 0.85 + Math.random() * 0.3;
    return t;
  }

  function tryArrive(s) {
    if (s.queue.length >= MAX_QUEUE) return;
    const g = makeGuest(pickSpecies(s));
    g.arrivedAt = s.time;
    s.queue.push(g);
  }

  function recalcStars(s) {
    const rec = s.reviews.slice(-20);
    if (!rec.length) return;
    const avg = rec.reduce((a, r) => a + r.stars, 0) / rec.length;
    s.stars = Math.round(avg * 10) / 10;
    s.peakStars = Math.max(s.peakStars, s.stars);
  }

  function pushReview(s, review) {
    s.reviews.unshift(review);
    if (s.reviews.length > MAX_REVIEWS) s.reviews.length = MAX_REVIEWS;
    recalcStars(s);
    s.toast = review;
    toastTimer = 3500;
  }

  function calcPay(s, room, g) {
    const sp = SPECIES[g.type];
    const wingBonus = WINGS[room.wing].mult;
    const quirk = quirkMet(room, g) ? 1 : 0.45;
    const starBonus = 0.85 + 0.05 * s.stars;
    const tip = g.quick ? 1.08 : 1;
    return Math.max(1, Math.round(PAY_BASE * sp.pay * room.level * wingBonus * s.prestigeMult * starBonus * quirk * tip));
  }

  function makeReview(s, room, g) {
    const sp = SPECIES[g.type];
    let stars = 4;
    const bits = [];
    const met = quirkMet(room, g);
    g.met = met;
    if (sp.quirk && sp.quirk !== "goo" && sp.quirk !== "scare" && sp.quirk !== "loud") {
      if (met) { stars += 1; bits.push(pick(QUIRK_GOOD[sp.quirk])); }
      else { stars -= 2; bits.push(pick(QUIRK_BAD[sp.quirk])); }
    } else if (sp.quirk === "goo") {
      bits.push(pick(QUIRK_GOOD.goo));
    } else if (sp.quirk === "scare" && met) {
      bits.push(pick(QUIRK_GOOD.scare));
      stars += 1;
    } else if (sp.quirk === "loud" && met) {
      bits.push(pick(QUIRK_GOOD.loud));
      stars += 1;
    } else if (sp.quirk === "loud" && !met) {
      bits.push(pick(QUIRK_BAD.loud));
    }
    if (room.nuisance.scare && g.type !== "ghost") { stars -= 1; bits.push(pick(SCARE_LINES)); }
    if (room.nuisance.loud && g.type !== "werewolf") { stars -= 1; bits.push(pick(LOUD_LINES)); }
    if (room.level >= 3) stars += 1;
    if (s.staff.manager && Math.random() < 0.2 * s.staff.manager) stars += 1;
    stars = clamp(stars, 1, 5);
    if (!bits.length) bits.push(pick(GENERIC_OK));
    return { stars, text: bits[0], name: g.name, type: g.type, at: s.time };
  }

  function applyNuisance(s, room, g) {
    const night = isNight(s);
    if (g.type === "ghost" && room.wing !== "haunted") {
      for (const r of s.rooms) {
        if (r.id !== room.id && r.wing === room.wing && r.guest) r.nuisance.scare = true;
      }
    }
    if (g.type === "werewolf" && night && !room.upgrades.soundproof) {
      for (const r of s.rooms) {
        if (r.id !== room.id && r.guest) r.nuisance.loud = true;
      }
    }
  }

  function checkout(s, room, float) {
    const g = room.guest;
    if (!g) return 0;
    const pay = calcPay(s, room, g);
    addCash(s, pay);
    const review = makeReview(s, room, g);
    pushReview(s, review);
    if (float !== false && started && !autoPlaying) {
      floatCash(room.id, pay);
      sfx(review.stars >= 4 ? "good" : review.stars <= 2 ? "bad" : "cash");
    }
    room.guest = null;
    room.dirty = true;
    room.goo = g.type === "slime";
    room.nuisance = { scare: false, loud: false };
    s.stats.served += 1;
    return pay;
  }

  function checkIn(s, room, guest, opts) {
    if (!roomReady(room)) return false;
    const idx = s.queue.findIndex((g) => g.id === guest.id);
    if (idx < 0) return false;
    s.queue.splice(idx, 1);
    const wait = s.time - (guest.arrivedAt || s.time);
    guest.quick = wait < 8000;
    guest.left = SPECIES[guest.type].stay * (0.92 + room.level * 0.04);
    guest.met = quirkMet(room, guest);
    room.guest = guest;
    applyNuisance(s, room, guest);
    if (selectedId === guest.id) selectedId = null;
    if (opts && opts.silent) return true;
    if (started) {
      sfx("checkin");
      s.flags.tutCheck = true;
    }
    return true;
  }

  function cleanRoom(s, room, opts) {
    if (room.guest) return false;
    if (room.goo) {
      room.goo = false;
      room.dirty = true;
      if (started && !(opts && opts.silent)) sfx("clean");
      return "goo";
    }
    if (room.dirty) {
      room.dirty = false;
      if (started && !(opts && opts.silent)) {
        sfx("clean");
        s.flags.tutClean = true;
        sparks(room.id);
      }
      return "clean";
    }
    return false;
  }

  function autoClean(s) {
    const dirty = s.rooms.find((r) => !r.guest && (r.dirty || r.goo));
    if (!dirty) return false;
    cleanRoom(s, dirty, { silent: true });
    return true;
  }

  function bestRoomFor(s, guest) {
    let best = null;
    let score = -Infinity;
    for (const room of s.rooms) {
      if (!roomReady(room)) continue;
      let sc = room.level * 2;
      if (quirkMet(room, guest)) sc += 10;
      else sc -= 4;
      if (sc > score) { score = sc; best = room; }
    }
    return best;
  }

  function autoCheckin(s) {
    if (!s.queue.length) return false;
    const ranked = s.queue.slice().sort((a, b) => {
      const am = bestRoomFor(s, a) && quirkMet(bestRoomFor(s, a), a) ? 1 : 0;
      const bm = bestRoomFor(s, b) && quirkMet(bestRoomFor(s, b), b) ? 1 : 0;
      return bm - am || a.patience - b.patience;
    });
    for (const g of ranked) {
      const room = bestRoomFor(s, g);
      if (room) return checkIn(s, room, g, { silent: true });
    }
    return false;
  }

  function walkOut(s, g) {
    s.stats.walked += 1;
    pushReview(s, { stars: 2, text: pick(WAIT_LINES), name: g.name, type: g.type, at: s.time });
  }

  function maidInterval(s, offline) {
    const lvl = s.staff.maid;
    if (lvl > 0) return STAFF.maid.interval[lvl - 1];
    return offline ? 90000 : Infinity;
  }
  function bellInterval(s, offline) {
    const lvl = s.staff.bellhop;
    if (lvl > 0) return STAFF.bellhop.interval[lvl - 1];
    return offline ? 80000 : Infinity;
  }

  function stepSim(s, ms, offline) {
    s.time += ms;
    s.clock += ms;

    for (const room of s.rooms) {
      if (room.guest) {
        room.guest.left -= ms;
        if (room.guest.left <= 0) checkout(s, room, !offline);
      }
    }

    s.arriveIn -= ms;
    let guard = 0;
    while (s.arriveIn <= 0 && guard++ < 200) {
      tryArrive(s);
      s.arriveIn += nextArrival(s);
    }

    for (const g of s.queue) g.patience -= ms;
    const staying = [];
    for (const g of s.queue) {
      if (g.patience <= 0) walkOut(s, g);
      else staying.push(g);
    }
    s.queue = staying;

    const mi = maidInterval(s, offline);
    if (Number.isFinite(mi)) {
      s.maidCd -= ms;
      guard = 0;
      while (s.maidCd <= 0 && guard++ < 4000) {
        if (!autoClean(s)) { s.maidCd = 0; break; }
        s.maidCd += mi;
      }
    }
    const bi = bellInterval(s, offline);
    if (Number.isFinite(bi)) {
      s.bellCd -= ms;
      guard = 0;
      while (s.bellCd <= 0 && guard++ < 4000) {
        if (!autoCheckin(s)) { s.bellCd = 0; break; }
        s.bellCd += bi;
      }
    }

    if (toastTimer > 0) {
      toastTimer -= ms;
      if (toastTimer <= 0) s.toast = null;
    }
  }

  function simulate(s, dt, opts) {
    const offline = !!(opts && opts.offline);
    let left = dt;
    const step = offline ? 1000 : TICK;
    while (left > 0) {
      const chunk = Math.min(step, left);
      stepSim(s, chunk, offline);
      left -= chunk;
    }
  }

  function applyOffline(s, now) {
    const raw = Math.max(0, now - (s.lastTick || now));
    if (raw < 250) {
      s.lastTick = now;
      return null;
    }
    const dt = Math.min(raw, OFFLINE_CAP);
    const before = s.cash;
    const served = s.stats.served;
    simulate(s, dt, { offline: true });
    s.lastTick = now;
    const earned = Math.max(0, Math.round(s.cash - before));
    if (raw < OFFLINE_POPUP_MIN || earned <= 0) return null;
    return {
      earned,
      ms: dt,
      capped: raw > OFFLINE_CAP,
      served: s.stats.served - served,
      staffed: s.staff.maid + s.staff.bellhop > 0
    };
  }

  // ---------- actions ----------
  function buyMainRoom() {
    const cost = nextMainRoomCost(state);
    if (cost == null || !spend(state, cost)) return false;
    const n = state.rooms.filter((r) => r.wing === "main").length + 1;
    state.rooms.push(newRoom("main", n));
    sfx("buy");
    save();
    render();
    return true;
  }

  function buyWing(id) {
    const w = WINGS[id];
    if (!w || state.wings[id] || !spend(state, w.cost)) return false;
    state.wings[id] = true;
    const start = state.rooms.filter((r) => r.wing === id).length;
    for (let i = 0; i < w.rooms; i++) state.rooms.push(newRoom(id, start + i + 1));
    sfx("buy");
    save();
    render();
    return true;
  }

  function buyStaff(id) {
    const def = STAFF[id];
    const lvl = state.staff[id];
    if (!def || lvl >= def.max) return false;
    const cost = def.costs[lvl];
    if (!spend(state, cost)) return false;
    state.staff[id] = lvl + 1;
    if (id === "maid") state.maidCd = Math.min(state.maidCd || 0, 400);
    if (id === "bellhop") state.bellCd = Math.min(state.bellCd || 0, 400);
    sfx("buy");
    save();
    render();
    return true;
  }

  function upgradeRoom(room) {
    if (!room || room.level >= 8) return false;
    const cost = upgradeCost(room);
    if (!spend(state, cost)) return false;
    room.level += 1;
    sfx("buy");
    save();
    render();
    return true;
  }

  function buyFeature(room, key) {
    if (!room || room.upgrades[key]) return false;
    const cost = FEATURE_COST[key];
    if (!spend(state, cost)) return false;
    room.upgrades[key] = true;
    sfx("buy");
    save();
    render();
    return true;
  }

  function canPrestige(s) {
    return s.lifetime >= 4000 && (s.rooms.length >= 7 || s.peakStars >= 3.4);
  }

  function doPrestige() {
    if (!canPrestige(state)) return false;
    const p = state.prestige + 1;
    const muted = state.muted;
    state = newGame();
    state.prestige = p;
    state.prestigeMult = Math.pow(1.25, p);
    state.muted = muted;
    state.flags.tutClean = true;
    state.flags.tutCheck = true;
    sfx("buy");
    save();
    render();
    showModal(
      "Grand reopening!",
      `<p>The old sign came down. A bigger, spookier hotel is going up.</p>
       <div class="modal-cash">${p} rebuild${p===1?"":"s"} · ${state.prestigeMult.toFixed(2)}× earnings</div>`,
      [{ label: "Open the doors", action: hideModal }]
    );
    return true;
  }

  // ---------- render ----------
  function buildStars() {
    const bg = $("stars-bg");
    bg.innerHTML = "";
    for (let i = 0; i < 36; i++) {
      const st = h("div", { class: "star" });
      st.style.left = (3 + Math.random() * 94) + "%";
      st.style.top = (6 + Math.random() * 80) + "%";
      st.style.animationDelay = (Math.random() * 3) + "s";
      st.style.opacity = String(0.4 + Math.random() * 0.6);
      bg.appendChild(st);
    }
  }

  function guestNeed(g) {
    return SPECIES[g.type].need || "No fuss";
  }

  function renderQueue() {
    const q = $("queue");
    q.innerHTML = "";
    for (const g of state.queue) {
      const chip = h("button", {
        class: "guest-chip" + (selectedId === g.id ? " selected" : ""),
        type: "button",
        "data-gid": g.id
      });
      chip.innerHTML = ART[g.type] + `<div class="gname">${g.name}</div><div class="gneed">${guestNeed(g)}</div>`;
      chip.addEventListener("click", () => {
        sfx("tap");
        selectedId = selectedId === g.id ? null : g.id;
        render();
      });
      q.appendChild(chip);
    }
  }

  function roomStatus(room) {
    if (room.guest) {
      const sec = Math.max(0, Math.ceil(room.guest.left / 1000));
      return `${room.guest.name} · ${sec}s`;
    }
    if (room.goo) return "Gooey — tap to wipe";
    if (room.dirty) return "Dirty — tap to clean";
    return "Ready";
  }

  function renderRooms() {
    const root = $("motels");
    const selected = state.queue.find((g) => g.id === selectedId);
    const order = ["main", "swamp", "crypt", "haunted", "frozen"];
    root.innerHTML = "";
    for (const wid of order) {
      const rooms = state.rooms.filter((r) => r.wing === wid);
      if (!rooms.length) continue;
      const wing = WINGS[wid];
      const wrap = h("section", { class: "wing " + wid });
      wrap.appendChild(h("div", { class: "wing-head" }, h("h3", null, wing.name), h("span", null, rooms.length + " rooms · " + wing.mult.toFixed(2) + "×")));
      const grid = h("div", { class: "rooms" });
      for (const room of rooms) {
        let cls = "room";
        if (room.guest) cls += " occupied";
        else if (room.goo) cls += " goo dirty";
        else if (room.dirty) cls += " dirty";
        else cls += " empty";
        if (selected && roomReady(room)) cls += quirkMet(room, selected) ? " match" : " badmatch";
        const card = h("button", { class: cls, type: "button", "data-rid": room.id });
        const tags = [];
        if (room.upgrades.ac || wid === "frozen") tags.push(`<span class="tag on">A/C</span>`);
        if (room.upgrades.blackout || wid === "crypt") tags.push(`<span class="tag on">Dark</span>`);
        if (room.upgrades.soundproof) tags.push(`<span class="tag on">Quiet</span>`);
        const art = room.guest ? ART[room.guest.type] : "";
        card.innerHTML = `
          <div class="room-top"><span class="room-num">${wing.name === "Roadside Row" ? "Rm" : wing.name.split(" ")[0]} ${room.index}</span><span>Lv ${room.level}</span></div>
          <div class="room-window">${art}${room.dirty && !room.guest ? '<div class="dirt"></div>' : ""}${room.goo ? '<div class="goo-drip"></div>' : ""}</div>
          <div class="room-meta"><div class="status">${roomStatus(room)}</div><div class="tags">${tags.join("")}</div></div>`;
        card.addEventListener("click", () => onRoomTap(room.id));
        grid.appendChild(card);
      }
      wrap.appendChild(grid);
      root.appendChild(wrap);
    }
  }

  function onRoomTap(id) {
    const room = state.rooms.find((r) => r.id === id);
    if (!room) return;
    if (room.guest) {
      sfx("tap");
      showRoomSheet(room);
      return;
    }
    if (room.dirty || room.goo) {
      const res = cleanRoom(state, room);
      if (res) {
        floatText(room.id, res === "goo" ? "Wiped goo" : "Cleaned!", "#3affe0");
        save();
        render();
      }
      return;
    }
    if (selectedId) {
      const g = state.queue.find((x) => x.id === selectedId);
      if (g && checkIn(state, room, g)) {
        save();
        render();
      }
      return;
    }
    if (state.queue.length) {
      const best = state.queue.slice().sort((a, b) => (quirkMet(room, b) ? 1 : 0) - (quirkMet(room, a) ? 1 : 0))[0];
      if (checkIn(state, room, best)) {
        save();
        render();
      }
      return;
    }
    sfx("tap");
    showRoomSheet(room);
  }

  function hintText() {
    if (!state.flags.tutClean && state.rooms.some((r) => r.dirty || r.goo)) return "Tap a dirty room to clean it.";
    if (!state.flags.tutCheck && state.queue.length && state.rooms.some(roomReady)) return "Tap a waiting guest, then a glowing room to check them in.";
    if (state.rooms.some((r) => r.goo)) return "A slime left goo. Tap once to wipe, again to finish cleaning.";
    if (state.queue.length && state.rooms.some(roomReady)) return "Guests are waiting. Tap a room to check one in.";
    if (state.rooms.every((r) => r.dirty || r.goo) && !state.staff.maid) return "Every room is a mess. Clean one to keep cash coming in.";
    return "";
  }

  function shopAffordable() {
    const cost = nextMainRoomCost(state);
    if (cost != null && state.cash >= cost) return true;
    for (const id of Object.keys(WINGS)) {
      if (id === "main" || state.wings[id]) continue;
      if (wingUnlocked(id) && state.cash >= WINGS[id].cost) return true;
    }
    for (const id of Object.keys(STAFF)) {
      const def = STAFF[id];
      const lvl = state.staff[id];
      if (lvl < def.max && state.cash >= def.costs[lvl]) return true;
    }
    return false;
  }

  function renderHUD() {
    const cash = $("cash");
    const next = fmt(state.cash);
    if (cash.textContent !== next) {
      cash.textContent = next;
      cash.classList.remove("pop");
      void cash.offsetWidth;
      cash.classList.add("pop");
    }
    $("stars").textContent = "★ " + state.stars.toFixed(1);
    $("daynight").textContent = isNight(state) ? "Night" : "Day";
    $("btn-mute").textContent = state.muted ? "🔇" : "🔊";
    document.body.classList.toggle("day", !isNight(state));
    const vac = $("vacancy-text");
    if (vac) vac.textContent = state.rooms.some(roomReady) ? "VACANCY" : "NO VACANCY";
    const hint = hintText();
    $("hint").textContent = hint;
    $("hint").classList.toggle("hidden", !hint);
    for (const btn of document.querySelectorAll("#dock button")) {
      const sheet = btn.getAttribute("data-sheet");
      btn.classList.toggle("pulse", (sheet === "shop" || sheet === "staff") && shopAffordable() && !openSheet);
    }
  }

  function wingUnlocked(id) {
    if (id === "swamp") return state.peakStars >= 2.2 || state.rooms.length >= 4 || state.lifetime >= 200;
    if (id === "crypt") return state.wings.swamp || state.peakStars >= 3.0 || state.lifetime >= 800;
    if (id === "haunted") return state.peakStars >= 2.7 || state.lifetime >= 600;
    if (id === "frozen") return state.peakStars >= 3.1 || state.lifetime >= 1200;
    return false;
  }

  function renderSheet() {
    if (!openSheet) {
      $("sheet").classList.add("hidden");
      return;
    }
    $("sheet").classList.remove("hidden");
    const title = { shop: "Shop", staff: "Staff", reviews: "Reviews", rebuild: "Rebuild", room: "Room" }[openSheet] || openSheet;
    $("sheet-title").textContent = title;
    const body = $("sheet-body");
    body.innerHTML = "";
    if (openSheet === "shop") renderShop(body);
    if (openSheet === "staff") renderStaff(body);
    if (openSheet === "reviews") renderReviews(body);
    if (openSheet === "rebuild") renderRebuild(body);
    if (openSheet === "room") renderRoomDetail(body);
  }

  function buyRow(parent, title, blurb, costLabel, disabled, onBuy, btnText) {
    const btn = h("button", { class: "buy-btn", type: "button", disabled: !!disabled, onclick: onBuy }, btnText || costLabel);
    parent.appendChild(
      h("div", { class: "shop-item" },
        h("div", { class: "info" }, h("h4", null, title), h("p", null, blurb)),
        btn
      )
    );
  }

  function renderShop(body) {
    const roomCost = nextMainRoomCost(state);
    if (roomCost != null) {
      buyRow(body, "New roadside room", "Add another peeling door to the row.", fmt(roomCost), state.cash < roomCost, () => buyMainRoom());
    } else {
      body.appendChild(h("div", { class: "shop-item" }, h("div", { class: "info" }, h("h4", null, "Roadside row is full"), h("p", null, "Add a wing to keep growing."))));
    }
    body.appendChild(h("h3", { style: { margin: "14px 4px 8px", fontSize: "14px", color: "#c4b5d4" } }, "Wings"));
    for (const id of ["swamp", "crypt", "haunted", "frozen"]) {
      const w = WINGS[id];
      if (state.wings[id]) {
        body.appendChild(h("div", { class: "shop-item" }, h("div", { class: "info" }, h("h4", null, w.name + " — open"), h("p", null, w.blurb))));
        continue;
      }
      if (!wingUnlocked(id)) {
        buyRow(body, w.name, "Keeps climbing with better reviews and a busier motel.", "Locked", true, () => {}, "Locked");
        continue;
      }
      buyRow(body, w.name, w.blurb + " Adds " + w.rooms + " rooms.", fmt(w.cost), state.cash < w.cost, () => buyWing(id));
    }
    body.appendChild(h("h3", { style: { margin: "14px 4px 8px", fontSize: "14px", color: "#c4b5d4" } }, "Upgrade a room"));
    body.appendChild(h("p", { style: { margin: "0 4px 8px", fontSize: "12px", color: "#c4b5d4" } }, "Tap a room anytime to upgrade it, add A/C, board the windows, or soundproof it."));
  }

  function renderStaff(body) {
    for (const id of ["maid", "bellhop", "manager"]) {
      const def = STAFF[id];
      const lvl = state.staff[id];
      const maxed = lvl >= def.max;
      const cost = maxed ? null : def.costs[lvl];
      const title = def.name + (lvl ? " · Lv " + lvl : "");
      const blurb = def.blurb + (maxed ? " Maxed out." : "");
      buyRow(body, title, blurb, maxed ? "Max" : fmt(cost), maxed || state.cash < cost, () => buyStaff(id), maxed ? "Max" : (lvl ? "Upgrade " + fmt(cost) : "Hire " + fmt(cost)));
    }
  }

  function renderReviews(body) {
    if (!state.reviews.length) {
      body.appendChild(h("p", { style: { color: "#c4b5d4" } }, "No reviews yet. Check a guest in and wait for checkout."));
      return;
    }
    body.appendChild(h("p", { style: { margin: "0 0 10px", color: "#c4b5d4" } }, "Star rating is the average of your last 20 reviews."));
    for (const r of state.reviews.slice(0, 16)) {
      body.appendChild(
        h("div", { class: "review-item" },
          h("div", { class: "review-stars" }, "★ " + r.stars),
          h("div", { class: "info" }, h("p", null, r.text), h("div", { class: "who" }, r.name + " · " + SPECIES[r.type].name))
        )
      );
    }
  }

  function renderRebuild(body) {
    const nextMult = Math.pow(1.25, state.prestige + 1);
    body.appendChild(h("p", null, "Tear down the roadside dump and reopen as a bigger, spookier hotel. You keep a permanent earnings bonus. Cash, rooms, staff, and reviews reset."));
    if (state.prestige) body.appendChild(h("p", null, "Current bonus: " + state.prestigeMult.toFixed(2) + "× from " + state.prestige + " rebuild" + (state.prestige === 1 ? "" : "s") + "."));
    const lifePct = clamp(state.lifetime / 4000, 0, 1);
    body.appendChild(h("div", null, h("p", { style: { fontSize: "12px", color: "#c4b5d4", margin: "0" } }, "Lifetime earnings " + fmt(state.lifetime) + " / $4,000"), h("div", { class: "progress" }, h("span", { style: { width: (lifePct * 100) + "%" } }))));
    body.appendChild(h("p", { style: { fontSize: "12px", color: "#c4b5d4" } }, "Also need 7 rooms or a ★ 3.4 peak rating. Peak is ★ " + state.peakStars.toFixed(1) + " · " + state.rooms.length + " rooms."));
    const ready = canPrestige(state);
    buyRow(body, "Grand reopening", "Start over with " + nextMult.toFixed(2) + "× earnings.", ready ? "Rebuild" : "Locked", !ready, () => {
      hideSheet();
      showModal(
        "Rebuild the motel?",
        "<p>This resets your motel and keeps a permanent " + nextMult.toFixed(2) + "× earnings bonus.</p>",
        [
          { label: "Keep going", action: hideModal, secondary: true },
          { label: "Rebuild", action: () => { hideModal(); doPrestige(); } }
        ]
      );
    }, ready ? "Rebuild" : "Locked");
  }

  let roomFocus = null;
  function showRoomSheet(room) {
    roomFocus = room.id;
    openSheet = "room";
    render();
  }

  function renderRoomDetail(body) {
    const room = state.rooms.find((r) => r.id === roomFocus);
    if (!room) { body.appendChild(h("p", null, "That room is gone.")); return; }
    const wing = WINGS[room.wing];
    body.appendChild(h("p", null, wing.name + " " + room.index + " · Level " + room.level + (room.guest ? " · " + room.guest.name + " is staying" : "")));
    if (room.level < 8) {
      const cost = upgradeCost(room);
      buyRow(body, "Upgrade room", "Nicer rooms pay more and attract picky guests.", fmt(cost), state.cash < cost, () => { upgradeRoom(room); renderSheet(); });
    }
    for (const key of ["blackout", "ac", "soundproof"]) {
      if (room.upgrades[key] || (key === "blackout" && room.wing === "crypt") || (key === "ac" && room.wing === "frozen")) {
        body.appendChild(h("div", { class: "shop-item" }, h("div", { class: "info" }, h("h4", null, featureLabel(key) + " installed"), h("p", null, key === "blackout" ? "Vampires will stop hissing at the sunrise." : key === "ac" ? "Yetis can see their breath again." : "Howling stays in the room."))));
        continue;
      }
      const cost = FEATURE_COST[key];
      const blurb = key === "blackout" ? "Board the windows for vampires." : key === "ac" ? "Install a rattling window unit for yetis." : "Pad the walls for werewolves.";
      buyRow(body, "Add " + featureLabel(key), blurb, fmt(cost), state.cash < cost, () => { buyFeature(room, key); renderSheet(); });
    }
  }

  let lastSig = "";

  function stateSig(s) {
    return [
      s.cash, s.stars, s.muted, selectedId, openSheet, isNight(s),
      s.queue.map((g) => g.id + ":" + g.type).join(","),
      s.rooms.map((r) => [r.id, r.level, +!!r.dirty, +!!r.goo, r.guest && r.guest.id, r.guest && r.guest.type, +!!r.upgrades.ac, +!!r.upgrades.blackout, +!!r.upgrades.soundproof].join(":")).join("|"),
      s.toast && s.toast.at,
      hintText()
    ].join("/");
  }

  function updateTimers() {
    $("daynight").textContent = isNight(state) ? "Night" : "Day";
    const vac = $("vacancy-text");
    if (vac) vac.textContent = state.rooms.some(roomReady) ? "VACANCY" : "NO VACANCY";
    for (const room of state.rooms) {
      const el = roomEl(room.id);
      if (!el) continue;
      const st = el.querySelector(".status");
      if (st) st.textContent = roomStatus(room);
    }
  }

  function render(force) {
    if (!state) return;
    const sig = stateSig(state);
    if (!force && sig === lastSig) {
      updateTimers();
      lastRender = performance.now();
      return;
    }
    lastSig = sig;
    renderHUD();
    renderQueue();
    renderRooms();
    renderSheet();
    lastRender = performance.now();
  }

  function roomEl(id) {
    return document.querySelector('[data-rid="' + id + '"]');
  }

  function floatCash(roomId, amt) {
    floatText(roomId, "+" + fmt(amt), "#ffd56a");
  }

  function floatText(roomId, text, color) {
    const el = roomEl(roomId);
    const fx = $("fx");
    const r = el ? el.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 };
    const node = h("div", { class: "floater" }, text);
    node.style.left = (r.left + r.width / 2 - 20) + "px";
    node.style.top = (r.top + 10) + "px";
    if (color) node.style.color = color;
    fx.appendChild(node);
    setTimeout(() => node.remove(), 950);
  }

  function sparks(roomId) {
    const el = roomEl(roomId);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const fx = $("fx");
    for (let i = 0; i < 8; i++) {
      const sp = h("div", { class: "spark" });
      sp.style.left = (r.left + r.width / 2) + "px";
      sp.style.top = (r.top + r.height / 2) + "px";
      const ang = (Math.PI * 2 * i) / 8;
      const dist = 18 + Math.random() * 22;
      sp.style.setProperty("--dx", Math.cos(ang) * dist + "px");
      sp.style.setProperty("--dy", Math.sin(ang) * dist + "px");
      fx.appendChild(sp);
      setTimeout(() => sp.remove(), 620);
    }
  }

  function hideSheet() {
    openSheet = null;
    $("sheet").classList.add("hidden");
    renderHUD();
  }

  function showModal(title, html, actions) {
    const card = $("modal-card");
    card.innerHTML = "<h2>" + title + "</h2>" + html;
    const row = h("div", { class: "modal-actions" });
    for (const a of actions || []) {
      const b = h("button", { class: "modal-btn" + (a.secondary ? " secondary" : ""), type: "button", onclick: a.action }, a.label);
      if (a.secondary) b.style.background = "#3affe0";
      row.appendChild(b);
    }
    card.appendChild(row);
    $("modal").classList.remove("hidden");
  }

  function hideModal() {
    $("modal").classList.add("hidden");
  }

  function showAway(info) {
    const staffLine = info.staffed
      ? "Your staff held down the fort."
      : "A night ghoul kept the desk warm.";
    const cap = info.capped ? " (capped at 3 hours)" : "";
    showModal(
      "While you were away…",
      `<p>${fmtTime(info.ms)}${cap}</p><div class="modal-cash">+${fmt(info.earned)}</div><p>${staffLine}</p>`,
      [{ label: "Nice", action: hideModal }]
    );
    sfx("good");
  }

  function showHelp() {
    showModal(
      "How to run the motel",
      `<p style="text-align:left">Clean rooms, then check monsters in. They pay when they leave, and they leave funny reviews that move your star rating.</p>
       <p style="text-align:left">Picky guests want special rooms: vampires need darkness, yetis need A/C, slimes leave goo, ghosts spook neighbors, werewolves howl at night.</p>
       <p style="text-align:left">Hire staff to keep things running while you're away. Rebuild later for a permanent bonus.</p>
       <p style="text-align:left;color:#c4b5d4">On iPhone: Safari → Share → Add to Home Screen.</p>`,
      [
        { label: "Got it", action: hideModal },
        { label: "Reset save", secondary: true, action: () => {
          hideModal();
          showModal("Reset this motel?", "<p>This wipes your save. There's no undo.</p>", [
            { label: "Keep playing", action: hideModal, secondary: true },
            { label: "Reset", action: () => { state = newGame(); save(); hideModal(); render(); } }
          ]);
        } }
      ]
    );
  }

  // ---------- loop ----------
  let acc = 0;
  let lastTs = 0;
  function loop(ts) {
    if (!running) return;
    requestAnimationFrame(loop);
    if (!lastTs) lastTs = ts;
    const dt = Math.min(500, ts - lastTs);
    lastTs = ts;
    acc += dt;
    let stepped = false;
    while (acc >= TICK) {
      simulate(state, TICK);
      acc -= TICK;
      stepped = true;
    }
    if (started && stepped) render();
  }

  function startLoop() {
    if (running) return;
    running = true;
    lastTs = 0;
    requestAnimationFrame(loop);
  }

  function bindUI() {
    $("btn-start").addEventListener("click", startFromTitle);
    $("btn-mute").addEventListener("click", () => {
      unlockAudio();
      state.muted = !state.muted;
      save();
      renderHUD();
    });
    $("btn-help").addEventListener("click", () => { unlockAudio(); showHelp(); });
    document.querySelectorAll("#dock button").forEach((btn) => {
      btn.addEventListener("click", () => {
        sfx("tap");
        const name = btn.getAttribute("data-sheet");
        openSheet = openSheet === name ? null : name;
        render();
      });
    });
    document.querySelectorAll("[data-close=sheet]").forEach((el) => el.addEventListener("click", hideSheet));
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) save();
      else if (state && started) {
        const away = applyOffline(state, Date.now());
        acc = 0;
        lastTs = 0;
        render();
        if (away) showAway(away);
      }
    });
    window.addEventListener("pagehide", save);
    document.addEventListener("gesturestart", (e) => e.preventDefault());
  }

  function hideTitle() {
    const ts = $("title-screen");
    ts.classList.add("leave");
    setTimeout(() => { ts.style.display = "none"; }, 400);
  }

  function startFromTitle() {
    unlockAudio();
    sfx("open");
    started = true;
    hideTitle();
    render();
    if (pendingAway) {
      const info = pendingAway;
      pendingAway = null;
      setTimeout(() => showAway(info), 420);
    }
  }

  function actOptimal(s) {
    let acted = false;
    for (const room of s.rooms) {
      if (!room.guest && (room.dirty || room.goo)) {
        cleanRoom(s, room, { silent: true });
        acted = true;
      }
    }
    let safety = 0;
    while (s.queue.length && safety++ < 12) {
      const g = s.queue[0];
      const room = bestRoomFor(s, g);
      if (!room) break;
      if (checkIn(s, room, g, { silent: true })) acted = true;
      else break;
    }
    const tryBuy = (fn) => { if (fn()) acted = true; };
    if (s.staff.maid === 0 && s.cash >= STAFF.maid.costs[0] && s.rooms.length >= 4) tryBuy(() => buyStaff("maid"));
    const rc = nextMainRoomCost(s);
    if (rc != null && s.cash >= rc && s.rooms.filter(roomReady).length + s.rooms.filter((r) => !r.guest && (r.dirty || r.goo)).length <= 1) {
      tryBuy(() => buyMainRoom());
    }
    if (rc != null && s.cash >= rc * 1.1) tryBuy(() => buyMainRoom());
    if (s.staff.maid === 0 && s.cash >= STAFF.maid.costs[0]) tryBuy(() => buyStaff("maid"));
    if (s.staff.bellhop === 0 && s.cash >= STAFF.bellhop.costs[0] && s.staff.maid >= 1) tryBuy(() => buyStaff("bellhop"));
    for (const id of ["swamp", "haunted", "crypt", "frozen"]) {
      if (!s.wings[id] && wingUnlocked(id) && s.cash >= WINGS[id].cost && s.staff.maid >= 1) tryBuy(() => buyWing(id));
    }
    const needy = s.queue.concat(s.rooms.filter((r) => r.guest).map((r) => r.guest));
    for (const g of needy) {
      if (!g) continue;
      const q = SPECIES[g.type].quirk;
      const room = s.rooms.find((r) => !r.guest && roomReady(r) === false) || bestRoomFor(s, g) || s.rooms.find((r) => !r.guest);
      // buy features on cheapest ready/empty room if a waiting guest needs it
    }
    for (const g of s.queue) {
      const q = SPECIES[g.type].quirk;
      if (q === "windowless") {
        const r = s.rooms.find((x) => !x.upgrades.blackout && x.wing !== "crypt" && s.cash >= FEATURE_COST.blackout);
        if (r) tryBuy(() => buyFeature(r, "blackout"));
      }
      if (q === "ac") {
        const r = s.rooms.find((x) => !x.upgrades.ac && x.wing !== "frozen" && s.cash >= FEATURE_COST.ac);
        if (r) tryBuy(() => buyFeature(r, "ac"));
      }
      if (q === "loud") {
        const r = s.rooms.find((x) => !x.upgrades.soundproof && s.cash >= FEATURE_COST.soundproof);
        if (r) tryBuy(() => buyFeature(r, "soundproof"));
      }
    }
    const cheapest = s.rooms.slice().sort((a, b) => upgradeCost(a) - upgradeCost(b))[0];
    if (cheapest && cheapest.level < 4 && s.cash >= upgradeCost(cheapest) * 1.2 && s.staff.maid >= 1) {
      tryBuy(() => upgradeRoom(cheapest));
    }
    return acted;
  }

  function autoPlay(ms) {
    started = true;
    autoPlaying = true;
    hideTitle();
    hideModal();
    const t0 = state.time;
    let left = ms;
    while (left > 0) {
      actOptimal(state);
      const step = Math.min(TICK, left);
      simulate(state, step);
      left -= step;
    }
    autoPlaying = false;
    const fx = $("fx");
    if (fx) fx.innerHTML = "";
    save();
    render(true);
    return {
      elapsed: state.time - t0,
      cash: state.cash,
      lifetime: state.lifetime,
      rooms: state.rooms.length,
      staff: { ...state.staff },
      stars: state.stars,
      peakStars: state.peakStars,
      served: state.stats.served,
      reviews: state.reviews.length,
      wings: { ...state.wings },
      prestige: state.prestige
    };
  }

  function boot() {
    buildStars();
    const loaded = load();
    state = loaded || newGame();
    pendingAway = applyOffline(state, Date.now());
    bindUI();
    render();
    startLoop();
    if (loaded) {
      started = true;
      $("title-screen").style.display = "none";
      if (pendingAway) {
        const info = pendingAway;
        pendingAway = null;
        showAway(info);
      }
    }
    document.addEventListener("pointerdown", unlockAudio, { once: true });
    if ("serviceWorker" in navigator && !/e2e=1/.test(location.search)) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }

  function applyAway(ms) {
    const now = Date.now();
    state.lastTick = now - ms;
    const info = applyOffline(state, now);
    persist();
    render(true);
    if (info && started) showAway(info);
    return info;
  }

  window.Motel = {
    getState: () => JSON.parse(JSON.stringify(state)),
    setState: (s) => { state = migrate(s); persist(); render(true); return window.Motel.getState(); },
    tick: (ms) => { simulate(state, ms); render(true); return window.Motel.getState(); },
    applyAway,
    autoPlay,
    save,
    load: () => { state = load() || newGame(); render(); return window.Motel.getState(); },
    newGame: () => { state = newGame(); save(); render(); return window.Motel.getState(); },
    mute: (v) => { state.muted = !!v; save(); renderHUD(); },
    start: startFromTitle,
    canPrestige: () => canPrestige(state),
    key: SAVE_KEY
  };

  boot();
})();
