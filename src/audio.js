// Sound effects: mostly tiny procedural WebAudio blips, mixed UNDER the music
// through the sfxVol master (default 0.6, Options slider, persisted) — plus the
// player's level-up phrase, the user's Echo Flute recording (src/sfx/levelup-flute.wav).
let sfxVol = 0.6;
export function setSfxVol(v) { sfxVol = Math.min(1, Math.max(0, Number(v) || 0)); }
export function getSfxVol() { return sfxVol; }
let ctx = null;
let levelupFlute = null; // user's Echo Flute recording, lazy singleton (see sfx.levelup)
function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type = "square", vol = 0.1, slideTo = 0) {
  if (!enabled) return;
  try {
    const a = ac(), o = a.createOscillator(), g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, a.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), a.currentTime + dur);
    g.gain.setValueAtTime(vol * sfxVol, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    o.connect(g); g.connect(a.destination);
    o.start(); o.stop(a.currentTime + dur + 0.02);
  } catch (e) { /* no audio */ }
}
function noise(dur, filterFreq = 1200, vol = 0.15) {
  if (!enabled) return;
  try {
    const a = ac();
    const len = Math.max(1, Math.floor(a.sampleRate * dur));
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource();
    src.buffer = buf;
    const f = a.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = filterFreq;
    const g = a.createGain();
    g.gain.value = vol * sfxVol;
    src.connect(f); f.connect(g); g.connect(a.destination);
    src.start();
  } catch (e) { /* no audio */ }
}
// block-id -> dig sound character
const SOFT = new Set([1, 2, 6, 14]); // grass dirt sand snow
export const sfx = {
  dig(id) {
    if (SOFT.has(id)) { noise(0.09, 700, 0.14); }
    else { noise(0.07, 2400, 0.11); tone(180 + Math.random() * 60, 0.05, "square", 0.035); }
  },
  break() { noise(0.14, 900, 0.15); },
  place() { tone(440, 0.06, "triangle", 0.08); noise(0.04, 1800, 0.05); },
  click() { tone(600, 0.04, "square", 0.05); },
  pop() { tone(500, 0.07, "square", 0.07, 900); },
  hurt() { tone(300, 0.2, "sawtooth", 0.1, 120); },
  oink() { tone(180, 0.09, "square", 0.045, 120); setTimeout(() => tone(150, 0.1, "square", 0.04, 100), 110); },
  bark() { tone(520, 0.09, "square", 0.09, 300); setTimeout(() => tone(640, 0.1, "square", 0.09, 280), 120); }, // ¡guau-guau! de Estrellita 🐶
  hmm() { tone(140, 0.12, "square", 0.045, 110); setTimeout(() => tone(165, 0.14, "square", 0.04, 130), 150); }, // villager haggle
  splash() { noise(0.2, 1500, 0.08); },
  toolbreak() { noise(0.12, 2000, 0.1); tone(300, 0.15, "square", 0.07, 80); },
  shoot() { tone(220, 0.12, "triangle", 0.11, 70); noise(0.06, 3000, 0.08); }, // bowstring twang
  block() { tone(220, 0.08, "square", 0.1); noise(0.08, 3500, 0.08); setTimeout(() => tone(165, 0.1, "square", 0.07), 60); }, // shield clank
  munch() { for (let i = 0; i < 3; i++) setTimeout(() => noise(0.07, 900, 0.12), i * 110); },
  step(soft) { noise(0.05, soft ? 500 : 1100, 0.05); }, // pisada: tierra vs piedra
  night() {
    // grillos nocturnos: 3 chirridos agudos + soplo de viento
    for (let i = 0; i < 3; i++) setTimeout(() => tone(4200 + Math.random() * 600, 0.06, "sine", 0.025), i * 160);
    setTimeout(() => noise(0.8, 400, 0.03), 200);
  },
  boom() { noise(0.7, 220, 0.28); tone(90, 0.5, "sawtooth", 0.16, 30); },
  fuse() { noise(0.9, 4000, 0.07); },
  xp() { tone(880, 0.08, "sine", 0.06, 1320); },
  levelup() {
    // player level-up = the user's Echo Flute recording (src/sfx/levelup-flute.wav).
    // single instance, restarted: the phrase runs ~7s and must not stack on itself
    // (addXp can fire several level-ups inside one tick on a big gain).
    if (!enabled) return;
    try {
      if (!levelupFlute) levelupFlute = new Audio("src/sfx/levelup-flute.wav");
      levelupFlute.volume = Math.min(1, sfxVol);
      levelupFlute.currentTime = 0;
      const p = levelupFlute.play();
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* no audio */ }
  },
  eat() { this.munch(); },
  birds(n = 3) {
    // pájaros diurnos: trinos agudos encadenados
    if (!enabled) return;
    for (let i = 0; i < n; i++) setTimeout(() => {
      const f = 2400 + Math.random() * 1200;
      tone(f, 0.09, "sine", 0.03, f * 1.4);
      setTimeout(() => tone(f * 1.2, 0.07, "sine", 0.025, f * 0.8), 110);
    }, i * 450);
  },
  wind(dry) {
    // viento: racha grave (llanura/bosque) o seca y aguda (desierto)
    if (!enabled) return;
    noise(1.6, dry ? 900 : 450, 0.035);
    setTimeout(() => noise(1.2, dry ? 700 : 350, 0.03), 900);
  },
  waves() {
    // olas de la orilla: dos vaivenes lentos
    if (!enabled) return;
    noise(1.4, 280, 0.05);
    setTimeout(() => noise(1.8, 220, 0.045), 1200);
  },
  leaves() { if (!enabled) return; noise(0.5, 3200, 0.035); setTimeout(() => noise(0.4, 2600, 0.03), 350); }, // fronda del bosque
  owl() {
    // búho nocturno del bosque: dos ululates
    if (!enabled) return;
    tone(340, 0.28, "sine", 0.045, 300);
    setTimeout(() => tone(320, 0.4, "sine", 0.045, 260), 400);
  },
  howl() {
    // aullido lejano del desierto de noche: sube y cae
    if (!enabled) return;
    tone(420, 1.1, "sine", 0.035, 720);
    setTimeout(() => tone(720, 1.3, "sine", 0.03, 380), 1100);
  },
  drips() {
    // cueva: gotas con eco
    if (!enabled) return;
    for (let i = 0; i < 3; i++) setTimeout(() => {
      const f = 900 + Math.random() * 700;
      tone(f, 0.09, "sine", 0.04, f * 1.8);
    }, i * (500 + Math.random() * 500));
  },
  wash() { if (!enabled) return; noise(1.4, 240, 0.05); }, // bajo el agua: murmullo sordo
  groan() {
    // arena ZS: quejido grave a lo lejos
    if (!enabled) return;
    tone(75, 1.2, "sawtooth", 0.035, 55);
  },
  static() { if (!enabled) return; noise(0.3, 5200, 0.05); }, // el Siren Head se esfuma
  siren() {
    // sirena lejana tipo alerta aérea: subida y bajada lentas, bajito
    if (!enabled) return;
    tone(480, 2.0, "sine", 0.04, 880);
    setTimeout(() => tone(880, 2.2, "sine", 0.035, 480), 2000);
  },
  ambient(zone, night) {
    // cama de ambiente según zona (water/cave/arena) o bioma (1/3/4/5) + día/noche
    if (!enabled) return;
    if (zone === "water") { this.wash(); return; }
    if (zone === "cave") { this.drips(); if (night) setTimeout(() => this.drips(), 1500); return; }
    if (zone === "arena") { this.wind(false); if (Math.random() < 0.5) setTimeout(() => this.groan(), 800); return; }
    if (night) {
      for (let i = 0; i < 3; i++) setTimeout(() => tone(4200 + Math.random() * 600, 0.06, "sine", 0.022), i * 160); // grillos
      if (zone === 5) setTimeout(() => this.owl(), 700);
      else if (zone === 4) setTimeout(() => this.howl(), 700);
      else if (zone === 1) setTimeout(() => this.waves(), 500);
      else setTimeout(() => this.wind(false), 600);
    } else {
      if (zone === 5) { this.leaves(); this.birds(3); }
      else if (zone === 4) { this.wind(true); }
      else if (zone === 1) { this.waves(); setTimeout(() => this.birds(2), 900); }
      else { this.wind(false); this.birds(2); }
    }
  },
};
// Backwards-compatible blip used by older call sites.
export function blip(freq, dur, type) { tone(freq, dur, type, 0.08); }

let enabled = true;
export function setSounds(v) { enabled = v; }
