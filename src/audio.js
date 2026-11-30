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
};
// Backwards-compatible blip used by older call sites.
export function blip(freq, dur, type) { tone(freq, dur, type, 0.08); }

let enabled = true;
export function setSounds(v) { enabled = v; }
