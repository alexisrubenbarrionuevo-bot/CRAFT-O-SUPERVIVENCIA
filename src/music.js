// CRAFT OR Zombie SURVIVE jukebox: 13-track playlist with day/night/combat/survive/dig-title auto-switching.
// Game start = 🔂 One: the current track loops itself (gapless) from boot —
// tapping 🔁 switches to All for the session (each track advances to the
// next and wraps around). A 1 Hz watchdog restarts a finished/interrupted
// track within a second (explicit ⏹/N/⏸ stops hold their silence). Auto-radio holds the deck and only switches on
// SITUATION CHANGE (lastAuto): rolled-to tracks and manual Prev/Next
// picks hold until the situation actually changes. Zombie Survive phases
// snap fast to their own tunes (lobby/siege/fight/shop/boss); ▶ START mixes
// straight into the situational tune (fight for the countdown).
// Prev/Next buttons and explicit mode changes (START, arena entry/exit,
// title switches) still change tracks in either mode.
// Ships fixed MP3s from src/music/ (browser autoplay rules: nothing plays
// until the first user gesture — Play press or opening ♫ — then it runs).
const TRACKS = [
  { id: "menu", name: "Menú principal COZS", mood: "título ZS-armado", file: "src/music/zs-title.mp3", dur: "4:02" },
  { id: "day", name: "Sunlit Trails", mood: "daytime", file: "src/music/day.mp3", dur: "0:57" },
  { id: "night", name: "Aullidos abajo", mood: "nighttime", file: "src/music/night.mp3", dur: "3:03" },
  { id: "battle", name: "Tambores del enjambre", mood: "combat", file: "src/music/battle.mp3", dur: "3:24" },
  { id: "calm", name: "Hearthlight", mood: "peaceful", file: "src/music/calm.mp3", dur: "2:14" },
  { id: "siege", name: "Wall Breach", mood: "combate supervivencia zombi", file: "src/music/siege.mp3", dur: "3:10" },
  { id: "trader", name: "Trader's Rest", mood: "zombie survive shop", file: "src/music/trader.mp3", dur: "2:22" },
  { id: "fight", name: "Última resistencia", mood: "lucha supervivencia zombi", file: "src/music/fight.mp3", dur: "4:32" },
  { id: "lobby", name: "Bucle del lobby", mood: "lobby supervivencia zombi", file: "src/music/lobby.mp3", dur: "0:37" },
  { id: "boss", name: "Jefe final", mood: "jefe supervivencia zombi", file: "src/music/boss.mp3", dur: "6:56" },
  { id: "craft", name: "Título CRAFT", mood: "modo crear", file: "src/music/craft-title.mp3", dur: "2:45" },
  { id: "draft", name: "Selección de draft", mood: "supervivencia zombi elige-clase", file: "src/music/draft.mp3", dur: "2:45" },
  { id: "dig", name: "Dig Main Menu", mood: "título modo excavar", file: "src/music/dig-title.mp3", dur: "5:59" },
];
const PREF_KEY = "voxelcraft-music";

export function initJukebox(hooks) {
  const prefs = loadPrefs();
  const audios = TRACKS.map((t) => {
    const a = new Audio(t.file);
    a.preload = "none";
    a.loop = true; // 🔂 One mode: the current track loops itself (gapless); 🔁 All clears these so `ended` fires and advances
    return a;
  });
  let idx = prefs.track < TRACKS.length ? prefs.track : 0;
  let vol = prefs.vol, muted = prefs.muted, auto = prefs.auto;
  let loopPick = !!prefs.loopPick; // true once the user taps the 🔂/🔁 button (their explicit choice, kept forever)
  let loopMode = "one"; // game start = 🔂 repeat one track (explicit request) — the current track loops itself from boot; tapping 🔁 switches to All for the session
  let userStopped = false; // explicit silence (⏹/N/⏸): the watchdog must NOT replay over a stop the user chose — any manual start clears it
  let fadeTimer = null, mixTimer = null, fadeOut = null, lastAuto = null, dangerT = 0, tickN = 0;
  // lastAuto = the situational want already placed on the deck. The 1 Hz
  // tick only auto-switches when the SITUATION changes (w !== lastAuto) —
  // a track the playlist reached on its own (natural `ended` advance) or a
  // manual Prev/Next/START pick holds until then. Without this, every
  // natural advance in 🔁 All was yanked straight back to the situational
  // track within a second and the playlist never rolled with auto-radio on.
  function notePlaced() { const wN = autoWant(); if (wN !== null) lastAuto = wN; } // a manual pick counts as placed for the current situation
  // browsers block AUDIBLE autoplay until a gesture — but muted play is always
  // allowed. So the boot autostart plays muted, and the first press/key/touch
  // unmutes it: the music is already rolling when interaction arrives.
  let gestureSeen = false;
  function onGesture() {
    if (gestureSeen) return;
    gestureSeen = true;
    for (const a of audios) { try { a.muted = false; } catch (e) {} }
  }
  for (const ev of ["pointerdown", "keydown", "touchend"]) window.addEventListener(ev, onGesture, { passive: true });

  const cur = () => audios[idx];
  function applyVol(a) {
    a.volume = muted ? 0 : vol;
  }
  function updateBtn() {
    const b = document.querySelector("#musicBtn");
    if (b) b.innerHTML = (isPlaying() ? "♫♪" : "♫") + '<span class="key">J</span>';
    document.querySelectorAll("#trackList .trk").forEach((el, i) => {
      el.classList.toggle("now", i === idx && isPlaying());
      el.querySelector(".st")?.replaceChildren(document.createTextNode(i === idx && isPlaying() ? "▶ " : ""));
    });
  }
  function isPlaying() {
    return audios.some((a) => !a.paused && !a.ended);
  }
  function isMuted() { return muted; }
  function getVol() { return vol; }
  function setMuted(m) {
    muted = !!m;
    audios.forEach(applyVol);
    syncMute(); savePrefs();
  }
  function setVol(v) {
    vol = Math.min(1, Math.max(0, Number(v)));
    if (vol > 0) muted = false;
    audios.forEach(applyVol);
    syncMute(); savePrefs();
  }
  function applyLoopMode() {
    // 🔂 One: only the current track loops (gapless self-repeat).
    // 🔁 All: no native looping — `ended` fires and the handler advances.
    audios.forEach((a, i) => { try { a.loop = loopMode === "one" && i === idx; } catch (e) {} });
  }
  function setLoopMode(m) {
    loopMode = m === "all" ? "all" : "one";
    loopPick = true; // the tap is an explicit choice — it survives reloads (no silent migration back)
    applyLoopMode();
    syncLoop(); savePrefs();
  }
  function stopAll() {
    for (const a of audios) { try { a.pause(); } catch (e) {} }
    if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
    if (mixTimer) { clearInterval(mixTimer); mixTimer = null; }
    fadeOut = null;
  }
  function stop() {
    userStopped = true; // explicit stop — the watchdog holds this silence until a manual start
    stopAll();
    for (const a of audios) { try { a.currentTime = 0; } catch (e) {} }
    updateBtn();
    savePrefs();
  }
  let duckTimer = null;
  function duckMusic(factor, ms) {
    // mix move: dip the music under a big SFX (explosions) so both stay
    // audible, then ride back to the slider level. No-op while silent.
    try {
      if (!isPlaying()) return;
      const t = cur(), myIdx = idx, base = muted ? 0 : vol;
      try { t.volume = Math.max(0, base * (factor == null ? 0.45 : factor)); } catch (e) {}
      if (duckTimer) clearTimeout(duckTimer);
      duckTimer = setTimeout(() => {
        duckTimer = null;
        try { if (idx === myIdx && isPlaying()) t.volume = muted ? 0 : vol; } catch (e) {}
      }, Math.max(100, ms || 700));
    } catch (e) {}
  }
  function silenceFadeOut(except) {
    // a cut-off dip/mix abandons its fading track — rest it unless it's the
    // new switch's incoming track (ownership passes to the new switch)
    try { if (fadeOut && fadeOut !== except) fadeOut.pause(); } catch (e) {}
    fadeOut = null;
  }
  function playIndex(i, fade) {
    i = ((i % TRACKS.length) + TRACKS.length) % TRACKS.length;
    if (i === idx && isPlaying()) { updateBtn(); return; }
    if (mixTimer) { clearInterval(mixTimer); mixTimer = null; } // a snap switch wins over a running mix
    silenceFadeOut(audios[i]);
    const next = audios[i];
    const prev = cur();
    idx = i;
    const start = () => {
      userStopped = false; // a track actually starting = manual/intended play — watchdog may guard it from here
      stopAll();
      next.preload = "auto";
      applyVol(next);
      applyLoopMode();
      try { next.currentTime = 0; } catch (e) {}
      try { next.muted = !gestureSeen; } catch (e) {} // pre-gesture autostart plays muted (always allowed); the first press unmutes it
      next.play().catch(() => {});
      savePrefs();
      updateBtn();
    };
    if (fade && isPlaying()) {
      // quick crossfade: dip the old track out, then start the new one
      if (fadeTimer) clearInterval(fadeTimer);
      fadeOut = prev; // a cut-off dip must not leave this one playing (mixTo/playIndex rest it via silenceFadeOut)
      const v0 = prev.volume;
      fadeTimer = setInterval(() => {
        const v = prev.volume - Math.max(0.08, v0 / 8);
        if (v <= 0.01) { clearInterval(fadeTimer); fadeTimer = null; start(); }
        else prev.volume = v;
      }, 100);
    } else start();
  }
  function mixTo(i, secs) {
    // true 4-second-style mix (the DEFAULT track-change transition now —
    // prev/next buttons + situational auto-switches all ride it) and for mode
    // track starts at once at volume 0 while the old one fades out — both audible
    // mid-mix — instead of the quick dip-then-start playIndex uses in-mode.
    i = ((i % TRACKS.length) + TRACKS.length) % TRACKS.length;
    if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
    if (mixTimer) { clearInterval(mixTimer); mixTimer = null; } // cut-off mix: fadeOut is re-owned below
    silenceFadeOut(audios[i]); // rest any abandoned fade-out (dip or mix) unless it's the incoming track
    if (i === idx) {
      if (!isPlaying()) playIndex(i, false);
      else { applyVol(cur()); updateBtn(); } // re-level (a cut-off dip may have left it low)
      return;
    }
    const prev = cur(), next = audios[i];
    const wasPlaying = isPlaying();
    idx = i;
    const target = muted ? 0 : vol;
    savePrefs(); updateBtn();
    next.preload = "auto";
    if (!wasPlaying) {
      userStopped = false; // manual/intended start on a silent deck — watchdog may guard it from here
      applyVol(next);
      applyLoopMode();
      try { next.currentTime = 0; } catch (e) {}
      try { next.muted = !gestureSeen; } catch (e) {} // pre-gesture autostart plays muted; the first press unmutes it
      next.play().catch(() => {});
      return;
    }
    const v0 = prev.volume;
    const dur = Math.max(500, (Number(secs) || 4) * 1000);
    const t0 = (typeof performance !== "undefined" ? performance.now() : Date.now());
    try { next.currentTime = 0; } catch (e) {}
    try { next.volume = 0; } catch (e) {}
    try { next.muted = !gestureSeen; } catch (e) {} // pre-gesture autostart plays muted; the first press unmutes it
    applyLoopMode();
    next.play().catch(() => {});
    fadeOut = prev; // a cut-off mix must not leave this one playing (the next switch rests it)
    mixTimer = setInterval(() => {
      const now = (typeof performance !== "undefined" ? performance.now() : Date.now());
      const t = Math.min(1, (now - t0) / dur);
      try {
        prev.volume = Math.max(0, v0 * (1 - t));
        next.volume = target * t;
      } catch (e) {}
      if (t >= 1) {
        clearInterval(mixTimer); mixTimer = null; fadeOut = null;
        try { prev.pause(); } catch (e) {} // the old track rests (keeps its spot if replayed)
        try { next.volume = target; } catch (e) {}
        updateBtn();
      }
    }, 100);
  }
  function mixNext(secs) {
    // crossfade into the NEXT track in playlist order (default 4s
    // both-audible mix, never a hard cut) — jukebox test probe only;
    // ▶ START now rides mixAuto (the situational tune), not +1.
    mixTo(idx + 1, secs == null ? 4 : secs);
    notePlaced(); // the manual pick holds until the situation changes (no instant yank-back)
  }
  function mixAuto(secs) {
    // crossfade to whatever the situation calls for (auto-radio only —
    // manual picks are never yanked). No-op when already on it.
    // Zombie Survive phases (draft/countdown/break/trader included) snap
    // to their own tunes here — arena entry lands on the lobby, Ready on
    // the fight tune — never one playlist step past the picker.
    if (!auto) return false;
    const w = autoWant();
    if (w === null) return false;
    if (w === idx && isPlaying()) return true;
    mixTo(w, secs);
    lastAuto = w; // placed for this situation — the tick holds it until things change
    return true;
  }
  function autoWant() {
    if (hooks.titleClass && hooks.titleClass()) return 11; // title class popup → pick-a-class tune (Draft Picks); the tick HOLDS it — no dip back to another track
    if (!hooks.started()) { if (hooks.digArmed && hooks.digArmed()) return 12; return (hooks.zsArmed && hooks.zsArmed()) ? 0 : 10; } // title: DIG armed → Dig Main Menu (display 2 dig) vs COZS Main Menu (display 2 ZS) vs Craft Title (display 1)
    // ZS phase tunes report paused or not — runs open FROZEN (▶ tap to
    // play), so START/arena-entry mixes must land while paused. The tick
    // still only auto-switches while unpaused (playing gate below).
    if (hooks.surviveShop && hooks.surviveShop()) return 6; // trader/break → shop tune
    if (hooks.surviveLobby && hooks.surviveLobby()) return 8; // draft, still choosing → lobby loop (stops on my vote)
    if (hooks.surviveBoss && hooks.surviveBoss()) return 9; // boss-wave combat → boss tune
    if (hooks.surviveFight && hooks.surviveFight()) return 7; // ready-up/fuse/countdown/combat → fight tune
    if (hooks.surviveCombat && hooks.surviveCombat()) return 5; // draft/countdown → siege tune
    if (!hooks.playing()) return null; // dead/paused outside ZS phases: hold the current track
    if (hooks.danger()) return 3; // battle
    return 10; // craft default (day + night) — the attached craft theme
  }
  // called every frame from the game tick; throttled to 1 Hz inside
  function tick() {
    if ((tickN = (tickN + 1) % 60) !== 0) return;
    if (!auto) return;
    // watchdog: music must never die on its own — a finished/interrupted
    // track restarts within a second as the situational tune (a cut-off
    // deck in the lobby comes back as the lobby, not the title theme —
    // All-mode natural ends already advance via `ended`). Explicit stops
    // (⏹/N/⏸) hold their silence; crossfades in flight are left alone.
    if (!userStopped && !isPlaying() && !mixTimer && !fadeTimer) {
      const t = cur();
      if (t && t.error && loopMode === "all") playIndex(idx + 1, false); // broken file: roll on instead of hammering it
      else playIndex(autoWant() ?? idx, false);
      return;
    }
    if (loopMode === "one") return; // 🔂 One: the track loops itself — hold it, never yank for day/night/danger/situations
    if (!isPlaying()) return;
    // ZOMBIE SURVIVE phases snap fast (shop tune has priority, then lobby, boss, fight, siege)
    if (hooks.playing()) {
      const svS = hooks.surviveShop && hooks.surviveShop();
      const svL = !svS && hooks.surviveLobby && hooks.surviveLobby();
      const svB = !svS && !svL && hooks.surviveBoss && hooks.surviveBoss();
      const svF = !svS && !svL && !svB && hooks.surviveFight && hooks.surviveFight();
      const svC = !svS && !svL && !svB && !svF && hooks.surviveCombat && hooks.surviveCombat();
      if (svS || svL || svB || svF || svC) {
        dangerT = 5;
        const want = svS ? 6 : svL ? 8 : svB ? 9 : svF ? 7 : 5;
        if (idx !== want) { lastAuto = want; playIndex(want, true); }
        return;
      }
    }
    // danger switch snaps fast; leaving combat waits out a cooldown
    if (hooks.playing() && hooks.danger()) {
      dangerT = 5;
      if (idx !== 3) { lastAuto = 3; playIndex(3, true); }
      return;
    }
    if (dangerT > 0) { dangerT--; return; }
    const w = autoWant();
    if (w !== null && w !== idx) {
      // don't yank a manual pick back and forth: only auto-switch between
      // the situational tracks (day/night/battle/menu), never away from calm
      if (idx === 4) { lastAuto = w; return; }
      // 🔁 All rolls: a naturally-advanced or manually-picked track holds
      // until the situation itself changes — only switch to a want that
      // hasn't been placed yet.
      if (lastAuto !== null && w === lastAuto) return;
      lastAuto = w;
      playIndex(w, true);
    }
  }
  function unlock() {
    // first user gesture: (re)start whatever the situation calls for.
    // Also called at boot: pre-gesture it autostarts MUTED (always allowed),
    // and the first press/key/touch unmutes it — no press needed for music.
    if (isPlaying()) return;
    userStopped = false; // entering play / pressing START = intended music — watchdog may guard it from here
    const wU = auto ? autoWant() ?? idx : idx;
    lastAuto = wU; // placed — the tick won't yank it straight back
    playIndex(wU, false);
  }
  function toMenu() {
    if (!auto) return;
    const want = (hooks.digArmed && hooks.digArmed()) ? 12 : 10; // DIG-armed title keeps its own menu tune, otherwise Craft Title
    lastAuto = want; // placed — the tick holds it until things change
    if (isPlaying()) mixTo(want, 4); // run → title: 4s mix into the title theme (display 1 page-start music, dig keeps its own)
    else playIndex(want, false);
  }
  function loadPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem(PREF_KEY) || "{}");
      return {
        track: Number.isInteger(p.track) ? p.track : 1,
        vol: typeof p.vol === "number" ? Math.min(1, Math.max(0, p.vol)) : 0.75,
        muted: !!p.muted, auto: p.auto !== false,
        loopMode: p.loopMode === "one" ? "one" : "all",
        loopPick: !!p.loopPick, // kept for compat (an explicit tap is remembered; boot still starts on One)
      };
    } catch (e) { return { track: 1, vol: 0.75, muted: false, auto: true, loopMode: "all", loopPick: false }; }
  }
  function savePrefs() {
    try { localStorage.setItem(PREF_KEY, JSON.stringify({ track: idx, vol, muted, auto, loopMode, loopPick })); } catch (e) {}
  }

  // ---- UI ----
  function buildList() {
    const list = document.querySelector("#trackList");
    if (!list) return;
    list.innerHTML = "";
    TRACKS.forEach((t, i) => {
      const b = document.createElement("button");
      b.className = "trk";
      b.innerHTML = `<span class="st"></span><span class="nm"></span><span class="md"></span><span class="du"></span>`;
      b.querySelector(".nm").textContent = t.name;
      b.querySelector(".md").textContent = t.mood;
      b.querySelector(".du").textContent = t.dur;
      b.title = "Play " + t.name;
      b.addEventListener("click", () => {
        if (auto) { auto = false; syncAuto(); hooks.toast("Radio auto apagada — tú elegiste la música"); }
        playIndex(i, false);
      });
      list.appendChild(b);
    });
    updateBtn();
  }
  function syncAuto() {
    const c = document.querySelector("#autoMusicCheck");
    if (c) c.checked = auto;
    savePrefs();
  }
  function wire() {
    buildList();
    document.querySelector("#musicBtn")?.addEventListener("click", () => hooks.openPanel("music"));
    document.querySelector("#musicCloseBtn")?.addEventListener("click", () => hooks.closePanels());
    document.querySelector("#trkPrev")?.addEventListener("click", () => { mixTo(idx - 1, 4); notePlaced(); }); // prev/next always mix first (default): 4s both-audible crossfade, never a hard cut
    document.querySelector("#trkNext")?.addEventListener("click", () => { mixTo(idx + 1, 4); notePlaced(); }); // manual picks hold until the situation changes (never yanked back)
    document.querySelector("#trkPlay")?.addEventListener("click", () => {
      if (isPlaying()) { userStopped = true; stopAll(); updateBtn(); } // ⏸ explicit pause — the watchdog holds this silence too
      else playIndex(idx, false);
    });
    document.querySelector("#trkLoopBtn")?.addEventListener("click", () => {
      setLoopMode(loopMode === "all" ? "one" : "all");
      hooks.toast(loopMode === "all" ? "🔁 Repetir todo — la lista sigue" : "🔂 Repetir una — la pista se repite");
    });
    document.querySelector("#trkStop")?.addEventListener("click", () => stop());
    const vs = document.querySelector("#volSlider");
    if (vs) {
      vs.value = String(Math.round(vol * 100));
      vs.addEventListener("input", () => setVol(Number(vs.value) / 100));
    }
    document.querySelector("#muteBtn")?.addEventListener("click", () => setMuted(!muted));
    // Options-menu mirror of the same two controls (kept in sync via syncMute)
    document.querySelector("#musicToggleBtn")?.addEventListener("click", () => setMuted(!muted));
    const ov = document.querySelector("#optVolSlider");
    if (ov) {
      ov.value = String(Math.round(vol * 100));
      ov.addEventListener("input", () => setVol(Number(ov.value) / 100));
    }
    document.querySelector("#autoMusicCheck")?.addEventListener("change", (e) => {
      auto = e.target.checked;
      savePrefs();
      if (auto) { const wA = autoWant() ?? idx; lastAuto = wA; playIndex(wA, true); }
    });
    audios.forEach((a, i) => {
      a.addEventListener("ended", () => {
        if (i !== idx) return;
        if (loopMode === "all") { try { playIndex(idx + 1, false); } catch (e) {} return; } // 🔁 All: roll the playlist around (wraps in playIndex)
        // 🔂 One fallback: native loop=true already replays the track gaplessly, so
        // this only fires in edge cases (loop unsupported/interrupted) — just
        // replay the same track, never advance the playlist.
        try { playIndex(idx, false); } catch (e) {}
      });
    });
    syncAuto(); syncMute(); syncLoop(); applyLoopMode();
  }
  function syncLoop() {
    const b = document.querySelector("#trkLoopBtn");
    if (b) {
      b.textContent = loopMode === "all" ? "🔁 Todo" : "🔂 Una";
      b.title = loopMode === "all" ? "Repetir todo — la lista sigue (toca para repetir una)" : "Repetir una — la pista se repite (toca para repetir todo)";
    }
  }
  function syncMute() {
    const m = document.querySelector("#muteBtn");
    if (m) m.textContent = muted ? "🔇" : "🔊";
    const vs = document.querySelector("#volSlider");
    if (vs && document.activeElement !== vs) vs.value = String(Math.round((muted ? 0 : vol) * 100));
    // card mirror under the pick-class ↺ ALL (kept in sync on every mute change)
    document.querySelectorAll("[data-cmusic]").forEach((b) => { try { b.textContent = (muted ? "🔇 Apagado" : "♫ Sí"); } catch (e) {} });
    // options-menu mirror (same two controls as the jukebox panel)
    const mt = document.querySelector("#musicToggleBtn");
    if (mt) mt.textContent = muted ? "Off" : "On";
    const ov = document.querySelector("#optVolSlider");
    if (ov && document.activeElement !== ov) ov.value = String(Math.round((muted ? 0 : vol) * 100));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire);
  else wire();

  function dbg() { // test probe: current track + per-track playback state
    return { idx, auto, muted, vol, loopMode, loopPick, stopped: userStopped, lastAuto, gesture: gestureSeen, mixing: !!mixTimer, loopStart: !!(hooks.loopStart && hooks.loopStart()), mixPrev: fadeOut ? audios.indexOf(fadeOut) : -1, tracks: audios.map((a) => ({ paused: a.paused, ended: a.ended, muted: !!a.muted, loop: !!a.loop, volume: Math.round(a.volume * 1000) / 1000, t: Math.round(a.currentTime * 10) / 10 })) };
  }
  return { tick, unlock, toMenu, playIndex, mixTo, mixNext, mixAuto, dbg, stop, duckMusic, isPlaying, isMuted, getVol, setMuted, setVol, getLoopMode: () => loopMode, setLoopMode, simTrackEnd: () => { try { audios[idx].dispatchEvent(new Event("ended")); } catch (e) {} return idx; }, tracks: TRACKS };
}
