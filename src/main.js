// Núcleo del juego (reconstruido): arranque, menús, vóxeles 3D, CRAFT y SUPERVIVENCIA ZOMBI.
// Reutiliza el motor existente: src/world.js (terreno), src/textures.js (atlas),
// src/player.js (física), src/music.js + src/audio.js (sonido, opcional).
import * as THREE from "https://esm.sh/three@0.160.0";
import {
  B, BLOCK_NAMES, World, CHUNK, WORLD_H, FLAT_H, SEA, SV_SEED,
  ARENA_CX, ARENA_CZ, ARENA_FLOOR, PLANET_C,
  DIG_CX, DIG_CZ, DIG_TOP, DIG_SHAFT_R, SV_M1000_CX, SV_M1000_CZ, SV_M1000_FLOOR,
  BIOME_OPTIONS, findBiomeSpawn, biomeAt, terrainHeight, treeAt,
  setWorldSeed,
  faceTile, isOpaque, isSolid, planetFrame,
} from "./world.js";
import { TILE, ATLAS_TILE, loadSprites, createAtlasCanvas } from "./textures.js";
import { Player } from "./player.js";

const $ = (id) => document.getElementById(id);
const show = (el, on = true) => { if (el) el.hidden = !on; };
const on = (el, ev, fn) => { if (el) el.addEventListener(ev, fn); };
function toast(msg, ms = 2600) {
  const t = $("toast"); if (!t) return;
  t.textContent = msg; t.style.opacity = "1";
  clearTimeout(toast._t); toast._t = setTimeout(() => (t.style.opacity = "0"), ms);
}
// ---------- boot state ----------
let booted = false;
let renderer = null, scene = null, camera = null, atlasTex = null;
let world = null, player = null;
let mode = null; // 'craft' | 'zs' | 'dig' | 'ride' | map tag
let running = false, paused = true, dead = false;
let cancelLoad = false;
let loadToken = 0; // cada arranque invalida el anterior: nunca dos cargas a la vez
let chunkMeshes = new Map(); // "cx,cz" -> THREE.Mesh
let chunkGroup = null;
let renderR = 4; // radio de chunks
let zombies = []; // mobs del modo ZS (zombis, creepers, arañas, esqueletos, brutos)
let arrows = []; // flechas de esqueletos
let wave = 0, coins = 0, xp = 0, level = 1, hp = 20, maxHp = 20;
let dmgMul = 1, regenHp = 0, shopDiscount = 0;
// clase elegida: {hp,dmg,speed,regen,discount,blocks}
let pClass = null;
try { pClass = JSON.parse(localStorage.getItem("czs_class") || "null"); } catch (e) { pClass = null; }
if (!pClass) pClass = { id: "soldado" };
// bioma inicial (menú 🌍): dónde apareces en CRAFT y monturas; se guarda en este dispositivo
let spawnBiome = 3;
try {
  const sb = parseInt(localStorage.getItem("czs_biome") || "3", 10);
  if ([1, 3, 4, 5].includes(sb)) spawnBiome = sb;
} catch (e) {}
function biomeOpt() { return BIOME_OPTIONS.find((o) => o.code === spawnBiome) || BIOME_OPTIONS[0]; }
function paintBiomeBtns() {
  const box = $("playBiomeBtns"); if (!box) return;
  box.querySelectorAll("[data-biome]").forEach((b) => b.classList.toggle("sel", parseInt(b.dataset.biome, 10) === spawnBiome));
  const sub = $("playBiomeSub");
  if (sub) sub.textContent = "Dónde apareces en CRAFT y monturas — " + biomeOpt().icon + " " + biomeOpt().name;
}
// tienda: PV + fase entre oleadas
let shopHp = 100, shopMax = 100, shopPhase = false, shopT = 0, nextWaveT = 0, shopTab = "buy", shopCat = "todo";
// horno ZS/CRAFT: carne cruda -> cocinada (el horno del menú)
let rawMeat = 0, cookedMeat = 0, cookT = 0, cooking = null; // cooking: null | "meat" | "fish"
// hambre 0-100: se vacía con el tiempo (más al esprintar); come fruta/carne/pescado para recuperar salud
let hunger = 100; const hungerMax = 100; let hungerWarned = false, starveT = 0, barsT = 0;
let rawFish = 0, cookedFish = 0; // pesca: crudo del pez, cocinado en el horno
// espadas fabricables (todos los modos): daño y golpes restantes
const SWORDS = [
  { id: "wood", name: "Espada de madera", icon: "🗡", dmg: 2, hits: 60, cost: { 7: 6 } },
  { id: "stone", name: "Espada de piedra", icon: "🗡️", dmg: 3.2, hits: 120, cost: { 10: 8 } },
  { id: "iron", name: "Espada de hierro", icon: "⚔", dmg: 4.5, hits: 250, cost: { 15: 5, 4: 2 } },
  { id: "diamond", name: "Espada de diamante", icon: "💎", dmg: 7, hits: 500, cost: { 17: 4, 4: 2 } },
];
let swordTier = -1, swordLeft = 0; // -1 = puños
// refugio: cabaña buscable en la arena + kits construibles (tienda)
let shelterPos = null;
// ambiente por zona/bioma + Siren Head lejano (craft de noche, inofensivo)
let ambT = 0, siren = null, sirenWailT = 0, sirenToastDone = false;
// huellas/partículas al correr
let particles = [], footAcc = 0;
let runTime = 0;
const keys = {};
const input = { forward: false, back: false, left: false, right: false, jump: false, sneak: false, sprint: false };
let hotbar = [B.GRASS, B.DIRT, B.STONE, B.LOG, B.PLANKS, B.GLASS, B.BRICK, B.COBBLE, B.TORCH];
let selSlot = 0;
let dayTime = 0.35, dayCycle = true;
let spawnPoint = { x: 8, y: FLAT_H + 2, z: 8 };

// ---------- menú ----------
function hideAllModals() {
  for (const id of ["playPanel", "svClassPanel", "svSecretsPanel", "placePanel", "svMapsPanel", "lowPanel", "atlanPanel", "svShopPanel", "svSkillPanel", "zsOvenPanel"]) show($(id), false);
}
function openPlayPanel() {
  hideAllModals(); show($("playPanel"), true);
  paintBiomeBtns();
}
function wireMenu() {
  on($("mdPress"), "click", openPlayPanel);
  on($("startBtn"), "click", () => startGame("craft"));
  on($("svMenuBtn"), "click", () => openClassPanel("zs"));
  on($("digMenuBtn"), "click", () => startGame("dig"));
  on($("playCraftBtn"), "click", () => startGame("craft"));
  on($("playZsBtn"), "click", () => openClassPanel("zs"));
  on($("playDigBtn"), "click", () => startGame("dig"));
  on($("playRideBtn"), "click", () => startGame("ride"));
  // selector de bioma inicial (solo CRAFT y monturas: la arena/pozo tienen spawn fijo)
  document.querySelectorAll("#playBiomeBtns [data-biome]").forEach((b) => on(b, "click", () => {
    spawnBiome = parseInt(b.dataset.biome, 10) || 3;
    try { localStorage.setItem("czs_biome", String(spawnBiome)); } catch (e) {}
    paintBiomeBtns();
    toast(biomeOpt().icon + " Bioma: " + biomeOpt().name + " — " + biomeOpt().desc);
  }));
  // tienda y clase en el HUD de ZS
  on($("svShopBtn"), "click", () => openShop());
  on($("svClassBtn"), "click", () => openClassPanel(mode));
  on($("svM999ClassBtn"), "click", () => openClassPanel(mode));
  on($("svShopXBtn"), "click", () => closeShop());
  on($("svBuyBtn"), "click", () => { shopTab = "buy"; renderShop(); });
  on($("svSellBtn"), "click", () => { shopTab = "sell"; renderShop(); });
  on($("svClassXBtn"), "click", () => show($("svClassPanel"), false));
  on($("svClassStartBtn"), "click", confirmClass);
  on($("svClassGoBtn"), "click", confirmClass);
  on($("svClassReadyBtn"), "click", confirmClass);
  on($("playLanBtn"), "click", () => { if (window.lanRoom) window.lanRoom.open(); else toast("LAN no disponible"); });
  on($("playSkinBtn"), "click", () => show($("skinPanel"), true));
  on($("playXBtn"), "click", () => show($("playPanel"), false));
  on($("playDoneBtn"), "click", () => show($("playPanel"), false));
  for (const [id, tag] of [["playM1Btn", "M-1"], ["playM3Btn", "M-3"], ["playM999Btn", "M-999"], ["playM1000Btn", "M-1000"], ["playM77Btn", "M-77"], ["playM78Btn", "M-78"], ["playM79Btn", "M-79"], ["playMCrtrsBtn", "M-Crtrs"], ["playZsCraftBtn", "M-ZS"], ["playLowBtn", "LOW"], ["svM1000Btn", "M-1000"]]) {
    on($(id), "click", () => startGame(tag));
  }
  on($("svLoadXBtn"), "click", () => { loadToken++; cancelLoad = true; });
  on($("craftLoadXBtn"), "click", () => { loadToken++; cancelLoad = true; });
  on($("digBrief"), "click", () => show($("digBrief"), false)); // cartel del objetivo de Excava: se cierra tocándolo
  on($("resumeBtn"), "click", () => resumeGame());
  on($("respawnBtn2"), "click", () => respawn());
  on($("menuBtn"), "click", () => pauseGame());
  on($("flyBtn"), "click", () => { if (player) { player.fly = !player.fly; toast(player.fly ? "✈ Volar: SÍ" : "✈ Volar: no"); } });
  on($("dayBtn"), "click", () => { dayCycle = !dayCycle; toast(dayCycle ? "☀ Ciclo día/noche: SÍ" : "☀ Día fijo"); });
  on($("fsBtn"), "click", () => {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    } catch (e) {}
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if ($("weaponPanel") && !$("weaponPanel").hidden) { closeWeaponPanel(); return; }
      if ($("zsOvenPanel") && !$("zsOvenPanel").hidden) { closeOven(); return; }
      if ($("svShopPanel") && !$("svShopPanel").hidden) { closeShop(); return; }
      if ($("svClassPanel") && !$("svClassPanel").hidden) { show($("svClassPanel"), false); return; }
      if ($("playPanel") && !$("playPanel").hidden) show($("playPanel"), false);
      else if (running && !paused) pauseGame();
    }
    if ((e.key === "e" || e.key === "E") && running && !paused && spawnPoint.planet) {
      if ($("svShopPanel") && !$("svShopPanel").hidden) closeShop(); else openShop();
    }
    if (e.key === "p" || e.key === "P") { if (running) (paused ? resumeGame() : pauseGame()); }
    if (e.key === "f" || e.key === "F") { if (player && running && !paused) { player.fly = !player.fly; toast(player.fly ? "✈ Volar: SÍ" : "✈ Volar: no"); } }
    if (e.key === "h" || e.key === "H") {
      if (!running || paused) return;
      if ($("zsOvenPanel") && !$("zsOvenPanel").hidden) closeOven(); else openOven();
    }
    if (e.key === "t" || e.key === "T") { if (running && !paused && spawnPoint.planet) pointToShelter(); }
    if (e.key === "g" || e.key === "G") { if (running && !paused) { if ($("weaponPanel") && !$("weaponPanel").hidden) closeWeaponPanel(); else openWeaponPanel(); } }
  });
  // botones del horno + refugio + armas: viven en #quickBtns (columna derecha en
  // PC; en Android el contenedor sube a la barra superior — ver CSS #quickBtns)
  if (!$("quickBtns")) {
    const q = document.createElement("div");
    q.id = "quickBtns";
    document.body.appendChild(q);
  }
  if (!$("svOvenBtn")) {
    const mk = (id, txt, title, fn) => {
      const b = document.createElement("button");
      b.id = id; b.textContent = txt; b.title = title;
      b.style.cssText = "background:rgba(0,0,0,.55);color:#fff;border:2px solid rgba(255,155,46,.8);border-radius:8px;padding:6px 10px;cursor:pointer;font-size:15px";
      b.addEventListener("click", fn);
      $("quickBtns").appendChild(b);
      return b;
    };
    mk("svOvenBtn", "🔥 Horno", "Horno: cocinar carne (H)", () => { if ($("zsOvenPanel") && !$("zsOvenPanel").hidden) closeOven(); else openOven(); });
    mk("svShelterBtn", "🏠 Refugio", "Dónde está mi refugio (T)", () => pointToShelter());
    mk("svWeaponBtn", "🗡 Armas", "Espadas fabricables (G)", () => { if ($("weaponPanel") && !$("weaponPanel").hidden) closeWeaponPanel(); else openWeaponPanel(); });
  }
  // botón para cambiar de modo sin salir: Craft <-> Supervivencia (con monstruos)
  if (!$("modeSwitchBtn")) {
    const ms = document.createElement("button");
    ms.id = "modeSwitchBtn"; ms.title = "Cambiar de modo (Craft ↔ Supervivencia)";
    ms.style.cssText = "position:fixed;left:10px;top:64px;z-index:31;background:rgba(20,60,20,.72);color:#fff;border:2px solid rgba(125,255,154,.8);border-radius:10px;padding:7px 10px;cursor:pointer;font-size:14px";
    ms.hidden = true;
    ms.addEventListener("click", () => {
      if (!running || paused || dead) return;
      startGame(mode === "zs" ? "craft" : "zs");
    });
    document.body.appendChild(ms);
  }
}
function updateModeBtn() {
  const ms = $("modeSwitchBtn"); if (!ms) return;
  const vis = running && !paused && !dead && $("menu") && $("menu").hidden && $("death") && $("death").hidden;
  ms.hidden = !vis;
  if (vis) ms.textContent = mode === "zs" ? "🛠 Craft" : "⚔ ¡Horda!";
}

function pauseGame() {
  if (!running) return;
  paused = true;
  show($("menu"), true); show($("resumeBtn"), true);
  updateModeBtn();
  if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) {} }
}
function resumeGame() {
  if (!running) return;
  show($("menu"), false); show($("resumeBtn"), false);
  paused = false;
  updateModeBtn();
  lockPointer();
}
function lockPointer() {
  try {
    if (renderer && renderer.domElement && matchMedia("(pointer:fine)").matches && !document.pointerLockElement) {
      const p = renderer.domElement.requestPointerLock();
      if (p && p.catch) p.catch(() => { window.__noLock = true; });
    }
  } catch (e) { window.__noLock = true; }
}

// ---------- pantallas de carga (con progreso REAL: nunca se quedan fijas) ----------
async function driveLoadAsync(kind, steps, tok) {
  // kind: 'zs' | 'craft'. steps: lista de [etiqueta, fn].
  // El contador baja de 23/10 a 0 a medida que se completan pasos reales.
  // tok: si otro arranque lo invalida, esta carga se aborta en silencio.
  const scr = kind === "zs" ? $("svLoadScreen") : $("craftLoadScreen");
  const num = kind === "zs" ? $("svLoadNum") : $("craftLoadNum");
  const fill = kind === "zs" ? $("svLoadBarFill") : $("craftLoadBarFill");
  const stat = kind === "zs" ? $("svLoadStat") : $("craftLoadStat");
  const dbg = kind === "zs" ? $("svLoadDbg") : $("craftLoadDbg");
  cancelLoad = false;
  show(scr, true);
  const total = steps.length;
  const start = kind === "zs" ? 23 : 10;
  for (let i = 0; i < total; i++) {
    if (cancelLoad || tok !== loadToken) { show(scr, false); return false; }
    const [label, fn] = steps[i];
    if (stat) stat.textContent = label;
    if (dbg) { try { dbg.textContent = "paso " + (i + 1) + "/" + total + " · " + new Date().toLocaleTimeString(); } catch (e) {} }
    // progreso fino dentro del paso (el mallado informa por chunk: la barra no se queda muerta)
    const setProg = (frac) => {
      const overall = (i + Math.max(0, Math.min(1, frac))) / total;
      if (num) num.textContent = String(Math.round(start * (1 - overall)));
      if (fill) fill.style.width = Math.round(overall * 100) + "%";
    };
    const tStep = performance.now();
    if (window.blog) window.blog("▶ " + label);
    let slowN = 0; // si un paso tarda, que lo diga en vez de quedarse mudo
    const slowT = setInterval(() => { slowN++; if (window.blog) window.blog("⏳ " + label + " (" + (slowN * 10) + "s)…"); }, 10000);
    try { await fn(tok, setProg); } catch (e) { console.warn("[load]", label, e); if (window.blog) window.blog("⚠ " + label + ": " + String((e && e.message) || e).slice(0, 80)); }
    clearInterval(slowT);
    if (window.blog) window.blog("✔ " + label + " " + Math.round(performance.now() - tStep) + "ms");
    if (cancelLoad || tok !== loadToken) { show(scr, false); return false; }
    const left = Math.round(start * (1 - (i + 1) / total));
    if (num) num.textContent = String(left);
    if (fill) fill.style.width = Math.round(((i + 1) / total) * 100) + "%";
    // cede un frame para que la barra se pinte (con red de seguridad: si el
    // rAF no llega — pestaña en segundo plano, WebView raro — sigue igual)
    await new Promise((r) => {
      let done = false;
      const go = () => { if (!done) { done = true; r(); } };
      try { requestAnimationFrame(go); } catch (e) { go(); }
      setTimeout(go, 500);
    });
    if (cancelLoad || tok !== loadToken) { show(scr, false); return false; }
  }
  show(scr, false);
  return true;
}

// ---------- arranque de partida ----------
async function startGame(tag) {
  if (!booted) { toast("El núcleo aún carga… espera 2 s"); return; }
  const myTok = ++loadToken; // invalida cualquier carga anterior en curso
  try { const bl = $("bootLog"); if (bl) bl.hidden = false; } catch (e) {}
  if (window.blog) window.blog("arranque " + tag);
  if (isTouchDevice()) goFullscreen(); // gesto del botón = pantalla completa nativa
  hideAllModals(); show($("menu"), true);
  mode = tag;
  const isZS = tag === "zs" || tag === "M-79" || tag === "M-1" || tag === "M-Crtrs";
  const kind = isZS ? "zs" : "craft";
  if (isZS) show($("craftLoadScreen"), false); else show($("svLoadScreen"), false);
  // semilla del mundo: la arena (planeta, pozo, bolsillos M-*) vive en la semilla -1;
  // CRAFT y monturas usan el llano clásico (semilla 0). Mundo fresco por modo.
  const arena = tag !== "craft" && tag !== "ride";
  try { setWorldSeed(arena ? SV_SEED : 0); } catch (e) {}
  world = new World();
  try { meshPending = []; } catch (e) {} // mundo fresco: la cola vieja no vale
  if (player) player.world = world;
  for (const [k, m] of chunkMeshes) { if (chunkGroup) chunkGroup.remove(m); m.geometry.dispose(); }
  chunkMeshes.clear();
  const steps = [
    ["Iniciando música…", async () => {
      // la música es opcional: si la importación se cuelga (red lenta), se sigue sin ella
      try { await Promise.race([import("./music.js"), new Promise((r) => setTimeout(r, 12000))]); } catch (e) {}
    }],
    ["Cargando texturas…", async () => { await ensureAtlas(); }],
    ["Generando terreno…", async () => { await warmupChunks(spawnFor(tag)); }],
    ["Construyendo la arena…", async (tok, setProg) => { await buildInitialMeshes(tok, setProg); }],
    ["Despertando zombis…", async () => { await new Promise((r) => setTimeout(r, 30)); }],
  ];
  const ok = await driveLoadAsync(kind, steps, myTok);
  if (!ok || myTok !== loadToken) { if (myTok === loadToken) toast("Carga cancelada"); return; }
  beginPlay(tag);
}

function spawnFor(tag) {
  if (tag === "zs" || tag === "M-79" || tag === "M-1" || tag === "M-Crtrs") return { x: ARENA_CX + 6, y: ARENA_FLOOR + 2, z: ARENA_CZ + 6, planet: true };
  if (tag === "M-1000") return { x: SV_M1000_CX + 8, y: SV_M1000_FLOOR + 2, z: SV_M1000_CZ + 8 };
  if (tag === "dig") return { x: DIG_CX + 13, y: DIG_TOP + 2, z: DIG_CZ }; // en la pradera del borde (no encima del muro): ves la boca y bajas cuando quieras
  if (tag === "M-1" || tag === "M-3" || tag === "M-999") return { x: 600 + 8, y: FLAT_H + 2, z: 8 };
  // CRAFT y monturas: el spawn se busca en el bioma elegido en el menú (🌍)
  const bs = findBiomeSpawn(spawnBiome, 8, 20);
  if (bs) return bs;
  return { x: 8, y: FLAT_H + 3, z: 20 };
}

async function ensureAtlas() {
  if (atlasTex) return;
  try { await loadSprites(); } catch (e) { console.warn("sprites", e); }
  const cv = createAtlasCanvas();
  atlasTex = new THREE.CanvasTexture(cv);
  atlasTex.magFilter = THREE.NearestFilter;
  atlasTex.minFilter = THREE.NearestMipmapLinearFilter;
  atlasTex.colorSpace = THREE.SRGBColorSpace;
}

async function warmupChunks(sp) {
  if (!world) world = new World();
  // suelo bajo el spawn
  const gx = Math.floor(sp.x), gz = Math.floor(sp.z);
  let gy = sp.y;
  for (let y = Math.min(sp.y + 4, WORLD_H - 1); y > 0; y--) {
    if (isSolid(world.getBlock(gx, y, gz))) { gy = y + 1; break; }
  }
  spawnPoint = { x: sp.x + 0.5, y: gy + 0.01, z: sp.z + 0.5, planet: !!sp.planet };
}

function groundHeight(x, z, fromTop) {
  const top = fromTop === undefined ? WORLD_H - 1 : Math.min(WORLD_H - 1, Math.floor(fromTop));
  for (let y = top; y > 0; y--) {
    if (isSolid(world.getBlock(Math.floor(x), y, Math.floor(z)))) return y + 1;
  }
  return FLAT_H + 1;
}

async function buildInitialMeshes(tok, setProg) {
  ensureRenderer();
  if (!chunkGroup) { chunkGroup = new THREE.Group(); scene.add(chunkGroup); }
  const pcx = Math.floor(player ? player.pos.x / CHUNK : spawnPoint.x / CHUNK);
  const pcz = Math.floor(player ? player.pos.z / CHUNK : spawnPoint.z / CHUNK);
  // fase 1 (en la pantalla de carga): solo radio 2 — entras a jugar en ~1/3
  // del tiempo; el resto (hasta renderR) se encola y entra solo a 2/frame.
  const near = [], far = [];
  for (let dx = -renderR; dx <= renderR; dx++)
    for (let dz = -renderR; dz <= renderR; dz++)
      (Math.max(Math.abs(dx), Math.abs(dz)) <= 2 ? near : far).push([pcx + dx, pcz + dz]);
  near.sort((a, b) => (Math.hypot(a[0] - pcx, a[1] - pcz) - Math.hypot(b[0] - pcx, b[1] - pcz)));
  let n = 0, maxMs = 0;
  for (const [cx, cz] of near) {
    if (tok !== loadToken || cancelLoad) return; // arranque más nuevo (o ✕): parar
    const tC = performance.now();
    remeshChunk(cx, cz);
    const dC = performance.now() - tC;
    if (dC > maxMs) maxMs = Math.round(dC);
    n++;
    if (setProg && (n % 2 === 0 || n === near.length)) setProg(0.1 + 0.8 * (n / near.length));
    // cede cada 2 chunks para no congelar la barra ni el botón ✕
    if (n % 2 === 0) await new Promise((r) => setTimeout(r, 0));
  }
  // fase 2 (ya jugando): el resto entra por la cola de 2 chunks/frame
  far.sort((a, b) => (Math.hypot(a[0] - pcx, a[1] - pcz) - Math.hypot(b[0] - pcx, b[1] - pcz)));
  meshPending = far.filter(([cx, cz]) => !chunkMeshes.has(cx + "," + cz));
  if (window.blog) window.blog("mallado: " + n + " chunks, máx " + maxMs + "ms/chunk, +" + meshPending.length + " en cola");
  if (setProg) setProg(1);
}

function beginPlay(tag) {
  ensureRenderer();
  if (!player) player = new Player(world, new THREE.Vector3(spawnPoint.x, spawnPoint.y, spawnPoint.z));
  player.pos.set(spawnPoint.x, spawnPoint.y, spawnPoint.z);
  player.vel = { x: 0, y: 0, z: 0 };
  player.yaw = Math.PI * 0.25; player.pitch = -0.1;
  player.fly = tag === "M-ZS" || tag === "ride";
  player.planetUp = spawnPoint.planet ? { x: 0, y: 1, z: 0 } : null;
  applyClass();
  dead = false; hp = maxHp; wave = 0; coins = 0; xp = 0; level = 1;
  hunger = hungerMax; hungerWarned = false; starveT = 0;
  rawMeat = 0; cookedMeat = 0; rawFish = 0; cookedFish = 0; cooking = null; cookT = 0;
  swordTier = -1; swordLeft = 0; // cada partida empieza a puños
  shopHp = shopMax = 100; shopPhase = false; runTime = 0;
  dogSpawned = false; craftNightMsg = false; craftNightT = 10; // perritos + noche frescos
  clearZombies();
  // refugio buscable: cabaña con baliza cerca del spawn (solo arena ZS)
  shelterPos = null;
  if (spawnPoint.planet) {
    try { shelterPos = buildShelterAt(Math.round(spawnPoint.x) + 16, Math.round(spawnPoint.z) + 12); } catch (e) { shelterPos = null; }
  }
  show($("menu"), false); show($("death"), false);
  show($("hud"), true);
  // HUD de ZS visible solo en la arena
  show($("svBar"), !!spawnPoint.planet);
  show($("svShopBtn"), !!spawnPoint.planet);
  show($("svClassBtn"), !!spawnPoint.planet);
  show($("svShopHp"), !!spawnPoint.planet);
  show($("beltGold"), !!spawnPoint.planet);
  if ($("beltGold")) $("beltGold").hidden = false;
  running = true; paused = false;
  updateModeBtn();
  if (window.blog) window.blog("▶ jugando: " + tag);
  try { setTimeout(() => { const el = $("bootLog"); if (el && running && !paused) el.hidden = true; }, 8000); } catch (e) {}
  buildHotbar(); updateViewItem();
  keepAwake();
  portraitOk = false; portraitPaused = false; // cada partida arranca en horizontal
  updateOrientation();
  if (isTouchDevice() && !dead && spawnPoint.planet && window.innerHeight > window.innerWidth) {
    setTimeout(() => toast("🔄 Gira el móvil (horizontal) para ver más campo"), 6000);
  }
  import("./skins.js").then((m) => { try { m.paintPaperDoll(); } catch (e) {} }).catch(() => {}); // muñeco "Tú" del HUD
  toast(tag === "zs" ? "⚔ ¡Sobrevive a la horda!" : tag === "dig" ? "⛏ Excava hacia abajo…" : "⛏ ¡A construir!");
  // cartel del objetivo en EXCAVA (qué hay que hacer y cómo volver a subir)
  const dg = $("digBrief");
  if (dg) {
    if (tag === "dig") {
      const touch = typeof isTouchDevice === "function" && isTouchDevice();
      dg.innerHTML = "⛏ <b>EXCAVA PARA SOBREVIVIR</b> — baja por el tubo hasta el fondo: la mena mejora con la profundidad (💎 diamante y 💠 esmeralda abajo del todo). Para volver a subir, salta" + (touch ? " (botón ⤒)" : " (Espacio)") + ": aquí el salto es ×8.<br><small>" + (touch ? "joystick moverte · ⛏ romper · ▣ poner · toca para cerrar" : "WASD moverte · clic romper · 1-9 elegir bloque · toca para cerrar") + "</small>";
      dg.hidden = false;
      clearTimeout(dg._t); dg._t = setTimeout(() => { dg.hidden = true; }, 25000);
    } else dg.hidden = true;
  }
  if (tag === "craft" || tag === "ride") setTimeout(() => toast("🏹 Arco de caza listo: clic para disparar y cazar"), 2500);
  if ((tag === "craft" || tag === "ride") && spawnBiome !== 3) setTimeout(() => toast(biomeOpt().icon + " Apareces en: " + biomeOpt().name + " — " + biomeOpt().desc), 4500);
  if (spawnPoint.planet && shelterPos) setTimeout(() => toast("🏠 Hay un REFUGIO con baliza cerca — pulsa T para localizarlo · dentro te curas y aguantas el doble"), 4000);
  if (spawnPoint.planet) setTimeout(() => { ensureOvenPanel(); renderOven(); }, 1000);
  try {
    const c = parseInt(localStorage.getItem("czs_plays") || "0", 10) + 1;
    localStorage.setItem("czs_plays", String(c));
    if ($("playCount")) $("playCount").textContent = "🎮 Partidas: " + c;
  } catch (e) {}
  lockPointer();
  hud();
  const svT = $("svTimer"); if (svT && spawnPoint.planet) svT.hidden = false;
  if (spawnPoint.planet) nextWave();
}

// ---------- renderer + meshing ----------
function ensureRenderer() {
  if (renderer) return;
  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.domElement.id = "gameView";
  renderer.domElement.style.cssText = "position:fixed;inset:0;z-index:0;";
  document.body.prepend(renderer.domElement);
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87b5e5);
  scene.fog = new THREE.Fog(0x87b5e5, 40, 160);
  camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 600);
  const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x6a5a40, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2d0, 1.1);
  sun.position.set(60, 100, 30);
  scene.add(sun);
  scene.userData.sun = sun; scene.userData.hemi = hemi;
  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
  buildViewmodel();
  wirePointer();
  wireTouch();
  requestAnimationFrame(tick);
}

const FACES = [
  { d: [0, 1, 0], c: [[0, 1, 0], [0, 1, 1], [1, 1, 1], [0, 1, 0], [1, 1, 1], [1, 1, 0]], shade: 1.0, t: 0 },
  { d: [0, -1, 0], c: [[0, 0, 0], [1, 0, 1], [0, 0, 1], [0, 0, 0], [1, 0, 0], [1, 0, 1]], shade: 0.55, t: 1 },
  { d: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 0, 1], [1, 1, 0], [1, 1, 1]], shade: 0.8, t: 2 },
  { d: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 0, 0], [0, 1, 1], [0, 1, 0]], shade: 0.8, t: 2 },
  { d: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 0, 1], [1, 1, 1], [0, 1, 1]], shade: 0.7, t: 2 },
  { d: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0]], shade: 0.7, t: 2 },
];
function tileUV(tile) {
  const cols = 16, rows = 4;
  const c = tile % cols, r = Math.floor(tile / cols);
  const x0 = c / cols, x1 = (c + 1) / cols;
  const y1 = 1 - r / rows, y0 = 1 - (r + 1) / rows;
  return [x0, y0, x1, y1];
}
function remeshChunk(cx, cz) {
  const key = cx + "," + cz;
  const old = chunkMeshes.get(key);
  if (old) { chunkGroup.remove(old); old.geometry.dispose(); chunkMeshes.delete(key); }
  const pos = [], nrm = [], uv = [], col = [], idx = [];
  // datos locales 3x3 para vecinos rápidos
  const datas = {};
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const k = (cx + dx) + "," + (cz + dz);
    let c = world.chunks.get(k);
    if (!c) c = world.getChunk(cx + dx, cz + dz);
    datas[dx + "," + dz] = c;
  }
  const diffs = world.diffs;
  const hasDiffs = diffs.size > 0; // mundo fresco: sin edictos que buscar
  const ccx0 = cx * CHUNK, ccz0 = cz * CHUNK;
  function getFast(x, y, z) {
    if (y < 0) return B.BEDROCK;
    if (y >= WORLD_H) return B.AIR;
    if (hasDiffs) {
      const d = diffs.get(x + "," + y + "," + z);
      if (d !== undefined) return d;
    }
    const lx = x - ccx0, lz = z - ccz0;
    if (lx >= 0 && lx < CHUNK && lz >= 0 && lz < CHUNK) return base[(y * CHUNK + lz) * CHUNK + lx];
    const ccx = Math.floor(x / CHUNK), ccz = Math.floor(z / CHUNK);
    const arr = datas[(ccx - cx) + "," + (ccz - cz)];
    if (!arr) return B.AIR;
    return arr[(y * CHUNK + (z - ccz * CHUNK)) * CHUNK + (x - ccx * CHUNK)];
  }
  // rango vertical: recorta aire hasta el primer/último sólido de este chunk
  let yMin = WORLD_H, yMax = 0;
  const base = datas["0,0"];
  for (let lx = 0; lx < CHUNK; lx += 2) for (let lz = 0; lz < CHUNK; lz += 2) {
    for (let y = 0; y < WORLD_H; y += 4) {
      const id = base[(y * CHUNK + lz) * CHUNK + lx];
      if (id !== B.AIR) { if (y < yMin) yMin = y; if (y > yMax) yMax = y; }
    }
  }
  if (yMax === 0) return; // chunk vacío
  yMin = Math.max(0, yMin - 4); yMax = Math.min(WORLD_H - 1, yMax + 4);
  for (let y = yMin; y <= yMax; y++) {
    for (let lx = 0; lx < CHUNK; lx++) for (let lz = 0; lz < CHUNK; lz++) {
      const id = base[(y * CHUNK + lz) * CHUNK + lx];
      if (id === B.AIR) continue;
      const x = cx * CHUNK + lx, z = cz * CHUNK + lz;
      for (const f of FACES) {
        const nb = getFast(x + f.d[0], y + f.d[1], z + f.d[2]);
        if (isOpaque(nb)) continue;
        const tile = faceTile(id, f.t);
        const [u0, v0, u1, v1] = tileUV(tile);
        const corners = f.c;
        const uvs = [[u0, v0], [u1, v0], [u1, v1], [u0, v0], [u1, v1], [u0, v1]];
        const b = pos.length / 3;
        for (let k = 0; k < 6; k++) {
          pos.push(x + corners[k][0], y + corners[k][1], z + corners[k][2]);
          nrm.push(f.d[0], f.d[1], f.d[2]);
          uv.push(uvs[k][0], uvs[k][1]);
          col.push(f.shade, f.shade, f.shade);
        }
        for (let k = 0; k < 6; k++) idx.push(b + k);
      }
    }
  }
  if (!idx.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  if (!chunkMat) chunkMat = new THREE.MeshLambertMaterial({ map: atlasTex, vertexColors: true, alphaTest: 0.5 });
  const m = new THREE.Mesh(g, chunkMat);
  m.matrixAutoUpdate = false;
  chunkGroup.add(m);
  chunkMeshes.set(key, m);
}
let chunkMat = null; // un solo material para todos los chunks (81 programas menos)

// ---------- puntero / táctil ----------
function wirePointer() {
  const el = renderer.domElement;
  document.addEventListener("mousemove", (e) => {
    if (paused || !running) return;
    if (document.pointerLockElement === el) {
      player.yaw -= e.movementX * 0.0026;
      player.pitch -= e.movementY * 0.0026;
    } else if (window.__noLock && (e.buttons & 1) && e.target === el) {
      player.yaw -= e.movementX * 0.004;
      player.pitch -= e.movementY * 0.004;
    } else return;
    player.pitch = Math.max(-1.55, Math.min(1.55, player.pitch));
  });
  document.addEventListener("pointerlockerror", () => { window.__noLock = true; });
  el.addEventListener("click", () => { if (running && !paused && !window.__noLock) lockPointer(); });
  el.addEventListener("mousedown", (e) => {
    if (!running || paused || dead) return;
    if (Date.now() - (window.__lastTouchT || 0) < 600) return; // ratón sintético tras un toque: el tap ya disparó su acción
    if (document.pointerLockElement !== el && matchMedia("(pointer:fine)").matches && !window.__noLock) return;
    if (e.button === 0) breakBlock();
    else if (e.button === 2) placeBlock();
  });
  el.addEventListener("contextmenu", (e) => e.preventDefault());
  document.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (e.code === "Space") input.jump = true;
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") input.sneak = true;
    if (e.code.startsWith("Digit")) {
      const n = parseInt(e.code.slice(5), 10);
      if (n >= 1 && n <= 9) { selSlot = n - 1; buildHotbar(); }
    }
  });
  document.addEventListener("keyup", (e) => {
    keys[e.code] = false;
    if (e.code === "Space") input.jump = false;
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") input.sneak = false;
  });
  document.addEventListener("pointerlockchange", () => {
    if (document.pointerLockElement !== el && running && !paused && matchMedia("(pointer:fine)").matches && !dead) {
      // al perder el puntero se pausa (como el original con resumeBtn)
      pauseGame();
    }
  });
  window.addEventListener("wheel", (e) => {
    if (!running || paused) return;
    selSlot = (selSlot + (e.deltaY > 0 ? 1 : 8)) % 9;
    buildHotbar(); updateViewItem();
  }, { passive: true });
}
function wireTouch() {
  const joy = $("joy"), knob = $("joyKnob"), view = $("touchView");
  let joyId = null, lookId = null, lx = 0, ly = 0, tapCand = null; // tap = toque corto sin arrastrar -> acción al centro
  const TAP_MS = 350, TAP_PX = 14;
  const noTapZone = (tgt) => !!(tgt && tgt.closest && tgt.closest("#touchBtns,#joy,#hotbar,#quickBtns,button,#menu,#skinPanel,#touchUI button"));
  window.addEventListener("touchstart", (e) => {
    if (!running || paused || dead) return;
    for (const t of e.changedTouches) {
      if (noTapZone(e.target)) continue; // botones/joystick/menús: no son taps de acción
      tapCand = { id: t.identifier, x: t.clientX, y: t.clientY, t: Date.now() };
      window.__tapDbg = window.__tapDbg || { starts: 0, ends: 0, fired: 0, nofire: "" };
      window.__tapDbg.starts++;
    }
  }, { passive: true });
  const setKnob = (dx, dy) => { if (knob) knob.style.transform = `translate(${dx}px,${dy}px)`; };
  if (joy) {
    joy.addEventListener("touchstart", (e) => { joyId = e.changedTouches[0].identifier; e.preventDefault(); }, { passive: false });
    window.addEventListener("touchmove", (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === joyId) {
          const r = joy.getBoundingClientRect();
          let dx = t.clientX - (r.left + r.width / 2), dy = t.clientY - (r.top + r.height / 2);
          const m = Math.hypot(dx, dy) || 1, max = 44;
          if (m > max) { dx = (dx / m) * max; dy = (dy / m) * max; }
          setKnob(dx, dy);
          input.forward = input._tF = dy < -12; input.back = input._tB = dy > 12;
          input.left = input._tL = dx < -12; input.right = input._tR = dx > 12;
        } else if (t.identifier === lookId && player) {
          player.yaw -= (t.clientX - lx) * 0.006;
          player.pitch = Math.max(-1.55, Math.min(1.55, player.pitch - (t.clientY - ly) * 0.006));
          lx = t.clientX; ly = t.clientY;
        }
      }
    }, { passive: true });
    window.addEventListener("touchend", (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === joyId) { joyId = null; setKnob(0, 0); input._tF = input._tB = input._tL = input._tR = input.forward = input.back = input.left = input.right = false; }
        if (t.identifier === lookId) lookId = null;
        window.__lastTouchT = Date.now(); // todo toque tapa el ratón sintético que viene detrás
        if (tapCand && t.identifier === tapCand.id) {
          const dt = Date.now() - tapCand.t;
          const moved = Math.hypot(t.clientX - tapCand.x, t.clientY - tapCand.y);
          const ok = dt < TAP_MS && moved < TAP_PX && running && !paused && !dead;
          tapCand = null;
          window.__tapDbg = window.__tapDbg || { starts: 0, ends: 0, fired: 0, nofire: "" };
          window.__tapDbg.ends++;
          // toque corto sin arrastrar en la vista 3D = acción al centro (romper/atacar/disparar)
          if (ok) { window.__tapDbg.fired++; breakBlock(); }
          else window.__tapDbg.nofire = `dt=${Math.round(dt)} moved=${moved.toFixed(1)} run=${running} pau=${paused} dead=${dead}`;
        }
      }
    });
    window.addEventListener("touchcancel", () => { tapCand = null; lookId = null; });
  }
  if (view) {
    view.addEventListener("touchstart", (e) => {
      const t = e.changedTouches[0];
      lookId = t.identifier; lx = t.clientX; ly = t.clientY;
    }, { passive: true });
  }
  on($("jumpBtn"), "touchstart", (e) => { input.jump = true; e.preventDefault(); });
  on($("jumpBtn"), "touchend", () => (input.jump = false));
  on($("breakBtn"), "touchstart", (e) => { e.preventDefault(); if (!paused) breakBlock(); });
  on($("placeBtn"), "touchstart", (e) => { e.preventDefault(); if (!paused) placeBlock(); });
  on($("fireBtn"), "touchstart", (e) => { e.preventDefault(); if (!paused) breakBlock(); });
  on($("invTouchBtn"), "touchstart", (e) => { e.preventDefault(); cycleHotbar(); });
}
function cycleHotbar() { selSlot = (selSlot + 1) % 9; buildHotbar(); }

// ---------- brazo del jugador en primera persona ----------
// Antebrazo + bloque que llevas en la mano (color según el slot elegido).
const BLOCK_COLORS = {
  [B.GRASS]: 0x6cc24a, [B.DIRT]: 0x8a5f3c, [B.STONE]: 0x828282, [B.LOG]: 0x6e5128,
  [B.LEAVES]: 0x2f9e44, [B.SAND]: 0xddd29b, [B.PLANKS]: 0xb08a4f, [B.GLASS]: 0xbfe9ff,
  [B.BRICK]: 0xa34a38, [B.COBBLE]: 0x7a7a7a, [B.BEDROCK]: 0x333333, [B.TORCH]: 0xffd94d,
  [B.IRON]: 0xd8a077, [B.GOLD]: 0xf5c542, [B.DIAMOND]: 0x5ef2e0,
};
let vmGroup = null, vmItem = null, swingT = 0, bobT = 0;
function buildViewmodel() {
  if (vmGroup || !camera || !scene) return;
  try { scene.add(camera); } catch (e) {}
  vmGroup = new THREE.Group();
  const arm = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.11, 0.42),
    new THREE.MeshLambertMaterial({ color: 0xd9a066 }) // manga/tono de piel
  );
  arm.position.set(0.3, -0.3, -0.42);
  arm.rotation.x = 0.25;
  const sleeve = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.13, 0.2),
    new THREE.MeshLambertMaterial({ color: 0x3a6ea5 }) // manga azul
  );
  sleeve.position.set(0.3, -0.29, -0.18);
  sleeve.rotation.x = 0.25;
  vmItem = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.15, 0.15),
    new THREE.MeshLambertMaterial({ color: 0x6cc24a })
  );
  vmItem.position.set(0.36, -0.24, -0.62);
  vmItem.rotation.set(0.4, 0.6, 0);
  vmGroup.add(arm, sleeve, vmItem);
  camera.add(vmGroup);
  updateViewItem();
}
function updateViewItem() {
  if (!vmItem) return;
  if (clubTime > 0) { vmItem.material.color.setHex(0x5a3a1e); vmItem.material.emissive.setHex(0x000000); return; } // garrote en mano
  if (swordTier >= 0) { // espada en mano según tier
    vmItem.material.color.setHex([0x9a6a3a, 0x8a8a8a, 0xd8d8d8, 0x5ef2e0][swordTier] || 0x999999);
    vmItem.material.emissive.setHex(swordTier === 3 ? 0x0a4440 : 0x000000);
    return;
  }
  const c = BLOCK_COLORS[hotbar[selSlot]];
  vmItem.material.color.setHex(c === undefined ? 0x999999 : c);
  vmItem.material.emissive.setHex(hotbar[selSlot] === B.TORCH ? 0x664400 : 0x000000);
}
function tickViewmodel(dt, moving) {
  if (!vmGroup) return;
  // en táctil el brazo se trae al centro (en PC sigue a la derecha como siempre)
  const touchUI = document.body.classList.contains("android") || document.body.classList.contains("touch");
  vmGroup.position.x = touchUI ? -0.18 : 0;
  if (moving) bobT += dt * 9; // balanceo al andar
  if (swingT > 0) {
    swingT -= dt;
    const k = Math.max(0, swingT) / 0.28; // 1 -> 0
    const punch = Math.sin(k * Math.PI);
    vmGroup.position.z = -punch * 0.22; // puñetazo hacia adelante
    vmGroup.position.y = Math.sin(bobT) * 0.025 - punch * 0.08;
  } else { vmGroup.position.z = 0; vmGroup.position.y = Math.sin(bobT) * 0.025; }
}
// ---------- romper / poner ----------
const _rc = { t: 0 };
function rayVoxel(maxD = 8) {
  const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0, "YXZ"));
  const o = { x: player.pos.x, y: player.pos.y + player.eyeY(), z: player.pos.z };
  let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z);
  const stx = Math.sign(dir.x), sty = Math.sign(dir.y), stz = Math.sign(dir.z);
  const tdx = stx !== 0 ? Math.abs(1 / dir.x) : 1e9;
  const tdy = sty !== 0 ? Math.abs(1 / dir.y) : 1e9;
  const tdz = stz !== 0 ? Math.abs(1 / dir.z) : 1e9;
  let tmx = stx !== 0 ? (stx > 0 ? (x + 1 - o.x) * tdx : (o.x - x) * tdx) : 1e9;
  let tmy = sty !== 0 ? (sty > 0 ? (y + 1 - o.y) * tdy : (o.y - y) * tdy) : 1e9;
  let tmz = stz !== 0 ? (stz > 0 ? (z + 1 - o.z) * tdz : (o.z - z) * tdz) : 1e9;
  let nx = 0, ny = 0, nz = 0, t = 0;
  for (let i = 0; i < 64; i++) {
    if (tmx < tmy && tmx < tmz) { x += stx; t = tmx; tmx += tdx; nx = -stx; ny = 0; nz = 0; }
    else if (tmy < tmz) { y += sty; t = tmy; tmy += tdy; nx = 0; ny = -sty; nz = 0; }
    else { z += stz; t = tmz; tmz += tdz; nx = 0; ny = 0; nz = -stz; }
    if (t > maxD) return null;
    const id = world.getBlock(x, y, z);
    if (id !== B.AIR && id !== B.WATER) return { x, y, z, nx, ny, nz, id };
  }
  return null;
}
function breakBlock() {
  if (!world || !player) return;
  const craftBow = !spawnPoint.planet; // en CRAFT el arco de caza es infinito
  if ((bowTime > 0 || craftBow) && running && !paused) shootPlayerArrow(); // el clic también dispara
  // primero bichos (clic en enemigo = golpe)
  if (hitMob()) return;
  const h = rayVoxel();
  if (!h) return;
  if (h.id === B.BEDROCK) { toast("⛏ Irrompible"); return; }
  swingT = 0.28;
  S("dig", h.id); S("break");
  world.setBlock(h.x, h.y, h.z, B.AIR);
  spawnBreakBurst(h.x, h.y, h.z, BLOCK_COLORS[h.id] === undefined ? 0x999999 : BLOCK_COLORS[h.id]); // escombro en la cruz
  queueRemeshAround(h.x, h.z);
  dropPickup("block:" + h.id, h.x + 0.5, h.y + 0.45, h.z + 0.5); // cae al suelo: acércate y lo atrapas
  // talar un árbol tira fruta: tronco 35%, hojas 20% (manzana/naranja/durazno curan al recoger)
  if (h.id === B.LOG || h.id === B.LEAVES) {
    const p = h.id === B.LOG ? 0.35 : 0.20;
    if (Math.random() < p) {
      const f = ["apple", "orange", "peach"][Math.floor(Math.random() * 3)];
      dropPickup("fruit:" + f, h.x + 0.5, h.y + 0.6, h.z + 0.5);
    }
  }
  // al talar el tronco la copa se pudre: las hojas sin tronco cerca se caen (con algo de fruta)
  if (h.id === B.LOG) decayLeaves(h.x, h.y, h.z);
}
// las hojas aguantan solo si hay un tronco a 5 o menos (por las hojas): si talaste el tronco,
// la copa entera se deshace en vez de quedarse flotando. Respeta lo que TÚ plantaste (está en diffs).
function decayLeaves(bx, by, bz) {
  const R = 6, SUP = 5;
  const logs = [], leaves = [];
  for (let x = bx - R; x <= bx + R; x++) for (let y = Math.max(1, by - R); y <= Math.min(WORLD_H - 1, by + R); y++) for (let z = bz - R; z <= bz + R; z++) {
    const id = world.getBlock(x, y, z);
    if (id === B.LOG) logs.push([x, y, z]);
    else if (id === B.LEAVES && !world.diffs.has(x + "," + y + "," + z)) leaves.push([x, y, z]);
  }
  if (!leaves.length) return;
  const sup = new Set();
  if (logs.length) {
    const seen = new Set(logs.map(([x, y, z]) => x + "," + y + "," + z));
    const q = logs.map(([x, y, z]) => [x, y, z, 0]);
    let qi = 0;
    while (qi < q.length) {
      const [x, y, z, d] = q[qi++];
      if (d >= SUP) continue;
      for (const [ox, oy, oz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        const k2 = (x + ox) + "," + (y + oy) + "," + (z + oz);
        if (seen.has(k2)) continue;
        const id2 = world.getBlock(x + ox, y + oy, z + oz);
        if (id2 === B.LOG || id2 === B.LEAVES) { seen.add(k2); sup.add(k2); q.push([x + ox, y + oy, z + oz, d + 1]); }
      }
    }
  }
  const chunks = new Set();
  for (const [x, y, z] of leaves) {
    if (sup.has(x + "," + y + "," + z)) continue;
    world.setBlock(x, y, z, B.AIR);
    chunks.add(Math.floor(x / CHUNK) + "," + Math.floor(z / CHUNK));
    if (Math.random() < 0.08) {
      const f = ["apple", "orange", "peach"][Math.floor(Math.random() * 3)];
      dropPickup("fruit:" + f, x + 0.5, y + 0.5, z + 0.5);
    }
  }
  for (const k of chunks) { const [cx, cz] = k.split(",").map(Number); remeshChunk(cx, cz); }
  // lo que estaba posado sobre las hojas caídas vuelve a caer (nada flotando)
  for (const p of pickups) {
    if ((isBlockKind(p.kind) || isFruitKind(p.kind)) && p.landed) {
      const b = world.getBlock(Math.floor(p.mesh.position.x), Math.floor(p.mesh.position.y - 0.2), Math.floor(p.mesh.position.z));
      if (!isSolid(b)) { p.landed = false; p.vy = 0; p.vx = (Math.random() - 0.5) * 1.5; p.vz = (Math.random() - 0.5) * 1.5; }
    }
  }
}
function placeBlock() {
  if (!world || !player) return;
  const h = rayVoxel();
  if (!h) return;
  const x = h.x + h.nx, y = h.y + h.ny, z = h.z + h.nz;
  if (world.getBlock(x, y, z) !== B.AIR) return;
  // no poner dentro del jugador
  const p = player.pos;
  if (x === Math.floor(p.x) && (y === Math.floor(p.y) || y === Math.floor(p.y + 1)) && z === Math.floor(p.z)) return;
  S("place");
  swingT = 0.28;
  world.setBlock(x, y, z, hotbar[selSlot]);
  spawnBreakBurst(x, y, z, BLOCK_COLORS[hotbar[selSlot]] === undefined ? 0x999999 : BLOCK_COLORS[hotbar[selSlot]]); // polvillo en la cruz
  queueRemeshAround(x, z);
}
function queueRemeshAround(x, z) {
  const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
  remeshChunk(cx, cz);
  if (x - cx * CHUNK === 0) remeshChunk(cx - 1, cz);
  if (x - cx * CHUNK === CHUNK - 1) remeshChunk(cx + 1, cz);
  if (z - cz * CHUNK === 0) remeshChunk(cx, cz - 1);
  if (z - cz * CHUNK === CHUNK - 1) remeshChunk(cx, cz + 1);
}

// ---------- inventario mínimo / hotbar ----------
const inv = {};
function gainBlock(id) {
  inv[id] = (inv[id] || 0) + 1;
  if ($("invTotals")) $("invTotals").textContent = Object.values(inv).reduce((a, b) => a + b, 0) + " bloques";
  updateHotbarCounts(); // el recuadro se colorea en cuanto tiene algo
}
function updateHotbarCounts() {
  const bar = $("hotbar"); if (!bar || !bar.children.length) return;
  hotbar.forEach((id, i) => {
    const d = bar.children[i]; if (!d) return;
    const n = inv[id] || 0;
    d.classList.toggle("full", n > 0); // con objetos: verde; vacío: gris
    let c = d.querySelector(".cnt");
    if (n > 0) {
      if (!c) { c = document.createElement("i"); c.className = "cnt"; d.appendChild(c); }
      if (c.textContent !== String(n)) c.textContent = n;
    } else if (c) c.remove();
  });
}
function buildHotbar() {
  const bar = $("hotbar"); if (!bar) return;
  bar.innerHTML = "";
  const names = BLOCK_NAMES;
  hotbar.forEach((id, i) => {
    const d = document.createElement("div");
    d.className = "slot" + (i === selSlot ? " sel" : "") + ((inv[id] || 0) > 0 ? " full" : "");
    d.title = names[id] || ("Bloque " + id);
    const n = inv[id] || 0;
    d.innerHTML = `<span>${i + 1}</span><b style="font-size:11px">${shortName(id)}</b>` + (n > 0 ? `<i class="cnt">${n}</i>` : "");
    d.addEventListener("pointerdown", (e) => { e.preventDefault(); selSlot = i; buildHotbar(); updateViewItem(); });
    bar.appendChild(d);
  });
  const sel = $("selName");
  if (sel) { sel.textContent = names[hotbar[selSlot]] || ""; sel.style.opacity = "1"; clearTimeout(sel._t); sel._t = setTimeout(() => (sel.style.opacity = "0"), 1200); }
}
function shortName(id) {
  if (id === B.LOG) return "Tronco"; // "Tronco de roble" no cabe en el recuadro
  const n = BLOCK_NAMES[id] || "?";
  return n.length > 8 ? n.slice(0, 8) : n;
}

// ---------- sonidos (procedurales, sin archivos) ----------
let sfxMod = null;
function S(fn, ...a) {
  try {
    (sfxMod ? Promise.resolve(sfxMod) : import("./audio.js").then((m) => (sfxMod = m))).then((m) => {
      try { const f = m.sfx[fn]; if (f) f.call(m.sfx, ...a); } catch (e) {}
    }).catch(() => {});
  } catch (e) {}
}
// ---------- ambiente por zona/bioma + Siren Head lejano ----------
// cama de sonido según dónde estés: agua, cueva, arena ZS o bioma (1/3/4/5) + día/noche
function playAmbient(night) {
  if (!player || !world) return;
  if (player.inWater) { S("ambient", "water", night); return; }
  if (player.pos.y < 70) { S("ambient", "cave", night); return; }
  if (spawnPoint.planet) { S("ambient", "arena", night); return; }
  let code = 3;
  try { code = biomeAt(Math.floor(player.pos.x), Math.floor(player.pos.z)); } catch (e) {}
  S("ambient", code, night);
}
// Siren Head: gigante escuálido de ~20 bloques con dos bocinas y luces rojas.
// Solo sale de noche en CRAFT, a lo lejos: NO ataca, NO se acerca, NO se le
// puede pegar (no está en zombies[]: clics y flechas lo ignoran). Si te acercas
// a menos de 45 bloques se esfuma y reaparece a ~60 en otra dirección.
function buildSirenHead() {
  const g = new THREE.Group();
  const dark = new THREE.MeshBasicMaterial({ color: 0x232833 });
  const darker = new THREE.MeshBasicMaterial({ color: 0x161a21 });
  const add = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); g.add(m); return m; };
  add(1.0, 12, 1.0, dark, -0.8, 6, 0); // piernas larguísimas
  add(1.0, 12, 1.0, dark, 0.8, 6, 0);
  add(2.0, 8, 1.1, darker, 0, 16, 0); // torso escuálido
  const armL = add(0.7, 9, 0.7, dark, -1.7, 15, 0); // brazos caídos
  const armR = add(0.7, 9, 0.7, dark, 1.7, 15, 0);
  add(0.8, 1.8, 0.8, dark, 0, 20.9, 0); // cuello
  const head = add(1.6, 1.4, 1.6, darker, 0, 22.4, 0); // cabeza
  const hornM = new THREE.MeshBasicMaterial({ color: 0x23262e });
  add(2.6, 1.2, 1.2, hornM, -2.1, 22.9, 0); // bocinas
  add(2.6, 1.2, 1.2, hornM, 2.1, 22.9, 0);
  const lampM = new THREE.MeshBasicMaterial({ color: 0xff2222 });
  const lampL = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), lampM);
  lampL.position.set(-3.45, 22.9, 0); g.add(lampL);
  const lampR = lampL.clone(); lampR.position.x = 3.45; g.add(lampR);
  g.userData.lampL = lampL; g.userData.lampR = lampR; g.userData.blink = false;
  g.userData.armL = armL; g.userData.armR = armR; g.userData.head = head;
  return g;
}
// claro para el Siren Head: suelo seco sin troncos en ±6 y camino hasta ti con
// pocos árboles (que se le vea de verdad, no tras una pared de copas)
function sirenSpot(px, pz) {
  for (let tries = 0; tries < 8; tries++) {
    const a = Math.random() * Math.PI * 2, r = 52 + Math.random() * 10;
    const x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r;
    if (terrainHeight(x, z) <= SEA) continue; // en seco, no dentro del mar
    let bad = false;
    for (let ax = x - 6; ax <= x + 6 && !bad; ax++)
      for (let az = z - 6; az <= z + 6; az++) if (treeAt(ax, az)) { bad = true; break; }
    if (bad) continue;
    let trees = 0;
    for (let t = 0.1; t < 1; t += 0.05) {
      if (treeAt(px + (x - px) * t, pz + (z - pz) * t)) { trees++; if (trees > 3) break; }
    }
    if (trees > 3) continue;
    return { x, z };
  }
  const a = Math.random() * Math.PI * 2, r = 55 + Math.random() * 7;
  return { x: px + Math.cos(a) * r, z: pz + Math.sin(a) * r };
}
function tickSiren(dt, active) {
  if (!active || !player || !scene) {
    if (siren) { try { scene && scene.remove(siren.g); } catch (e) {} siren = null; }
    sirenToastDone = false;
    return;
  }
  if (!siren) {
    // aparece al caer la noche, a lo lejos (dentro de la zona mallada para que se vea)
    const s = sirenSpot(player.pos.x, player.pos.z);
    const g = buildSirenHead();
    g.position.set(s.x, groundHeight(s.x, s.z, WORLD_H - 1), s.z);
    scene.add(g);
    siren = { g, humT: 0, moveT: 5 + Math.random() * 4, twitchT: 2 + Math.random() * 3, twitch: 0 };
    sirenWailT = 2 + Math.random() * 4;
    if (!sirenToastDone) { sirenToastDone = true; toast("📡 Algo gigante se mueve a lo lejos… no hace nada, solo mira"); }
  }
  const p = siren.g.position;
  const d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z);
  if (d < 45) {
    // te acercaste: se esfuma con chasquido y reaparece lejos en otra dirección
    const s = sirenSpot(player.pos.x, player.pos.z);
    p.set(s.x, groundHeight(s.x, s.z, WORLD_H - 1), s.z);
    S("static");
  }
  siren.g.lookAt(player.pos.x, p.y, player.pos.z); // te mira…
  siren.g.rotation.z = Math.sin(performance.now() / 1000 * 0.5) * 0.02; // …balanceándose
  // se DESPLAZA: cada 5-9 s da un paso lateral (con chasquido) sin acercarse
  siren.moveT -= dt;
  if (siren.moveT <= 0) {
    siren.moveT = 5 + Math.random() * 4;
    const ang = Math.atan2(p.x - player.pos.x, p.z - player.pos.z) + (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.35);
    const r = Math.min(62, Math.max(48, Math.hypot(p.x - player.pos.x, p.z - player.pos.z)));
    const s = { x: player.pos.x + Math.sin(ang) * r, z: player.pos.z + Math.cos(ang) * r };
    p.set(s.x, groundHeight(s.x, s.z, WORLD_H - 1), s.z);
    S("static");
  }
  siren.humT += dt; // luces rojas alternas (más rápido cuanto más cerca esté)
  if (siren.humT > (d < 52 ? 0.22 : 0.5)) {
    siren.humT = 0;
    siren.g.userData.blink = !siren.g.userData.blink;
    siren.g.userData.lampL.visible = siren.g.userData.blink;
    siren.g.userData.lampR.visible = !siren.g.userData.blink;
  }
  // brazos que se mecen + cabeza que da tirones (más miedo, sigue sin tocarte)
  const tt = performance.now() / 1000;
  siren.g.userData.armL.rotation.z = 0.06 + Math.sin(tt * 0.7) * 0.1;
  siren.g.userData.armR.rotation.z = -0.06 - Math.sin(tt * 0.7 + 1) * 0.1;
  siren.twitchT -= dt;
  if (siren.twitchT <= 0) { siren.twitchT = 1.5 + Math.random() * 4; siren.twitch = 0.18; S("static"); }
  if (siren.twitch > 0) {
    siren.twitch -= dt;
    siren.g.userData.head.rotation.y = (Math.random() - 0.5) * 0.9; // tirón de cabeza
  } else siren.g.userData.head.rotation.y *= 0.8;
  sirenWailT -= dt;
  if (sirenWailT <= 0) { // sirena lejana; de cerca grita doble
    sirenWailT = (d < 52 ? 6 : 12) + Math.random() * 10;
    S("siren");
    if (d < 52) setTimeout(() => S("siren"), 2200);
  }
}
// ---------- clases ----------
const CLASSES = [
  { id: "soldado", icon: "⚔", name: "Soldado", desc: "30 PV · daño ×1.5 · el clásico que aguanta la horda.", hp: 30, dmg: 1.5, speed: 1, regen: 0, discount: 0, blocks: 0 },
  { id: "explorador", icon: "🏹", name: "Explorador", desc: "20 PV · corre ×1.4 · golpe ×1 · ideal para huir y pillar monedas.", hp: 20, dmg: 1, speed: 1.4, regen: 0, discount: 0, blocks: 0 },
  { id: "constructor", icon: "🛡", name: "Constructor", desc: "24 PV · empieza con 64 bloques · 20% descuento en la tienda.", hp: 24, dmg: 1, speed: 1, regen: 0, discount: 0.2, blocks: 64 },
  { id: "medico", icon: "🩺", name: "Médico", desc: "22 PV · se cura solo +1 PV cada 2 s · daño ×0.8.", hp: 22, dmg: 0.8, speed: 1, regen: 0.5, discount: 0, blocks: 0 },
];
let pendingMode = "zs";
function classById(id) { return CLASSES.find((c) => c.id === id) || CLASSES[0]; }
function openClassPanel(tag) {
  if (!booted) { toast("El núcleo aún carga… espera 2 s"); return; }
  pendingMode = tag || "zs";
  hideAllModals();
  const box = $("svClassCards");
  if (box) {
    box.innerHTML = "";
    const cur = classById(pClass && pClass.id);
    for (const c of CLASSES) {
      const d = document.createElement("button");
      d.className = "classCard" + (c.id === cur.id ? " sel" : "");
      d.style.cssText = "display:block;width:100%;text-align:left;margin:6px 0;padding:10px 12px;border-radius:10px;border:2px solid " + (c.id === cur.id ? "#ffd94d" : "rgba(255,255,255,.3)") + ";background:rgba(0,0,0,.4);color:#fff;cursor:pointer;font-size:14px";
      d.innerHTML = `<b style="font-size:17px">${c.icon} ${c.name}</b><br><span style="color:#e8f2dd">${c.desc}</span>`;
      d.addEventListener("click", () => { pClass = { id: c.id }; try { localStorage.setItem("czs_class", JSON.stringify(pClass)); } catch (e) {} openClassPanel(pendingMode); });
      box.appendChild(d);
    }
  }
  const rl = $("svReadyLine");
  if (rl) rl.textContent = `✅ ${classById(pClass && pClass.id).icon} ${classById(pClass && pClass.id).name} — pulsa ▶ para jugar`;
  const rb = $("svClassReadyBtn"); if (rb) rb.hidden = false;
  show($("menu"), true); show($("svClassPanel"), true);
}
async function confirmClass() {
  const tag = pendingMode || "zs";
  show($("svClassPanel"), false);
  if (running && !paused && spawnPoint.planet && mode === tag) {
    // cambio de clase en plena partida: se aplica al instante
    applyClass(); hp = Math.min(hp, maxHp); toast(`${classById(pClass.id).icon} Ahora eres ${classById(pClass.id).name}`);
    return;
  }
  await startGame(tag);
}
function applyClass() {
  const c = classById(pClass && pClass.id);
  maxHp = c.hp; dmgMul = c.dmg; regenHp = c.regen; shopDiscount = c.discount || 0;
  if (player) {
    player.walkSpeed = 6.4 * (c.speed || 1);
    player.sprintSpeed = 8.0 * (c.speed || 1);
  }
  if (c.blocks) { inv[B.COBBLE] = (inv[B.COBBLE] || 0) + c.blocks; }
}
function price(base) { return Math.max(1, Math.round(base * (1 - shopDiscount))); }

// ---------- bichos del modo ZS ----------
const MOBS = {
  zombie: { icon: "🧟", name: "Zombi", hp: 3, speed: 2.2, dmg: 2, coins: 10, xp: 5, c1: 0x3f9e3f, c2: 0x5fd45f, scale: 1, ai: "chase", reach: 2.3, unlock: 1 },
  creeper: { icon: "💥", name: "Creeper", hp: 4, speed: 2.7, dmg: 7, coins: 14, xp: 8, c1: 0x46b93c, c2: 0x2e7d27, scale: 1, ai: "explode", reach: 2.2, unlock: 2 },
  spider: { icon: "🕷", name: "Araña", hp: 2, speed: 4.3, dmg: 1.5, coins: 8, xp: 6, c1: 0x2b2b33, c2: 0xd23b3b, scale: 0.8, ai: "leap", reach: 1.3, unlock: 3 },
  skeleton: { icon: "💀", name: "Esqueleto", hp: 3, speed: 1.9, dmg: 2, coins: 16, xp: 9, c1: 0xcfcfcf, c2: 0x8a8a8a, scale: 1, ai: "shooter", reach: 1.3, unlock: 4 },
  brute: { icon: "👹", name: "Bruto", hp: 14, speed: 1.5, dmg: 5, coins: 30, xp: 20, c1: 0x7a2e2e, c2: 0xff7a3c, scale: 1.6, ai: "chase", reach: 2.6, unlock: 5 },
  runner: { icon: "🏃", name: "Corredor", hp: 2, speed: 4.0, dmg: 1, coins: 12, xp: 7, c1: 0x3f9e3f, c2: 0xcc2222, scale: 0.95, ai: "chase", reach: 2.0, unlock: 2 },
  witch: { icon: "🧙", name: "Bruja", hp: 5, speed: 1.8, dmg: 2, coins: 24, xp: 14, c1: 0x5a2e7a, c2: 0x3f9e3f, scale: 1, ai: "shooter", reach: 1.3, unlock: 5 },
  giant: { icon: "🦍", name: "Gigante", hp: 26, speed: 1.2, dmg: 8, coins: 60, xp: 40, c1: 0x6e3a3a, c2: 0x4a8a3f, scale: 2.2, ai: "chase", reach: 3.0, unlock: 7 },
  drowned: { icon: "🌊", name: "Ahogado", hp: 6, speed: 2.2, dmg: 3, coins: 18, xp: 12, c1: 0x2e7a7a, c2: 0x1e4a4a, scale: 1, ai: "swim", reach: 2.0, unlock: 0 },
};
// golpe cuerpo a cuerpo con el alcance del arma (zombi 2.3 = espada, bruto 2.6 = garrote)
function meleeHit(z, d, dt) {
  const reach = z.T.reach || 1.1;
  if (d < reach) {
    if (z.swing <= 0) z.swing = 0.4; // alza el arma para el tajo
    hurtPlayer(dt * (z.T.dmg + wave * 0.3));
  }
}
function clearZombies() {
  for (const z of zombies) scene && scene.remove(z.mesh);
  zombies = [];
  if (siren) { try { scene && scene.remove(siren.g); } catch (e) {} siren = null; }
  for (const a of arrows) scene && scene.remove(a.mesh);
  arrows = [];
  for (const p of pickups) scene && scene.remove(p.mesh);
  pickups = [];
  for (const p of particles) scene && scene.remove(p.mesh);
  particles = [];
  bowTime = 0;
}
function mobMat(color) { return new THREE.MeshLambertMaterial({ color }); }
// Ojos rojos VARIADOS: cada araña/bruto sale con su propio brillo
// (rojo sangre, naranja brasa, violeta, rosa, amarillo tóxico…).
function redEyeColor() {
  const pool = [0xff2222, 0xff4400, 0xff6600, 0xff2255, 0xcc22ff, 0xffcc00, 0xff0000, 0xff3300];
  return pool[(Math.random() * pool.length) | 0];
}
// Construye el modelo con cara, brazos, piernas y arma según el tipo.
// Devuelve {group, armL, armR, legL, legR, extras, mats} para animar en tickMobs.
function buildMobModel(type, T) {
  const g = new THREE.Group();
  const mats = [];
  const M = (c) => { const m = mobMat(c); mats.push(m); return m; };
  const s = T.scale || 1;
  const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w * s, h * s, d * s), mat);
  let armL = null, armR = null, legL = null, legR = null;
  let headRef = null, tailRef = null; // pasivos: cabeza que pace + cola que menea
  const extras = [];
  if (type === "spider") {    // araña: cuerpo bajo y ancho, 6 patas finas, 4 ojos con color variado por bicho, colmillos
    const body = box(0.9, 0.45, 0.7, M(T.c1)); body.position.y = 0.55 * s; g.add(body);
    const head = box(0.5, 0.35, 0.4, M(T.c1)); head.position.set(0, 0.5 * s, 0.5 * s); g.add(head);
    const eyeM = new THREE.MeshBasicMaterial({ color: redEyeColor() });
    [[-0.13, 0.06, 0.21, 0.09], [0.13, 0.06, 0.21, 0.09], [-0.06, -0.05, 0.21, 0.06], [0.06, -0.05, 0.21, 0.06]].forEach(([ex, ey, ez, es]) => {
      const e = new THREE.Mesh(new THREE.BoxGeometry(es, es, 0.02), eyeM);
      e.position.set(ex * s, ey * s + 0.5 * s, ez * s + 0.5 * s); g.add(e);
    });
    const fangM = M(0xf2f2f2);
    [-1, 1].forEach((q) => {
      const f = box(0.07, 0.22, 0.07, fangM);
      f.position.set(q * 0.16 * s, 0.28 * s, 0.68 * s); f.rotation.x = 0.3; g.add(f);
    });
    // 6 patas (3 por lado), pivote arriba para menear
    ["L", "R"].forEach((side) => {
      for (let i = 0; i < 3; i++) {
        const piv = new THREE.Group();
        piv.position.set((side === "L" ? -0.45 : 0.45) * s, 0.6 * s, (0.25 - i * 0.25) * s);
        const leg = box(0.5, 0.09, 0.09, M(T.c1));
        leg.position.x = (side === "L" ? -0.25 : 0.25) * s;
        piv.add(leg); piv.rotation.z = (side === "L" ? 1 : -1) * 0.5;
        g.add(piv); extras.push({ piv, ph: i * 2.1 + (side === "L" ? 0 : 3.1) });
      }
    });
  } else if (type === "creeper") {
    // creeper clásico: sin brazos, 4 patitas, cara con ojos + boca en T
    const body = box(0.6, 1.1, 0.4, M(T.c1)); body.position.y = 0.95 * s; g.add(body);
    const head = box(0.55, 0.55, 0.5, M(T.c2)); head.position.y = 1.75 * s; g.add(head);
    const dark = new THREE.MeshBasicMaterial({ color: 0x101010 });
    [[-0.14, 0.08], [0.14, 0.08]].forEach(([ex, ey]) => {
      const e = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.02), dark);
      e.position.set(ex * s, ey * s, 0.26 * s); head.add(e);
    });
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.02), dark);
    mouth.position.set(0, -0.08 * s, 0.26 * s); head.add(mouth);
    const lipL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.02), dark);
    const lipR = lipL.clone();
    lipL.position.set(-0.11 * s, -0.17 * s, 0.26 * s); lipR.position.set(0.11 * s, -0.17 * s, 0.26 * s);
    head.add(lipL, lipR);
    // 4 patitas cortas con pivote para el meneo
    const mkLeg = (qx, qz) => {
      const piv = new THREE.Group(); piv.position.set(qx * s, 0.4 * s, qz * s);
      const l = box(0.2, 0.4, 0.2, M(T.c1)); l.position.y = -0.2 * s; piv.add(l); g.add(piv);
      extras.push({ piv, ph: (qx + qz) * 2 });
    };
    mkLeg(-0.18, 0.12); mkLeg(0.18, 0.12); mkLeg(-0.18, -0.12); mkLeg(0.18, -0.12);
  } else if (T.ai === "swim" && T.foe === false) {
    // PEZ: cuerpo horizontal, cola con pivote (meneo al nadar), ojos a los lados
    const body = box(0.55, 0.3, 0.25, M(T.c1)); g.add(body);
    const belly = box(0.45, 0.12, 0.2, M(T.c2)); belly.position.y = -0.16 * s; g.add(belly);
    const tailPiv = new THREE.Group(); tailPiv.position.set(-0.28 * s, 0, 0);
    const tail = box(0.22, 0.3, 0.06, M(T.c1)); tail.position.x = -0.12 * s; tailPiv.add(tail); g.add(tailPiv);
    extras.push({ piv: tailPiv, ph: 0 });
    const eyeM = new THREE.MeshBasicMaterial({ color: 0x101010 });
    [-1, 1].forEach((q) => {
      const e = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.02), eyeM);
      e.position.set(0.18 * s, 0.05, q * 0.14 * s); g.add(e);
    });
    const fin = box(0.15, 0.2, 0.04, M(T.c2)); fin.position.set(0, 0.22 * s, 0); fin.rotation.z = -0.4; g.add(fin);
  } else if (type === "dog" || type === "dogb") {
    // 🐶 PERRITOS (Estrellita gris como la foto, Blaky negro): cuerpo robusto,
    // cabezota, orejas caídas, pecho blanco, ojos azules (Estrellita) u oscuros (Blaky)
    const gray = M(T.c1), dark = M(type === "dogb" ? 0x1a1a20 : 0x565e6e);
    const dbody = box(0.95, 0.62, 0.6, gray); dbody.position.y = 0.72 * s; g.add(dbody);
    const chest = box(0.5, 0.42, 0.14, M(0xf0f0f0)); chest.position.set(0, 0.62 * s, 0.3 * s); g.add(chest);
    const dhead = box(0.5, 0.46, 0.44, M(T.c2)); dhead.position.set(0, 1.02 * s, 0.5 * s); g.add(dhead);
    headRef = { mesh: dhead, baseY: 1.02 * s, s };
    const snout = box(0.26, 0.18, 0.2, dark); snout.position.set(0, 0.94 * s, 0.76 * s); g.add(snout);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.03), new THREE.MeshBasicMaterial({ color: 0x14141a }));
    nose.position.set(0, 0.97 * s, 0.87 * s); g.add(nose);
    const deyeM = new THREE.MeshBasicMaterial({ color: type === "dogb" ? 0x2a1a12 : 0x86b8e8 }); // Blaky ojos oscuros, Estrellita azules
    [-1, 1].forEach((q) => {
      const e = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.02), deyeM);
      e.position.set(q * 0.15 * s, 1.08 * s, 0.73 * s); g.add(e);
    });
    [-1, 1].forEach((q) => { // orejas caídas
      const ear = box(0.14, 0.3, 0.1, dark);
      ear.position.set(q * 0.28 * s, 1.2 * s, 0.45 * s); ear.rotation.z = q * 0.55; g.add(ear);
    });
    // 4 patas recias (punteras blancas delante, como la foto)
    const mkLegD = (qx, qz, white) => {
      const piv = new THREE.Group(); piv.position.set(qx * s, 0.45 * s, qz * s);
      const l = box(0.2, 0.45, 0.2, gray); l.position.y = -0.22 * s; piv.add(l);
      if (white) { const paw = box(0.21, 0.12, 0.21, M(0xf0f0f0)); paw.position.y = -0.4 * s; piv.add(paw); }
      g.add(piv); extras.push({ piv, ph: (qx + qz) * 2 });
    };
    mkLegD(-0.3, 0.2, true); mkLegD(0.3, 0.2, true); mkLegD(-0.3, -0.2, false); mkLegD(0.3, -0.2, false);
    const dtail = box(0.1, 0.1, 0.4, gray);
    dtail.position.set(0, 0.85 * s, -0.45 * s); dtail.rotation.x = -0.5; g.add(dtail);
    tailRef = dtail;
  } else if (T.ai === "graze") {
    // pasivos de 4 patas: cuerpo, cabeza con morro, cuernos/lana según tipo
    const body = box(0.9, 0.6, 0.55, M(T.c1)); body.position.y = 0.7 * s; g.add(body);
    if (type === "sheep") {
      const wool = box(1.0, 0.75, 0.65, M(0xffffff)); wool.position.y = 0.75 * s; g.add(wool);
    }
    const head = box(0.42, 0.42, 0.42, M(T.c2)); head.position.set(0, 0.95 * s, 0.45 * s); g.add(head);
    headRef = { mesh: head, baseY: 0.95 * s, s };
    const snout = box(0.24, 0.16, 0.06, M(type === "pig" ? 0xd97f7f : 0xcaa27e));
    snout.position.set(0, 0.88 * s, 0.68 * s); g.add(snout);
    const eyeM = new THREE.MeshBasicMaterial({ color: 0x1a1a1a });
    [-1, 1].forEach((q) => {
      const e = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.02), eyeM);
      e.position.set(q * 0.13 * s, 1.0 * s, 0.67 * s); g.add(e);
    });
    if (type === "cow") {
      [-1, 1].forEach((q) => {
        const horn = box(0.07, 0.22, 0.07, M(0xe8e0d0));
        horn.position.set(q * 0.26 * s, 1.2 * s, 0.42 * s); horn.rotation.z = -q * 0.35; g.add(horn);
      });
    }
    if (type === "pig") {
      const tail = box(0.06, 0.06, 0.2, M(T.c1));
      tail.position.set(0, 0.75 * s, -0.4 * s); tail.rotation.x = 0.5; g.add(tail);
      tailRef = tail;
    }
    // 4 patas con pivote
    const mkLegP = (qx, qz) => {
      const piv = new THREE.Group(); piv.position.set(qx * s, 0.42 * s, qz * s);
      const l = box(0.18, 0.42, 0.18, M(T.c1)); l.position.y = -0.21 * s; piv.add(l); g.add(piv);
      extras.push({ piv, ph: (qx + qz) * 2 });
    };
    mkLegP(-0.28, 0.18); mkLegP(0.28, 0.18); mkLegP(-0.28, -0.18); mkLegP(0.28, -0.18);
  } else {
    // humanoides: zombi, esqueleto, bruto — torso, cabeza con cara, 2 brazos + 2 piernas con pivote
    const bodyH = 1.1 * s;
    const body = box(0.6, bodyH, 0.35, M(T.c1)); body.position.y = bodyH / 2 + 0.5 * s; g.add(body);
    if (type === "skeleton") {
      // costillas: 3 barras claras sobre el torso
      for (let i = 0; i < 3; i++) {
        const rib = box(0.5, 0.07, 0.38, M(0xe8e8e8));
        rib.position.y = (0.75 + i * 0.22) * s; g.add(rib);
      }
    }
    if (type === "brute") {
      // hombreras pesadas
      [-1, 1].forEach((q) => {
        const pad = box(0.28, 0.18, 0.4, M(0x4a2020));
        pad.position.set(q * 0.42 * s, (bodyH + 0.45) * s, 0); g.add(pad);
      });
    }
    const head = box(0.5, 0.5, 0.5, M(T.c2)); head.position.y = bodyH + 0.5 * s + 0.25 * s; g.add(head);
    if (type === "skeleton") {
      // cuencas + nariz oscuras, dentadura
      const dark = new THREE.MeshBasicMaterial({ color: 0x0a0a0a });
      [-1, 1].forEach((q) => {
        const e = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.15, 0.02), dark);
        e.position.set(q * 0.12 * s, 0.06, 0.26 * s); head.add(e);
      });
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, 0.02), dark);
      nose.position.set(0, -0.04, 0.26 * s); head.add(nose);
      const teeth = box(0.3, 0.09, 0.02, M(0xf5f5f5));
      teeth.position.set(0, -0.16, 0.26 * s); head.add(teeth);
    } else {
      // ojos + boca (bruto: ceño + ojos con color variado + dentadura)
      const eyeC = type === "brute" ? redEyeColor() : 0xffffff;
      const eyeM = new THREE.MeshBasicMaterial({ color: eyeC });
      [-1, 1].forEach((q) => {
        const e = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.02), eyeM);
        e.position.set(q * 0.12 * s, 0.05, 0.26 * s); head.add(e);
      });
      if (type === "brute") {
        const brow = box(0.42, 0.09, 0.03, M(0x2a0d0d));
        brow.position.set(0, 0.16, 0.26 * s); brow.rotation.z = 0; head.add(brow);
        const teeth = box(0.34, 0.1, 0.02, M(0xf5f5f5));
        teeth.position.set(0, -0.15, 0.26 * s); head.add(teeth);
      } else {
        const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.02), new THREE.MeshBasicMaterial({ color: 0x3a0d0d }));
        mouth.position.set(0, -0.13, 0.26 * s); head.add(mouth);
      }
    }
    // brazos con pivote en el hombro (balanceo al andar + sujetan armas)
    const mkArm = (q) => {
      const piv = new THREE.Group();
      piv.position.set(q * 0.4 * s, (bodyH + 0.4) * s, 0);
      const a = box(0.2, 0.9, 0.2, M(T.c1)); a.position.y = -0.4 * s;
      piv.add(a); g.add(piv);
      return { piv, handY: -0.85 * s };
    };
    const aL = mkArm(-1), aR = mkArm(1);
    armL = aL.piv; armR = aR.piv;
    // piernas con pivote en la cadera
    const mkLeg = (q) => {
      const piv = new THREE.Group();
      piv.position.set(q * 0.15 * s, 0.5 * s, 0);
      const l = box(0.22, 0.5, 0.22, M(type === "skeleton" ? 0xdddddd : T.c1)); l.position.y = -0.25 * s;
      piv.add(l); g.add(piv);
      return piv;
    };
    legL = mkLeg(-1); legR = mkLeg(1);
    if (type === "zombie") {
      // espada oxidada en la mano derecha
      const sword = new THREE.Group();
      const blade = box(0.09, 0.7, 0.05, M(0x9aa0a8)); blade.position.y = -0.5 * s;
      const tip = box(0.09, 0.12, 0.05, M(0x9aa0a8)); tip.position.y = -0.9 * s; tip.rotation.z = Math.PI / 4;
      const grip = box(0.07, 0.22, 0.07, M(0x5a3a1e)); grip.position.y = -0.1 * s;
      const guard = box(0.2, 0.05, 0.08, M(0x6e5128)); guard.position.y = -0.2 * s;
      sword.add(blade, tip, grip, guard);
      sword.position.y = aR.handY; sword.rotation.x = Math.PI / 2;
      armR.add(sword);
    }
    if (type === "skeleton") {
      // arco en la mano izquierda: curva + cuerda
      const bowM = M(0x6e5128);
      const bow = new THREE.Group();
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.32 * s, 0.035 * s, 6, 10, Math.PI), bowM);
      arc.rotation.z = -Math.PI / 2;
      const str = box(0.02, 0.64, 0.02, M(0xe8e0d0));
      bow.add(arc, str);
      bow.position.set(0, aL.handY, 0.1 * s); bow.rotation.y = Math.PI / 2;
      armL.add(bow);
    }
    if (type === "brute") {
      // garrote con pinchos en la mano derecha
      const club = new THREE.Group();
      const handle = box(0.12, 0.9, 0.12, M(0x4a2f14)); handle.position.y = -0.5 * s;
      const knob = box(0.3, 0.45, 0.3, M(0x333333)); knob.position.y = -1.05 * s;
      const spike = box(0.34, 0.08, 0.1, M(0x888888)); spike.position.y = -1.0 * s;
      club.add(handle, knob, spike);
      club.position.y = aR.handY;
      armR.add(club);
    }
    if (type === "witch") {
      // sombrero picudo de bruja
      const hatM = M(0x2a1545);
      const brim = box(0.7, 0.06, 0.7, hatM); brim.position.y = bodyH + 0.5 * s + 0.28 * s; g.add(brim);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28 * s, 0.55 * s, 8), hatM);
      cone.position.y = bodyH + 0.5 * s + 0.55 * s; g.add(cone);
    }
    if (type === "drowned") {
      // algas en los hombros
      [-1, 1].forEach((q) => {
        const weed = box(0.12, 0.3, 0.12, M(0x2e7d27));
        weed.position.set(q * 0.38 * s, (bodyH + 0.45) * s, 0); weed.rotation.z = q * 0.3; g.add(weed);
      });
    }
  }
  return { group: g, armL, armR, legL, legR, extras, mats, head: headRef, tail: tailRef };
}
function spawnMob(type, x, z) {
  const T = MOBS[type] || PASSIVES[type];
  if (!T) return;
  const rig = buildMobModel(type, T);
  const g = rig.group;
  g.position.set(x, groundHeight(x, z, WORLD_H - 1), z);
  scene.add(g);
  // bebés pasivos: 35% salen crías (mitad de tamaño) que crecen en ~60 s (Estrellita no)
  let baby = false, sc = T.scale || 1;
  if (T.foe === false && T.ai !== "pet" && Math.random() < 0.35) { baby = true; sc = sc * 0.5; }
  g.scale.setScalar(sc);
  zombies.push({ type, T, mesh: g, rig, hp: (baby ? 2 : T.hp + Math.floor(wave * 0.7)), fuse: 0, shootT: 1 + Math.random() * 2, leapT: Math.random() * 2, flash: 0, swing: 0, phase: Math.random() * 6, baby, grow: baby ? 60 : 0, baseScale: T.scale || 1 });
}
// cartel con nombre sobre la cabeza (para Estrellita: se ve hasta tras las paredes)
function makeNameTag(text) {
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 64;
  const c2 = cv.getContext("2d");
  c2.font = "bold 34px sans-serif"; c2.textAlign = "center"; c2.textBaseline = "middle";
  c2.lineWidth = 7; c2.strokeStyle = "rgba(0,0,0,0.85)";
  c2.strokeText(text, 128, 32); c2.fillStyle = "#fff"; c2.fillText(text, 128, 32);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, transparent: true }));
  sp.scale.set(1.5, 0.38, 1); sp.position.y = 1.95; sp.renderOrder = 99; // chico; se transparenta solo
  return sp;
}
// 🐶 perritos (Estrellita/Blaky): aparecen en CRAFT, te esperan, y al acercarte se unen
function spawnDog(x, z, type) {
  type = type || "dog";
  spawnMob(type, x, z);
  const d = [...zombies].reverse().find((q) => q.type === type && !q.tag);
  if (!d || d.type !== type) return null;
  d.tamed = false; d.homeX = x; d.homeZ = z; d.biteT = 0; d.tagT = 0; d.idleT = 0; d.spinT = 0; d.mood = "stand";
  d.maxHp = d.T.hp; d.hp = d.T.hp;
  d.tag = makeNameTag("⭐ " + (d.T.name || "Perrito"));
  d.mesh.add(d.tag);
  return d;
}
// poses de perrito: walk (patas en diagonal), stand, sit (traseras dobladas), sleep (tumbado)
function poseLegs(z, pose) {
  const L = z.rig.extras;
  if (pose === "walk") {
    const w = Math.sin(z.phase) * 0.6, w2 = Math.sin(z.phase + Math.PI) * 0.6;
    if (L[0]) L[0].piv.rotation.x = w;
    if (L[3]) L[3].piv.rotation.x = w;
    if (L[1]) L[1].piv.rotation.x = w2;
    if (L[2]) L[2].piv.rotation.x = w2;
  } else if (pose === "sit") {
    if (L[0]) L[0].piv.rotation.x = 0;
    if (L[1]) L[1].piv.rotation.x = 0;
    if (L[2]) L[2].piv.rotation.x = 1.25;
    if (L[3]) L[3].piv.rotation.x = 1.25;
  } else if (pose === "sleep") {
    if (L[0]) L[0].piv.rotation.x = 1.35;
    if (L[1]) L[1].piv.rotation.x = -1.35;
    if (L[2]) L[2].piv.rotation.x = 1.35;
    if (L[3]) L[3].piv.rotation.x = -1.35;
  } else {
    for (const e of L) e.piv.rotation.x = 0;
  }
}
function wagTail(z, f) { if (z.rig.tail) z.rig.tail.rotation.z = Math.sin(z.phase * f) * 0.5; }
// 🐶 separación: dos perritos nunca se enciman (empuje suave si se tocan)
function separatePet(z, dt) {
  const m = z.mesh.position;
  for (const o of zombies) {
    if (o === z || o.T.ai !== "pet") continue;
    const ox = m.x - o.mesh.position.x, oz = m.z - o.mesh.position.z;
    const od = Math.hypot(ox, oz);
    if (od < 1.3 && od > 0.001) {
      const push = (1.3 - od) * 3 * dt;
      m.x += (ox / od) * push; m.z += (oz / od) * push;
    }
  }
}
function waveComp(n) {
  // composición por oleada: desbloqueo progresivo
  const comp = [];
  const add = (t, k) => { for (let i = 0; i < k; i++) comp.push(t); };
  add("zombie", Math.min(3 + n, 14));
  if (n >= MOBS.creeper.unlock) add("creeper", Math.min(1 + Math.floor(n / 2), 6));
  if (n >= MOBS.spider.unlock) add("spider", Math.min(n - 1, 8));
  if (n >= MOBS.skeleton.unlock) add("skeleton", Math.min(1 + Math.floor(n / 3), 5));
  if (n >= MOBS.brute.unlock) add("brute", Math.min(Math.floor((n - 3) / 2), 4));
  if (n >= MOBS.runner.unlock) add("runner", Math.min(2 + n, 10));
  if (n >= MOBS.witch.unlock) add("witch", Math.min(1 + Math.floor(n / 3), 4));
  if (n >= MOBS.giant.unlock) add("giant", Math.min(1 + Math.floor((n - 7) / 3), 2));
  return comp;
}
function nextWave() {
  wave++;
  const comp = waveComp(wave);
  // cada 5 oleadas: JEFE (gigante extra + bonus)
  if (wave >= 5 && wave % 5 === 0) {
    comp.push("giant");
    if (wave >= 10) comp.push("giant");
  }
  const px = player.pos.x, pz = player.pos.z;
  comp.forEach((t, i) => {
    const a = (i / comp.length) * Math.PI * 2 + Math.random() * 0.4;
    const r = 18 + Math.random() * 12;
    spawnMob(t, px + Math.cos(a) * r, pz + Math.sin(a) * r);
  });
  toast(wave >= 5 && wave % 5 === 0 ? `🌊 Oleada ${wave} ¡JEFE! — ¡${comp.length} bichos, cuidado con el gigante!` : `🌊 Oleada ${wave} — ¡${comp.length} bichos!`);
  S("block");
  hud();
}
function waveClear() {
  const bonus = 20 + wave * 5;
  coins += bonus;
  shopPhase = true; shopT = 60; nextWaveT = 0;
  toast(`✅ ¡Oleada ${wave} superada! +${bonus} 🪙 — 🛒 tienda abierta 60 s (E)`);
  hud();
  openShop();
}
function hitMob() {
  // clic en enemigo = golpe (daño según clase)
  const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0, "YXZ"));
  const o = new THREE.Vector3(player.pos.x, player.pos.y + player.eyeY(), player.pos.z);
  let best = null, bd = 5.5;
  for (const z of zombies) {
    if (z.T.ai === "pet") continue; // 🐶 a los perritos no se les pega: el clic los atraviesa
    const c = z.mesh.position.clone(); c.y += 1;
    const to = c.clone().sub(o);
    const d = to.length();
    if (d > bd) continue;
    to.normalize();
    if (to.dot(dir) > 0.95) { best = z; bd = d; }
  }
  if (!best) return false;
  const club = clubTime > 0;
  const sw = !club && swordTier >= 0 ? SWORDS[swordTier] : null;
  best.hp -= dmgMul * (club ? 3 : sw ? sw.dmg : 1); // garrote x3, espada según tier, puños x1
  if (sw) {
    swordLeft--;
    if (swordLeft <= 0) {
      swordTier = -1; swordLeft = 0;
      toast("🗡 Tu espada se rompió — fabrica otra"); S("break");
      updateViewItem(); renderWeaponPanel();
    } else renderWeaponPanel();
  }
  best.flash = 0.12;
  if (best.T.foe === false) best.fleeT = 3; // los pasivos huyen al primer golpe
  if (club && best.mesh) {
    // retroceso: el bicho sale volando un poco
    const p = player.pos, mp = best.mesh.position;
    const dx = mp.x - p.x, dz = mp.z - p.z, d = Math.hypot(dx, dz) || 1;
    mp.x += (dx / d) * 1.4; mp.z += (dz / d) * 1.4; mp.y += 0.5;
  }
  swingT = 0.28; // el brazo golpea
  S("hurt");
  best.mesh.position.y += 0.12;
  if (best.hp <= 0) killMob(best);
  return true;
}
// El esqueleto suelta su arco (35%): recogible que da 60 s de flechas.
let pickups = [];
let bowTime = 0, clubTime = 0;
let stepAcc = 0, wasNight = false, nightT = 0, passiveT = 10, fishT = 6, drownT = 20, craftNightT = 10, craftNightMsg = false, dogSpawned = false;
// agua cercana (para soltar peces y ahogados): devuelve {x,z} o null
function findWaterNear(px, pz, r, py) {
  for (let i = 0; i < 10; i++) {
    const a = Math.random() * Math.PI * 2, d = 5 + Math.random() * r;
    const x = Math.round(px + Math.cos(a) * d), z = Math.round(pz + Math.sin(a) * d);
    for (let y = Math.min(Math.floor(py) + 1, WORLD_H - 1); y > Math.floor(py) - 8 && y > 0; y--) {
      if (world.getBlock(x, y, z) === B.WATER) {
        const above = world.getBlock(x, y + 1, z);
        if (above === B.WATER || above === B.AIR) return { x, z };
        break;
      }
    }
  }
  return null;
}
// Pasivos de CRAFT para cazar con arco: vaca, cerdo, oveja (huyen, dan carne).
const PASSIVES = {
  cow: { icon: "🐄", name: "Vaca", hp: 4, speed: 1.6, dmg: 0, coins: 4, xp: 3, c1: 0x6b4a35, c2: 0x8a6a4a, scale: 1, ai: "graze", foe: false },
  pig: { icon: "🐖", name: "Cerdo", hp: 3, speed: 2.0, dmg: 0, coins: 4, xp: 3, c1: 0xe8a0a0, c2: 0xf0b8b8, scale: 0.9, ai: "graze", foe: false },
  sheep: { icon: "🐑", name: "Oveja", hp: 3, speed: 1.4, dmg: 0, coins: 5, xp: 4, c1: 0xdedede, c2: 0xffffff, scale: 1, ai: "graze", foe: false },
  fish: { icon: "🐟", name: "Pez", hp: 2, speed: 2.2, dmg: 0, coins: 3, xp: 2, c1: 0x3d8bff, c2: 0xb8c8d8, scale: 0.7, ai: "swim", foe: false },
  dog: { icon: "🐶", name: "Estrellita", hp: 20, speed: 3.4, dmg: 2.5, coins: 0, xp: 0, c1: 0x707a8c, c2: 0x7d8899, scale: 0.9, ai: "pet", foe: false },
  dogb: { icon: "🐶", name: "Blaky", hp: 20, speed: 3.4, dmg: 2.5, coins: 0, xp: 0, c1: 0x26262e, c2: 0x30303a, scale: 0.9, ai: "pet", foe: false },
};
// Recogibles: arco del esqueleto, garrote del bruto, carne cruda/cocinada de pasivos, fruta de los árboles.
const FRUITS = {
  apple: { name: "Manzana", icon: "🍎", heal: 4, color: 0xd63b2f },
  orange: { name: "Naranja", icon: "🍊", heal: 5, color: 0xff8c1a },
  peach: { name: "Durazno", icon: "🍑", heal: 6, color: 0xffc07f },
};
function isFruitKind(kind) { return typeof kind === "string" && kind.indexOf("fruit:") === 0; }
function isBlockKind(kind) { return typeof kind === "string" && kind.indexOf("block:") === 0; }
function dropPickup(kind, x, y, z) {
  const g = new THREE.Group();
  if (kind === "bow") {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(0.4, 0.05, 6, 12, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0xffd94d })
    );
    arc.rotation.z = -Math.PI / 2;
    const str = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.8, 0.03), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    g.add(arc, str);
  } else if (kind === "club") {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.8, 0.14), new THREE.MeshLambertMaterial({ color: 0x5a3a1e }));
    const knob = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.4, 0.34), new THREE.MeshLambertMaterial({ color: 0x444444 }));
    knob.position.y = 0.5;
    g.add(handle, knob);
  } else if (kind === "cooked") {
    // carne COCINADA dorada: se come al recoger (+14 PV, +35 hambre)
    const meat = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.3), new THREE.MeshLambertMaterial({ color: 0x8e5a1e }));
    const shine = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.12), new THREE.MeshBasicMaterial({ color: 0xffd94d }));
    shine.position.y = 0.11;
    g.add(meat, shine);
  } else if (kind === "rawfish" || kind === "cookedfish") {
    // pescado: plateado crudo (al horno) / dorado cocinado (se come al recoger)
    const c = kind === "rawfish" ? 0xb8c8d8 : 0xe8a13a;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.16, 0.14), new THREE.MeshLambertMaterial({ color: c }));
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.04), new THREE.MeshLambertMaterial({ color: c }));
    tail.position.x = -0.26; tail.rotation.z = 0.5;
    g.add(body, tail);
  } else if (typeof kind === "string" && kind.indexOf("block:") === 0) {
    // bloque roto: cubito del color del bloque, con física (salta y cae al suelo)
    const id = parseInt(kind.slice(6), 10);
    const cube = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34),
      new THREE.MeshLambertMaterial({ color: BLOCK_COLORS[id] || 0xcccccc }));
    g.add(cube);
  } else if (isFruitKind(kind)) {
    // fruta del árbol: bolita del color de la fruta + rabito marrón, con física (cae al suelo)
    const F = FRUITS[kind.slice(6)] || FRUITS.apple;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8),
      new THREE.MeshLambertMaterial({ color: F.color }));
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.06),
      new THREE.MeshLambertMaterial({ color: 0x5a3a1e }));
    stem.position.y = 0.26;
    g.add(ball, stem);
  } else {
    // carne CRUDA rosada: al horno del menú para cocinarla (+14) o cómela tal cual (+6)
    const meat = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.3), new THREE.MeshLambertMaterial({ color: 0xd98880 }));
    const bone = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0xf5f5f5 }));
    bone.position.x = 0.3;
    g.add(meat, bone);
    if (kind !== "raw") kind = "raw";
  }
  g.position.set(x, y + 0.6, z);
  scene.add(g);
  const rec = { mesh: g, kind, t: Math.random() * 6 };
  if (isBlockKind(kind) || isFruitKind(kind)) {
    // los bloques y la fruta salen disparados y caen (luego el imán te los acerca)
    rec.vx = (Math.random() - 0.5) * 3; rec.vy = 4 + Math.random() * 2; rec.vz = (Math.random() - 0.5) * 3;
    rec.landed = false;
  }
  pickups.push(rec);
  // como máximo 14 recogibles: los bloques viejos salen primero (arco/garrote/carne se quedan)
  if (pickups.length > 14) {
    let ei = pickups.findIndex((q) => typeof q.kind === "string" && q.kind.indexOf("block:") === 0);
    if (ei < 0) ei = 0;
    unpick(ei);
  }
}
// quita un recogible liberando su geometría (sin fugas de GPU en partidas largas)
function unpick(i) {
  const p = pickups[i];
  if (!p) return;
  try {
    p.mesh.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { try { m.dispose(); } catch (e) {} });
    });
  } catch (e) {}
  try { scene.remove(p.mesh); } catch (e2) {}
  pickups.splice(i, 1);
}
function tickPickups(dt) {
  for (let i = pickups.length - 1; i >= 0; i--) {
    const p = pickups[i];
    p.t += dt;
    // bloques rotos y fruta: física + imán (acércate y son tuyos)
    if (isBlockKind(p.kind) || isFruitKind(p.kind)) {
      const dx = player.pos.x - p.mesh.position.x, dy = (player.pos.y + 1 - p.mesh.position.y), dz = player.pos.z - p.mesh.position.z;
      const d = Math.hypot(dx, dy, dz);
      if (!p.landed) {
        p.vy -= 22 * dt;
        p.mesh.position.x += p.vx * dt; p.mesh.position.y += p.vy * dt; p.mesh.position.z += p.vz * dt;
        const belowId = world.getBlock(Math.floor(p.mesh.position.x), Math.floor(p.mesh.position.y - 0.2), Math.floor(p.mesh.position.z));
        const thruTree = belowId === B.LEAVES || belowId === B.LOG; // madera y hojas no sostienen recogibles: todo lo del árbol cae al suelo
        if (p.vy <= 0 && !thruTree && isSolid(belowId)) {
          p.landed = true;
          p.mesh.position.y = Math.floor(p.mesh.position.y - 0.2) + 1.2;
        } else if (p.mesh.position.y < 1) { p.landed = true; p.mesh.position.y = 1.2; }
      } else {
        p.mesh.position.y += Math.sin(p.t * 3) * dt * 0.15;
      }
      p.mesh.rotation.y += dt * 3;
      if (d < 2.6 && (p.landed || d < 2)) {
        const s = 9 * dt / (d || 1); // imán de cerca: vuela hacia ti
        p.mesh.position.x += dx * s; p.mesh.position.y += dy * s; p.mesh.position.z += dz * s;
      }
      if (d < 1.4 || p.t > 90) {
        if (d < 1.4 && isFruitKind(p.kind)) {
          const F = FRUITS[p.kind.slice(6)] || FRUITS.apple;
          eatFood(10, F.heal, `${F.icon} ¡${F.name}! +${F.heal} PV y barriga`);
        } else if (d < 1.4) {
          gainBlock(parseInt(p.kind.slice(6), 10) || B.DIRT);
          S("pop");
          hud();
        }
        unpick(i);
      }
      continue;
    }
    p.mesh.rotation.y += dt * 2;
    p.mesh.position.y += Math.sin(p.t * 3) * dt * 0.3;
    const d = Math.hypot(player.pos.x - p.mesh.position.x, (player.pos.y + 1 - p.mesh.position.y), player.pos.z - p.mesh.position.z);
    if (d < 1.5) {
      unpick(i);
      if (p.kind === "bow") {
        bowTime = 60;
        toast("🏹 ¡Arco recogido! Clic = disparar (60 s) + tu espada sigue pegando");
        S("pop");
      } else if (p.kind === "club") {
        clubTime = 45;
        toast("🪨 ¡Garrote! Daño x3 + retroceso (45 s)");
        S("pop"); updateViewItem();
      } else if (p.kind === "cooked") {
        eatFood(35, 14, "🍖 ¡Cocinada! +14 PV y barriga llena");
      } else if (p.kind === "cookedfish") {
        eatFood(30, 12, "🐠 ¡Pescado cocinado! +12 PV y barriga llena");
      } else if (p.kind === "rawfish") {
        rawFish++;
        toast(`🐟 Pescado crudo ×${rawFish} — abre el horno (H) para cocinarlo`);
        S("eat");
        renderOven();
        hud();
      } else {
        rawMeat++;
        toast(`🍖 Carne cruda ×${rawMeat} — abre el horno (H) para cocinarla`);
        S("eat");
        renderOven();
        hud();
      }
    }
  }
}
function shootPlayerArrow() {
  const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0, "YXZ"));
  const from = new THREE.Vector3(player.pos.x, player.pos.y + player.eyeY() - 0.1, player.pos.z).addScaledVector(dir, 0.5);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0xffe9a3 }));
  mesh.position.copy(from);
  mesh.lookAt(from.clone().add(dir));
  scene.add(mesh);
  arrows.push({ mesh, vx: dir.x * 22, vy: dir.y * 22, vz: dir.z * 22, life: 2, foe: false, dmg: 3 * dmgMul });
  S("shoot");
}
function killMob(z) {
  scene.remove(z.mesh);
  zombies.splice(zombies.indexOf(z), 1);
  if (z.T.ai === "pet") { // 🐶 perritos inmortales: sin botín, vuelven al amanecer
    toast("⭐ " + (z.T.name || "Perrito") + " cayó… volverá contigo al amanecer 🌅");
    S("hurt");
    hud();
    return;
  }
  coins += z.T.coins + wave * 2; gainXp(z.T.xp);
  S("pop");
  if (z.type === "skeleton" && Math.random() < 0.35) {
    dropPickup("bow", z.mesh.position.x, z.mesh.position.y, z.mesh.position.z);
    toast("🏹 ¡El esqueleto soltó su arco!");
  }
  if (z.type === "brute" && Math.random() < 0.4) {
    dropPickup("club", z.mesh.position.x, z.mesh.position.y, z.mesh.position.z);
    toast("🪨 ¡El bruto soltó su garrote! (x3 daño + retroceso, 45 s)");
  }
  if (z.type === "witch" && Math.random() < 0.3) {
    dropPickup("cooked", z.mesh.position.x, z.mesh.position.y, z.mesh.position.z);
    toast("🧙 ¡La bruja soltó carne cocinada!");
  }
  if (z.type === "drowned" && Math.random() < 0.35) {
    dropPickup("rawfish", z.mesh.position.x, z.mesh.position.y, z.mesh.position.z);
  }
  if (z.T.foe === false) {
    if (z.type === "fish") dropPickup("rawfish", z.mesh.position.x, z.mesh.position.y, z.mesh.position.z);
    else dropPickup("raw", z.mesh.position.x, z.mesh.position.y, z.mesh.position.z);
  }
  hud();
  if (zombies.length === 0 && spawnPoint.planet && !shopPhase) {
    setTimeout(() => { if (running && !paused && spawnPoint.planet && zombies.length === 0 && !shopPhase && !dead) waveClear(); }, 2000);
  }
}
function gainXp(n) {
  xp += n;
  const need = level * 100;
  if (xp >= need) {
    xp -= need; level++;
    maxHp += 2; hp = maxHp; dmgMul += 0.1;
    toast(`⬆ ¡Nivel ${level}! +2 PV máx, +daño, curado total`);
    S("levelup");
  } else S("xp");
  hud();
}
function explode(z) {
  const m = z.mesh.position;
  scene.remove(z.mesh);
  zombies.splice(zombies.indexOf(z), 1);
  // destrozo en el terreno (nunca bedrock)
  const R = 2;
  for (let x = Math.floor(m.x) - R; x <= Math.floor(m.x) + R; x++)
    for (let y = Math.floor(m.y) - R; y <= Math.floor(m.y) + R; y++)
      for (let zz = Math.floor(m.z) - R; zz <= Math.floor(m.z) + R; zz++) {
        if (Math.hypot(x - m.x, y - m.y, zz - m.z) > R + 0.5) continue;
        if (world.getBlock(x, y, zz) === B.BEDROCK) continue;
        if (Math.random() < 0.75) world.setBlock(x, y, zz, B.AIR);
      }
  queueRemeshAround(m.x, m.z);
  S("boom");
  const d = Math.hypot(player.pos.x - m.x, (player.pos.y + 1 - m.y), player.pos.z - m.z);
  if (d < 5) hurtPlayer(z.T.dmg * (1 - d / 6) + 1);
  toast("💥 ¡Creeper!");
  if (zombies.length === 0 && spawnPoint.planet && !shopPhase) {
    setTimeout(() => { if (running && !paused && spawnPoint.planet && zombies.length === 0 && !shopPhase && !dead) waveClear(); }, 2000);
  }
}
function shootArrow(z) {
  const from = z.mesh.position.clone(); from.y += 1.4;
  const dir = new THREE.Vector3(player.pos.x - from.x, (player.pos.y + 1.2) - from.y, player.pos.z - from.z).normalize();
  const boltGreen = z.type === "witch"; // la bruja lanza ponzoña verde
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: boltGreen ? 0x7CFC00 : 0xffe9a3 }));
  mesh.position.copy(from);
  mesh.lookAt(from.clone().add(dir));
  scene.add(mesh);
  arrows.push({ mesh, vx: dir.x * 14, vy: dir.y * 14, vz: dir.z * 14, life: 3, foe: true, dmg: 2 + wave * 0.3 });
  S("shoot");
}
function tickArrows(dt) {
  for (let i = arrows.length - 1; i >= 0; i--) {
    const a = arrows[i];
    a.life -= dt;
    if (a.vy === undefined) { a.vy = 0; }
    a.vy -= 6 * dt;
    a.mesh.position.x += a.vx * dt; a.mesh.position.y += a.vy * dt; a.mesh.position.z += a.vz * dt;
    const bp = a.mesh.position;
    const hitBlock = world.getBlock(Math.floor(bp.x), Math.floor(bp.y), Math.floor(bp.z)) !== B.AIR;
    if (!a.foe) {
      // flecha del jugador: busca bicho (a los perritos no les da)
      let hit = null;
      for (const z of zombies) {
        if (z.T.ai === "pet") continue;
        const mp = z.mesh.position;
        if (Math.hypot(mp.x - bp.x, (mp.y + 1) - bp.y, mp.z - bp.z) < 1.1) { hit = z; break; }
      }
      if (hit) {
        hit.hp -= a.dmg; hit.flash = 0.12;
        S("hurt");
        if (hit.hp <= 0) killMob(hit);
        scene.remove(a.mesh); arrows.splice(i, 1); continue;
      }
    } else {
      const d = Math.hypot(player.pos.x - bp.x, (player.pos.y + 1 - bp.y), player.pos.z - bp.z);
      if (d < 1) { hurtPlayer(a.dmg); S("hurt"); scene.remove(a.mesh); arrows.splice(i, 1); continue; }
    }
    if (hitBlock || a.life <= 0 || bp.y < 0) { scene.remove(a.mesh); arrows.splice(i, 1); }
  }
}
function hurtPlayer(n) {
  if (dead || !running) return;
  // dentro del refugio aguantas el doble (60% menos de daño)
  if (insideShelter()) n *= 0.4;
  hp -= n;
  hud();
  if (hp <= 0 && !dead) die();
}
function tickMobs(dt) {
  if (paused || dead || !running) return;
  const nightM = dayCycle ? Math.sin(dayTime * Math.PI * 2) < -0.15 : false; // noche (para la quema solar)
  // la otra mitad de la horda aporrea la tienda (solo arena ZS)
  if (spawnPoint.planet) shopTick(dt);
  const px = player.pos.x, pz = player.pos.z;
  for (let i = zombies.length - 1; i >= 0; i--) {
    const z = zombies[i];
    const m = z.mesh.position;
    const dx = px - m.x, dz = pz - m.z;
    const d = Math.hypot(dx, dz);
    // destello rojo al recibir golpe
    if (z.flash > 0) {
      z.flash -= dt;
      for (const mt of z.rig.mats) mt.emissive.setHex(0x771111);
      if (z.flash <= 0) for (const mt of z.rig.mats) mt.emissive.setHex(0x000000);
    }
    // ☀️ al salir el sol los monstruos se prenden fuego (craft, bajo el cielo, fuera del agua)
    if (mode === "craft" && z.T.foe !== false && z.type !== "drowned" && dayCycle && !nightM) {
      z.burnT = (z.burnT || 0) + dt;
      if (z.burnT > 0.5) {
        z.burnT = 0;
        const bX = Math.floor(m.x), bHe = Math.floor(m.y), bZ = Math.floor(m.z);
        const inWater = world.getBlock(bX, bHe, bZ) === B.WATER || world.getBlock(bX, bHe + 1, bZ) === B.WATER;
        let shade = false;
        if (!inWater) {
          for (let sy = bHe + 2; sy <= bHe + 12 && sy < WORLD_H; sy++) {
            if (isSolid(world.getBlock(bX, sy, bZ))) { shade = true; break; }
          }
        }
        if (!inWater && !shade) {
          z.hp -= 2;
          z.wasBurning = true;
          z.flash = Math.max(z.flash, 0.05);
          for (const mt of z.rig.mats) mt.emissive.setHex(0xcc4400);
          spawnFlame(m.x, m.y + 1.2, m.z);
          if (z.hp <= 0) { killMob(z); continue; }
        } else if (z.wasBurning) {
          z.wasBurning = false;
          if (z.flash <= 0) for (const mt of z.rig.mats) mt.emissive.setHex(0x000000);
        }
      }
    }
    if (z.swing > 0) z.swing -= dt;
    // animación: balanceo de brazos/piernas al moverse (los pasivos usan su propia velocidad)
    z.phase += z.T.ai === "graze" ? dt * (1.2 + (z.spd || 0) * 3.2) : dt * (2 + Math.min(d, 12) * 0.55);
    animateRig(z);
    if (z.T.ai === "explode") {
      if (d < 7) {
        if (d > 0.01) { const sp = z.T.speed * dt; m.x += (dx / d) * sp; m.z += (dz / d) * sp; snapMob(z); }
        if (d < 2.2) {
          if (!z.fusing) { z.fusing = true; S("fuse"); }
          z.fuse += dt;
          z.mesh.scale.setScalar(z.T.scale * (1 + Math.sin(z.fuse * 30) * 0.08 + z.fuse * 0.15));
          if (z.fuse > 0.8) { explode(z); continue; }
        } else z.fuse = 0;
        z.mesh.rotation.y = Math.atan2(dx, dz);
        continue;
      }
      z.fuse = 0;
    }
    if (z.T.ai === "shooter") {
      z.shootT -= dt;
      if (d > 13) { if (d > 0.01) { const sp = z.T.speed * dt; m.x += (dx / d) * sp; m.z += (dz / d) * sp; snapMob(z); } }
      else if (d < 7) { if (d > 0.01) { const sp = z.T.speed * 0.7 * dt; m.x -= (dx / d) * sp; m.z -= (dz / d) * sp; snapMob(z); } }
      else { // strafe lateral
        const sp = z.T.speed * 0.6 * dt;
        m.x += (-dz / d) * sp; m.z += (dx / d) * sp; snapMob(z);
      }
      if (z.shootT <= 0 && d < 16) { z.shootT = 2.5; shootArrow(z); }
      z.mesh.rotation.y = Math.atan2(dx, dz);
      meleeHit(z, d, dt);
      continue;
    }
    if (z.T.ai === "leap") {
      z.leapT -= dt;
      if (d > 0.01) { const sp = z.T.speed * dt; m.x += (dx / d) * sp; m.z += (dz / d) * sp; snapMob(z); }
      if (z.leapT <= 0 && d < 8 && d > 2) {
        z.leapT = 2 + Math.random();
        m.y += 1.6; // salto de araña
      }
      z.mesh.rotation.y = Math.atan2(dx, dz);
      meleeHit(z, d, dt);
      continue;
    }
    // nadadores (pez, ahogado): viven en el agua, a flote bajo la superficie
    if (z.T.ai === "swim") {
      const wx = Math.floor(m.x), wz = Math.floor(m.z);
      const inWater = world.getBlock(wx, Math.floor(m.y + 0.4), wz) === B.WATER;
      if (inWater) {
        // superficie: primer no-agua hacia arriba; nada un poco por debajo
        let surf = Math.floor(m.y + 0.4);
        for (let y = surf; y < surf + 8; y++) { if (world.getBlock(wx, y, wz) !== B.WATER) { surf = y; break; } }
        const targetY = surf - 0.8;
        m.y += Math.max(-2.5 * dt, Math.min(2.5 * dt, targetY - m.y));
        z.leapT -= dt; // temporizador de cambio de rumbo
        if (z.T.foe) {
          // AHOGADO: va a por ti también en el agua
          if (z.leapT <= 0 || d < 3) { z.leapT = 1 + Math.random(); z.wander = Math.atan2(dx, dz); }
          if (d > 0.01) {
            const sp = z.T.speed * dt;
            const nx = m.x + (dx / d) * sp, nz = m.z + (dz / d) * sp;
            if (world.getBlock(Math.floor(nx), Math.floor(m.y), Math.floor(nz)) === B.WATER) { m.x = nx; m.z = nz; z.spd = z.T.speed; }
          }
          meleeHit(z, d, dt);
        } else {
          // PEZ: pasea y huye si le pegan
          if (z.leapT <= 0) { z.leapT = 2 + Math.random() * 3; z.wander = Math.random() * Math.PI * 2; }
          let dirx = Math.sin(z.wander || 0), dirz = Math.cos(z.wander || 0), sp = z.T.speed * 0.5;
          if (z.fleeT > 0) {
            z.fleeT -= dt;
            const pd = Math.hypot(px - m.x, pz - m.z) || 1;
            dirx = (m.x - px) / pd; dirz = (m.z - pz) / pd; sp = z.T.speed;
          }
          const nx = m.x + dirx * sp * dt, nz = m.z + dirz * sp * dt;
          if (world.getBlock(Math.floor(nx), Math.floor(m.y), Math.floor(nz)) === B.WATER) { m.x = nx; m.z = nz; z.spd = sp; }
          else z.leapT = 0; // pared de agua: gira
          z.mesh.rotation.y = Math.atan2(dirx, dirz);
        }
        continue;
      }
      // fuera del agua: el ahogado sale a por ti, el pez se queda varado
      snapMob(z);
      if (z.T.foe) {
        if (d > 0.01) {
          const sp = Math.min(1.4 + wave * 0.05, 3) * dt;
          m.x += (dx / d) * sp; m.z += (dz / d) * sp;
          snapMob(z);
          z.mesh.rotation.y = Math.atan2(dx, dz);
        }
        meleeHit(z, d, dt);
      }
      continue;
    }
    // 🐶 PERRITOS (pet): te esperan, te siguen a tu lado y muerden a tus enemigos
    if (z.T.ai === "pet") {
      z.biteT = (z.biteT || 0) - dt;
      z.tagT = (z.tagT || 0) + dt;
      if (z.tag) z.tag.material.opacity = z.tagT < 4 ? 1 : Math.max(0.22, 1 - (z.tagT - 4) * 0.3); // se transparenta solo
      if (z.hp < (z.maxHp || z.T.hp)) z.hp = Math.min(z.maxHp || z.T.hp, z.hp + dt * 1.5); // se curan solos
      z.phase += dt * (1.5 + (z.spd || 0) * 2.5);
      const nm = z.T.name || "Perrito";
      if (!z.tamed) {
        // te espera cerca de casa: si te acercas, ¡se une!
        z.leapT -= dt;
        if (z.leapT <= 0) { z.leapT = 3 + Math.random() * 3; z.wander = Math.random() * Math.PI * 2; }
        const hd0 = Math.hypot(dx, dz);
        if (hd0 < 4.5) {
          z.tamed = true; z.maxHp = z.T.hp; z.hp = z.T.hp;
          toast("⭐ ¡" + nm + " se unió a tu aventura! Te seguirá y te defenderá 🐶");
          S("bark"); S("pop");
        } else if (hd0 > 2) {
          const hx = (z.homeX ?? m.x) - m.x, hz = (z.homeZ ?? m.z) - m.z;
          const hh = Math.hypot(hx, hz);
          if (hh > 6) { m.x += (hx / hh) * z.T.speed * 0.5 * dt; m.z += (hz / hh) * z.T.speed * 0.5 * dt; z.spd = z.T.speed * 0.5; }
          else if (hd0 < 12) { m.x += (dx / hd0) * z.T.speed * 0.4 * dt; m.z += (dz / hd0) * z.T.speed * 0.4 * dt; z.spd = z.T.speed * 0.4; }
          else { m.x += Math.sin(z.wander || 0) * z.T.speed * 0.25 * dt; m.z += Math.cos(z.wander || 0) * z.T.speed * 0.25 * dt; z.spd = z.T.speed * 0.25; }
          snapMob(z);
          z.mesh.rotation.y = Math.atan2(dx, dz);
        } else z.spd = 0;
        separatePet(z, dt); snapMob(z); // nunca encimados, pegados al suelo
        poseLegs(z, (z.spd || 0) > 0.1 ? "walk" : "stand");
        if (z.rig.head) z.rig.head.mesh.rotation.x = Math.sin(z.phase * 0.5) * 0.08;
        wagTail(z, 1.2);
        continue;
      }
      const pMoving = !!(input.forward || input.back || input.left || input.right);
      // domesticada: muerde al enemigo más cercano (hasta 14)
      let foe = null, fd = 14;
      for (const o of zombies) {
        if (o === z || o.T.foe === false) continue;
        const od = Math.hypot(o.mesh.position.x - m.x, o.mesh.position.z - m.z);
        if (od < fd) { fd = od; foe = o; }
      }
      if (foe) {
        z.idleT = 0; z.mood = "stand";
        const fm = foe.mesh.position;
        const fx = fm.x - m.x, fz = fm.z - m.z, fdd = Math.hypot(fx, fz) || 1;
        if (fdd > 1.6) { m.x += (fx / fdd) * 4.6 * dt; m.z += (fz / fdd) * 4.6 * dt; z.spd = 4.6; snapMob(z); }
        else if (z.biteT <= 0) {
          z.biteT = 0.8;
          foe.hp -= 2.5; foe.flash = 0.15;
          S("bark");
          spawnBreakBurst(fm.x, fm.y + 1, fm.z, 0xff5533); // ¡ñam!
          if (foe.hp <= 0) { killMob(foe); z.spinT = 0.6; S("bark"); } // ¡vuelta de la victoria!
        } else z.spd = 0;
        z.mesh.rotation.y = Math.atan2(fx, fz);
      } else {
        // sin enemigos: te sigue a tu LADO (nunca en la línea de tiro); quieto = sentarse/dormir/jugar
        if (pMoving) {
          if ((z.idleT || 0) > 6) { z.spinT = 0.6; S("bark"); } // ¡qué alegría verte moverte! vuelta + salto
          z.idleT = 0; z.mood = "stand";
        } else {
          z.idleT = (z.idleT || 0) + dt;
          if (z.idleT > 18) { if (z.mood !== "sleep") { z.mood = "sleep"; toast("💤 " + nm + " se echó a dormir… (muévete y se despierta)"); } }
          else if (z.idleT > 6) z.mood = "sit";
          else z.mood = "stand";
        }
        // punto al LADO (formación: 0 izquierda, 1 derecha, resto atrás — nunca encimados)
        const fx0 = -Math.sin(player.yaw), fz0 = -Math.cos(player.yaw);
        const pack = zombies.filter((q) => q.T.ai === "pet");
        const slot = pack.indexOf(z) % 3;
        let offX, offZ;
        if (slot === 0) { offX = fz0 * 1.7; offZ = -fx0 * 1.7; }
        else if (slot === 1) { offX = -fz0 * 1.7; offZ = fx0 * 1.7; }
        else { offX = -fx0 * (2.2 + slot); offZ = -fz0 * (2.2 + slot); }
        const desX = px + offX, desZ = pz + offZ;
        const gx = desX - m.x, gz = desZ - m.z, gd = Math.hypot(gx, gz);
        const hd = Math.hypot(dx, dz) || 0.001;
        if (hd > 30) { m.x = desX; m.z = desZ; snapMob(z); z.spd = 0; }
        else if (gd > 1.1) { const sp = hd > 10 ? 5 : z.T.speed; m.x += (gx / gd) * sp * dt; m.z += (gz / gd) * sp * dt; z.spd = sp; snapMob(z); }
        else z.spd = 0;
        z.mesh.rotation.y = Math.atan2(dx, dz);
      }
      separatePet(z, dt); // nunca encimados (ni peleando ni siguiéndote)
      if (z.spinT > 0) { // 🎾 juega: vuelta + salto
        z.spinT -= dt;
        z.mesh.rotation.y += dt * 10.5;
        const pr = 1 - Math.max(0, z.spinT) / 0.6;
        snapMob(z); m.y += Math.sin(pr * Math.PI) * 0.7;
        poseLegs(z, "walk");
        if (z.rig.head) z.rig.head.mesh.rotation.x = -0.2;
        wagTail(z, 3);
      } else {
        snapMob(z);
        if ((z.spd || 0) > 0.1) { // andando: patas en diagonal
          poseLegs(z, "walk");
          if (z.rig.head) z.rig.head.mesh.rotation.x = Math.sin(z.phase * 0.5) * 0.08;
        } else if (foe) { // quieto en combate: alerta
          poseLegs(z, "stand");
          if (z.rig.head) z.rig.head.mesh.rotation.x = 0.3;
        } else if (z.mood === "sleep") { // 😴 dormido: tumbado, cabeza gacha
          poseLegs(z, "sleep");
          m.y -= 0.3;
          if (z.rig.head) z.rig.head.mesh.rotation.x = 0.55;
        } else if (z.mood === "sit") { // 🪑 sentado: traseras dobladas, cabeza alta
          poseLegs(z, "sit");
          m.y -= 0.16;
          if (z.rig.head) z.rig.head.mesh.rotation.x = -0.25;
        } else {
          poseLegs(z, "stand");
          if (z.rig.head) z.rig.head.mesh.rotation.x = Math.sin(z.phase * 0.5) * 0.08;
        }
        wagTail(z, z.mood === "sleep" ? 0.6 : 2.2);
      }
      continue;
    }
    // graze (vaca, cerdo, oveja): pasea y huye si le pegan; las crías crecen
    if (z.T.ai === "graze") {
      if (z.grow > 0) {
        z.grow -= dt;
        const k = 1 - Math.max(0, z.grow) / 60; // 0 -> 1
        z.mesh.scale.setScalar(z.baseScale * (0.5 + 0.5 * k));
        if (z.grow <= 0) { z.baby = false; z.hp = z.T.hp; }
      }
      z.leapT -= dt; // reutilizado como temporizador de cambio de rumbo
      if (z.leapT <= 0) {
        z.leapT = 3 + Math.random() * 4;
        z.wander = Math.random() * Math.PI * 2;
      }
      let dirx = Math.sin(z.wander || 0), dirz = Math.cos(z.wander || 0), sp = z.T.speed * 0.4;
      const pd = Math.hypot(px - m.x, pz - m.z);
      if (z.fleeT > 0) {
        // ¡huye del jugador!
        z.fleeT -= dt;
        dirx = (m.x - px) / (pd || 1); dirz = (m.z - pz) / (pd || 1);
        sp = z.T.speed;
      } else if (pd < 4) { dirx = (m.x - px) / (pd || 1); dirz = (m.z - pz) / (pd || 1); sp = z.T.speed * 0.7; }
      m.x += dirx * sp * dt; m.z += dirz * sp * dt;
      z.spd = sp; // su velocidad real mueve la animación (no tu distancia)
      snapMob(z);
      z.mesh.rotation.y = Math.atan2(dirx, dirz);
      continue;
    }
    // chase (zombi, bruto)
    if (d > 0.01) {
      const sp = Math.min(z.T.speed + wave * 0.12, 5) * dt;
      m.x += (dx / d) * sp; m.z += (dz / d) * sp;
      snapMob(z);
      z.mesh.rotation.y = Math.atan2(dx, dz);
    }
    meleeHit(z, d, dt);
  }
  tickArrows(dt);
}
function snapMob(z) {
  const m = z.mesh.position;
  let g = -1;
  const gy = Math.floor(m.y);
  for (let y = gy + 2; y > gy - 10 && y > 0; y--) {
    if (isSolid(world.getBlock(Math.floor(m.x), y, Math.floor(m.z)))) { g = y + 1; break; }
  }
  m.y = g === -1 ? Math.max(0, m.y - 20 * 0.016) : g;
}
// Balancea brazos/piernas/patas con la fase de marcha; el creeper a punto de
// explotar se hincha en blanco en vez de balancearse.
function animateRig(z) {
  const r = z.rig, ph = z.phase;
  if (z.T.ai === "swim" && !z.T.foe) {
    // pez: la cola menea de lado a lado, el cuerpo acompaña
    const tail = r.extras[0];
    if (tail) tail.piv.rotation.y = Math.sin(ph * 6) * 0.6;
    z.mesh.rotation.z = Math.sin(ph * 6) * 0.08;
    return;
  }
  if (z.T.ai === "graze") {
    // cuadrúpedo de verdad: pares diagonales en oposición (del-izq + tras-der),
    // cabeza que pace abajo a comer en ciclos lentos y cola que menea
    const w1 = Math.sin(ph) * 0.7, w2 = Math.sin(ph + Math.PI) * 0.7;
    const L = r.extras;
    if (L[0]) L[0].piv.rotation.x = w1;
    if (L[3]) L[3].piv.rotation.x = w1;
    if (L[1]) L[1].piv.rotation.x = w2;
    if (L[2]) L[2].piv.rotation.x = w2;
    for (const e of L) e.piv.rotation.y = 0;
    if (r.head) {
      const eat = Math.pow(Math.sin(ph * 0.33) * 0.5 + 0.5, 2); // 0..1 lento
      r.head.mesh.position.y = r.head.baseY - eat * 0.34 * r.head.s;
      r.head.mesh.rotation.x = eat * 0.7 + Math.sin(ph * 2) * 0.05;
    }
    if (r.tail) r.tail.rotation.z = Math.sin(ph * 2.2) * 0.4;
    if (z.fuse > 0) for (const mt of r.mats) mt.emissive.setHex(0x888888);
    return;
  }
  const w = Math.sin(ph) * 0.65, w2 = Math.sin(ph + Math.PI) * 0.65;
  if (z.swing > 0) {
    // ¡tajo! brazo del arma arriba y golpe seco hacia abajo
    const k = z.swing / 0.4;
    if (r.armR) r.armR.rotation.x = -2.4 + (1 - k) * 2.6;
    if (r.armL) r.armL.rotation.x = w * 0.3;
  } else {
    if (r.armL) r.armL.rotation.x = z.T.ai === "shooter" ? -1.2 : w; // arquero: arco siempre en alto
    if (r.armR) r.armR.rotation.x = z.T.ai === "shooter" ? w * 0.3 : w2;
  }
  if (r.legL) r.legL.rotation.x = w2 * 0.8;
  if (r.legR) r.legR.rotation.x = w * 0.8;
  for (const e of r.extras) e.piv.rotation.y = Math.sin(ph * 1.7 + e.ph) * 0.45; // patas de araña/creeper
  if (z.fuse > 0) for (const mt of r.mats) mt.emissive.setHex(0x888888);
}
function shopTick(dt) {
  if (shopPhase || zombies.length === 0) return;
  // aporreo a la tienda cada 4 s mientras haya oleada
  shopTick._t = (shopTick._t || 0) + dt;
  if (shopTick._t > 4) {
    shopTick._t = 0;
    shopHp -= 2 + wave;
    if (shopHp <= 0) { shopHp = 0; hud(); shopDestroyed(); return; }
    hud();
  }
}
function shopDestroyed() {
  dead = true;
  show($("death"), true);
  if ($("deathMsg")) $("deathMsg").textContent = `💎 La tienda cayó en la oleada ${wave} — FIN DEL JUEGO (${coins} monedas)`;
  if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) {} }
}
function die() {
  dead = true;
  show($("death"), true);
  updateModeBtn();
  if ($("deathMsg")) $("deathMsg").textContent = `Caíste en la oleada ${wave} con ${coins} monedas`;
  if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) {} }
}
function respawn() {
  player.pos.set(spawnPoint.x, spawnPoint.y + 1, spawnPoint.z);
  hp = maxHp; hunger = hungerMax; hungerWarned = false; dead = false;
  show($("death"), false);
  updateModeBtn();
  if (!paused) lockPointer();
}
// ---------- tienda ----------
const SHOP = [
  { id: "curar", cat: "equipo", icon: "❤", name: "Curar +10 PV", base: 30, run: () => { hp = Math.min(maxHp, hp + 10); } },
  { id: "vidamax", cat: "equipo", icon: "❤", name: "Vida máx +5", base: 100, scale: 1.6, run: () => { maxHp += 5; hp += 5; } },
  { id: "dano", cat: "equipo", icon: "🗡", name: "Daño +25%", base: 150, scale: 1.7, run: () => { dmgMul += 0.25; } },
  { id: "botas", cat: "equipo", icon: "🥾", name: "Velocidad +10%", base: 120, scale: 1.8, max: 3, run: () => { player.walkSpeed *= 1.1; player.sprintSpeed *= 1.1; } },
  { id: "bloques", cat: "bloques", icon: "🧱", name: "Bloques fort ×32", base: 50, run: () => { inv[B.COBBLE] = (inv[B.COBBLE] || 0) + 32; } },
  { id: "reparar", cat: "tienda", icon: "🏠", name: "Reparar tienda +25", base: 80, scale: 1.4, run: () => { shopHp = Math.min(shopMax, shopHp + 25); } },
  { id: "muralla", cat: "tienda", icon: "💎", name: "Tienda PV máx +25", base: 200, scale: 1.6, run: () => { shopMax += 25; shopHp += 25; } },
  { id: "refugio", cat: "bloques", icon: "🏠", name: "Refugio listo (construir aquí)", base: 150, run: () => { const s = buildShelterAt(Math.round(player.pos.x) + 6, Math.round(player.pos.z) + 6); if (s) { shelterPos = s; toast("🏠 ¡Refugio construido! Entra para curarte y cubrirte"); pointToShelter(); } } },
];
const shopBought = {};
function shopCost(it) {
  const n = shopBought[it.id] || 0;
  return price(Math.round(it.base * Math.pow(it.scale || 1, n)));
}
function openShop() {
  if (!running || !spawnPoint.planet || dead) return;
  hideAllModals();
  if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) {} }
  show($("svShopPanel"), true);
  renderShop();
}
function closeShop() {
  show($("svShopPanel"), false);
  if (!dead && running && !paused) lockPointer();
  if (shopPhase && zombies.length === 0 && !dead) {
    // la próxima oleada cae 5 s después de cerrar
    shopPhase = false; nextWaveT = 5;
    toast("🌊 La próxima oleada llega en 5 s… ¡prepárate!");
  }
}
function renderShop() {
  const rows = $("svShopRows"); if (!rows) return;
  rows.innerHTML = "";
  const title = $("svShopTitle");
  if (title) title.textContent = `🛒 Tienda — 🪙 ${coins} monedas`;
  const cats = $("svShopCats");
  if (cats) {
    cats.innerHTML = "";
    for (const [id, label] of [["todo", "Todo"], ["equipo", "⚔ Equipo"], ["bloques", "🧱 Bloques"], ["tienda", "🏠 Tienda"]]) {
      const b = document.createElement("button");
      b.textContent = label;
      b.style.cssText = "margin:2px;padding:6px 10px;border-radius:8px;cursor:pointer;" + (shopCat === id ? "background:#ffd94d;" : "");
      b.addEventListener("click", () => { shopCat = id; renderShop(); });
      cats.appendChild(b);
    }
  }
  if (shopTab === "sell") {
    const entries = Object.entries(inv).filter(([, n]) => n > 0).slice(0, 24);
    if (!entries.length) rows.innerHTML = `<p style="color:#999">Vacío — rompe bloques para vender botín.</p>`;
    for (const [id, n] of entries) {
      const r = document.createElement("div");
      r.style.cssText = "display:flex;gap:8px;align-items:center;justify-content:space-between;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.25);border-radius:8px;padding:6px 10px;margin:4px 0;color:#fff";
      const val = 2 + Math.floor(Number(id) / 10);
      r.innerHTML = `<span>${BLOCK_NAMES[id] || ("Bloque " + id)} ×${n} <small style="color:#ffd94d">+${val} 🪙/u</small></span>`;
      const b = document.createElement("button");
      b.textContent = `Vender todo (+${val * n})`;
      b.addEventListener("click", () => { coins += val * n; inv[id] = 0; hud(); renderShop(); updateHotbarCounts(); });
      r.appendChild(b); rows.appendChild(r);
    }
    return;
  }
  for (const it of SHOP) {
    if (shopCat !== "todo" && it.cat !== shopCat) continue;
    const n = shopBought[it.id] || 0;
    if (it.max && n >= it.max) continue;
    const c = shopCost(it);
    const r = document.createElement("div");
    r.style.cssText = "display:flex;gap:8px;align-items:center;justify-content:space-between;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.25);border-radius:8px;padding:6px 10px;margin:4px 0;color:#fff";
    r.innerHTML = `<span>${it.icon} <b>${it.name}</b> <small style="color:#ffd94d">${c} 🪙${n ? ` · nv.${n}` : ""}</small></span>`;
    const b = document.createElement("button");
    b.textContent = coins >= c ? "Comprar" : `${c} 🪙`;
    b.disabled = coins < c;
    b.addEventListener("click", () => {
      const cc = shopCost(it);
      if (coins < cc) return;
      coins -= cc; shopBought[it.id] = (shopBought[it.id] || 0) + 1;
      it.run(); hud(); renderShop(); S("click");
    });
    r.appendChild(b); rows.appendChild(r);
  }
  const foot = $("svShopFoot");
  if (foot) foot.innerHTML = `🪙 ${coins} monedas · 🏠 tienda ${Math.ceil(shopHp)}/${shopMax} PV · ❤ tú ${Math.ceil(hp)}/${maxHp} PV — ✕ / E / Esc para volver`;
}
// ---------- HORNO del menú (cocinar carne) ----------
// Carne cruda de caza -> cocinada (+14 PV). El horno es un panel del menú (H).
function ensureOvenPanel() {
  if ($("zsOvenPanel")) return;
  const d = document.createElement("div");
  d.id = "zsOvenPanel";
  d.hidden = true;
  d.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:80;background:rgba(20,12,6,.95);border:2px solid #ff9b2e;border-radius:12px;padding:14px 16px;color:#fff;min-width:280px;max-width:92vw;text-align:center;font-family:inherit";
  d.innerHTML = `<b style="font-size:17px">🔥 Horno</b><div id="zsOvenInfo" style="margin:8px 0;font-size:15px"></div>
    <div id="zsOvenBar" style="height:10px;background:#111;border:1px solid #666;border-radius:5px;overflow:hidden;margin:6px 0"><i id="zsOvenFill" style="display:block;height:100%;width:0;background:linear-gradient(#fff,#ff9b2e)"></i></div>
    <div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:8px">
    <button id="zsCookBtn" style="background:#3a2410;color:#ffd94d;border:2px solid #ff9b2e;border-radius:8px;padding:6px 10px;cursor:pointer;font-size:14px">🍖 Cocinar 1</button>
    <button id="zsCookFishBtn" style="background:#10283a;color:#9bdcff;border:2px solid #4da3ff;border-radius:8px;padding:6px 10px;cursor:pointer;font-size:14px">🐟 Cocinar 1</button>
    <button id="zsEatRawBtn" style="background:#3a2410;color:#ffb46b;border:2px solid #ff9b2e;border-radius:8px;padding:6px 10px;cursor:pointer;font-size:14px">😋 Cruda +6</button>
    <button id="zsEatCookedBtn" style="background:#3a2410;color:#ffd94d;border:2px solid #ff9b2e;border-radius:8px;padding:6px 10px;cursor:pointer;font-size:14px">🍽 Cocinada +14</button>
    <button id="zsEatRawFishBtn" style="background:#10283a;color:#9bdcff;border:2px solid #4da3ff;border-radius:8px;padding:6px 10px;cursor:pointer;font-size:14px">🐟 Crudo +5</button>
    <button id="zsEatCookedFishBtn" style="background:#10283a;color:#9bdcff;border:2px solid #4da3ff;border-radius:8px;padding:6px 10px;cursor:pointer;font-size:14px">🐠 Cocinado +12</button>
    <button id="zsOvenXBtn" style="background:#3a2410;color:#fff;border:2px solid #888;border-radius:8px;padding:6px 10px;cursor:pointer;font-size:14px">✕</button></div>
    <div style="font-size:12px;color:#ffb46b;margin-top:6px">H = abrir/cerrar · cocinar tarda 3 s por pieza</div>`;
  document.body.appendChild(d);
  on($("zsCookBtn"), "click", () => startCooking("meat"));
  on($("zsCookFishBtn"), "click", () => startCooking("fish"));
  on($("zsEatRawBtn"), "click", eatRaw);
  on($("zsEatCookedBtn"), "click", eatCooked);
  on($("zsEatRawFishBtn"), "click", eatRawFish);
  on($("zsEatCookedFishBtn"), "click", eatCookedFish);
  on($("zsOvenXBtn"), "click", closeOven);
}
function renderOven() {
  ensureOvenPanel();
  const el = $("zsOvenInfo");
  if (el) el.textContent = `🥩 Cruda ×${rawMeat} · 🍖 Cocinada ×${cookedMeat} · 🐟 Crudo ×${rawFish} · 🐠 Cocinado ×${cookedFish}${cooking ? " · 🔥 cocinando…" : ""} · 🍗 ${Math.floor(hunger)}/100`;
  const f = $("zsOvenFill");
  if (f) f.style.width = cooking ? Math.round((1 - cookT / 3) * 100) + "%" : "0%";
}
function openOven() {
  if (!running || dead) return;
  ensureOvenPanel();
  if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) {} }
  show($("zsOvenPanel"), true);
  renderOven();
}
function closeOven() {
  show($("zsOvenPanel"), false);
  if (!dead && running && !paused) lockPointer();
}
// comer: llena la barriga y cura (la barra verde es el hambre, la azul la salud)
function eatFood(h, heal, msg) {
  hunger = Math.min(hungerMax, hunger + h);
  hp = Math.min(maxHp, hp + heal);
  S("eat"); toast(msg); renderOven(); hud(); updateBars();
}
// barras del HUD: ❤ SALUD y 🍗 HAMBRE (sector izquierdo)
function updateBars() {
  const hpf = $("forgeManaFill"); if (hpf) hpf.style.width = Math.max(0, Math.min(100, (hp / maxHp) * 100)) + "%";
  const hpv = $("forgeManaVal"); if (hpv) hpv.textContent = Math.ceil(Math.max(0, hp)) + "/" + maxHp;
  const huf = $("forgeSTFill"); if (huf) huf.style.width = Math.max(0, Math.min(100, hunger)) + "%";
  const huv = $("forgeSTVal"); if (huv) huv.textContent = Math.floor(Math.max(0, hunger));
}
function startCooking(kind) {
  if (cooking) { toast("🔥 Ya se está cocinando…"); return; }
  if (kind === "fish") {
    if (rawFish <= 0) { toast("🐟 Sin pescado crudo: pesca peces en el agua"); return; }
    cooking = "fish";
  } else {
    if (rawMeat <= 0) { toast("🥩 Sin carne cruda: caza vacas/cerdos/ovejas"); return; }
    cooking = "meat";
  }
  cookT = 3;
  S("click"); renderOven();
}
function eatRaw() {
  if (rawMeat <= 0) { toast("🥩 No tienes carne cruda"); return; }
  rawMeat--; eatFood(15, 6, "😋 +6 PV y barriga llena (cruda — cocínala para +14)");
}
function eatCooked() {
  if (cookedMeat <= 0) { toast("🍖 Cocina carne primero (botón Cocinar)"); return; }
  cookedMeat--; eatFood(35, 14, "🍖 ¡Qué rica! +14 PV y mucha barriga");
}
function eatRawFish() {
  if (rawFish <= 0) { toast("🐟 No tienes pescado crudo"); return; }
  rawFish--; eatFood(12, 5, "😋 +5 PV (crudo — cocínalo para +12)");
}
function eatCookedFish() {
  if (cookedFish <= 0) { toast("🐟 Cocina pescado primero (botón Cocinar)"); return; }
  cookedFish--; eatFood(30, 12, "🐟 ¡Pescado al punto! +12 PV y mucha barriga");
}
function tickOven(dt) {
  if (!cooking) return;
  cookT -= dt;
  const f = $("zsOvenFill");
  if (f) f.style.width = Math.round((1 - Math.max(0, cookT) / 3) * 100) + "%";
  if (cookT <= 0) {
    if (cooking === "fish") { rawFish = Math.max(0, rawFish - 1); cookedFish++; toast("🔥 ¡Pescado listo! 🐟 +1 cocinado (cómelo en el horno)"); }
    else { rawMeat = Math.max(0, rawMeat - 1); cookedMeat++; toast("🔥 ¡Carne lista! 🍖 +1 cocinada (cómela en el horno)"); }
    cooking = null;
    S("pop");
    renderOven();
  }
}
// ---------- ARMAS (todos los modos): espadas fabricables con bloques ----------
function ensureWeaponPanel() {
  if ($("weaponPanel")) return;
  const d = document.createElement("div");
  d.id = "weaponPanel";
  d.hidden = true;
  d.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:80;background:rgba(12,14,20,.95);border:2px solid #9bdcff;border-radius:12px;padding:14px 16px;color:#fff;min-width:300px;max-width:92vw;text-align:center;font-family:inherit";
  d.innerHTML = `<b style="font-size:17px">🗡 Armas</b><div id="weaponRows" style="margin:8px 0;display:flex;flex-direction:column;gap:6px"></div>
    <div style="display:flex;gap:6px;justify-content:center"><button id="weaponXBtn" style="background:#222a33;color:#fff;border:2px solid #888;border-radius:8px;padding:6px 10px;cursor:pointer;font-size:14px">✕</button></div>
    <div style="font-size:12px;color:#9fb3c8;margin-top:6px">G = abrir/cerrar · clic = golpear (puños ×1)</div>`;
  document.body.appendChild(d);
  on($("weaponXBtn"), "click", closeWeaponPanel);
}
function swordCostText(sw) {
  return Object.entries(sw.cost).map(([id, n]) => `${BLOCK_NAMES[id] || id} ${(inv[id] || 0)}/${n}`).join(" + ");
}
function renderWeaponPanel() {
  ensureWeaponPanel();
  const rows = $("weaponRows"); if (!rows) return;
  rows.innerHTML = "";
  SWORDS.forEach((sw, i) => {
    const can = Object.entries(sw.cost).every(([id, n]) => (inv[id] || 0) >= n);
    const eq = swordTier === i;
    const r = document.createElement("div");
    r.style.cssText = "display:flex;gap:8px;align-items:center;justify-content:space-between;background:rgba(0,0,0,.35);border:2px solid " + (eq ? "#7CFC00" : "rgba(155,220,255,.4)") + ";border-radius:8px;padding:6px 10px";
    r.innerHTML = `<span style="text-align:left">${sw.icon} <b>${sw.name}</b><br><small style="color:#ffd94d">daño ×${sw.dmg} · ${sw.hits} golpes</small><br><small style="color:#9fb3c8">${swordCostText(sw)}${eq ? ` · <b style="color:#7CFC00">equipada (${swordLeft})</b>` : ""}</small></span>`;
    const b = document.createElement("button");
    b.style.cssText = "background:#1d2f45;color:#fff;border:2px solid #9bdcff;border-radius:8px;padding:6px 10px;cursor:pointer;font-size:13px;white-space:nowrap";
    if (eq) { b.textContent = "Equipada ✓"; b.disabled = true; }
    else { b.textContent = can ? "Fabricar" : "Faltan"; b.disabled = !can; }
    b.addEventListener("click", () => craftSword(i));
    r.appendChild(b); rows.appendChild(r);
  });
}
function craftSword(i) {
  const sw = SWORDS[i]; if (!sw) return;
  if (!Object.entries(sw.cost).every(([id, n]) => (inv[id] || 0) >= n)) { toast("🧱 Te faltan bloques: " + swordCostText(sw)); return; }
  for (const [id, n] of Object.entries(sw.cost)) inv[id] -= n;
  swordTier = i; swordLeft = sw.hits;
  S("pop"); toast(`${sw.icon} ¡${sw.name} fabricada! Daño ×${sw.dmg} (${sw.hits} golpes)`);
  updateViewItem(); renderWeaponPanel(); updateHotbarCounts(); hud();
}
function openWeaponPanel() {
  if (!running || dead) return;
  ensureWeaponPanel();
  if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) {} }
  show($("weaponPanel"), true);
  renderWeaponPanel();
}
function closeWeaponPanel() {
  show($("weaponPanel"), false);
  if (!dead && running && !paused) lockPointer();
}
// ---------- REFUGIO: buscar uno + construir el tuyo ----------
// Responde a "¿puedo construir un refugio o buscar uno?": SÍ a las dos.
// 1) BUSCAR: cada arena ZS trae una cabaña-refugio con baliza (la ves de lejos).
// 2) CONSTRUIR: con bloques (clic der.) o comprando el kit "Refugio listo" en la tienda.
function buildShelterAt(cx, cz) {
  if (!world) return null;
  const gy = groundHeight(cx, cz, WORLD_H - 1);
  const fy = gy; // suelo de la cabaña
  const W = 7, D = 5, H = 3;
  const x0 = Math.round(cx - W / 2), z0 = Math.round(cz - D / 2);
  // suelo de tablones
  for (let x = x0; x < x0 + W; x++) for (let z = z0; z < z0 + D; z++) {
    const g = groundHeight(x, z, WORLD_H - 1);
    world.setBlock(x, g, z, B.PLANKS);
    for (let y = g + 1; y < g + 4; y++) world.setBlock(x, y, z, B.AIR);
  }
  // paredes de cobble con hueco de puerta al sur
  for (let x = x0; x < x0 + W; x++) for (let z = z0; z < z0 + D; z++) {
    const edge = x === x0 || x === x0 + W - 1 || z === z0 || z === z0 + D - 1;
    if (!edge) continue;
    const isDoor = z === z0 + D - 1 && (x === x0 + 3 || x === x0 + 4 - 1);
    for (let h = 1; h <= H; h++) {
      if (isDoor && h <= 2) continue;
      world.setBlock(x, fy + h, z, (h === H && (x + z) % 2 === 0) ? B.LOG : B.COBBLE);
    }
  }
  // techo de tablones + antorchas dentro + baliza para verlo de lejos
  for (let x = x0; x < x0 + W; x++) for (let z = z0; z < z0 + D; z++) world.setBlock(x, fy + H + 1, z, B.PLANKS);
  world.setBlock(x0 + 1, fy + 2, z0 + 1, B.TORCH);
  world.setBlock(x0 + W - 2, fy + 2, z0 + 1, B.TORCH);
  // baliza: columna de cristal + antorcha arriba en la esquina
  for (let h = 1; h <= 9; h++) world.setBlock(x0 + W - 1, fy + H + 1 + h, z0, h >= 9 ? B.TORCH : B.GLASS);
  queueRemeshAround(cx, cz);
  queueRemeshAround(x0, z0); queueRemeshAround(x0 + W, z0 + D);
  return { x: x0 + W / 2, y: fy + 1, z: z0 + D / 2 };
}
function insideShelter() {
  if (!shelterPos || !player) return false;
  return Math.hypot(player.pos.x - shelterPos.x, player.pos.z - shelterPos.z) < 5;
}
function shelterDist() {
  if (!shelterPos || !player) return -1;
  return Math.round(Math.hypot(player.pos.x - shelterPos.x, player.pos.z - shelterPos.z));
}
function pointToShelter() {
  if (!shelterPos) { toast("🏠 Aún no hay refugio en este modo"); return; }
  const dx = shelterPos.x - player.pos.x, dz = shelterPos.z - player.pos.z;
  const d = Math.round(Math.hypot(dx, dz));
  const dir = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? "➡ este" : "⬅ oeste") : (dz > 0 ? "⬇ sur" : "⬆ norte");
  toast(`🏠 Refugio a ${d} bloques al ${dir} — busca la baliza de cristal 🔦`);
  S("click");
}
// ---------- HUELLAS al correr ----------
// Nubecillas de polvo tras tus pies al moverte (más al esprintar).
function spawnFootstep() {
  if (!scene || !player) return;
  if (particles.length > 40) { const old = particles.shift(); scene.remove(old.mesh); old.mesh.geometry.dispose(); }
  const c = player.inWater ? 0xbfe9ff : 0xcbb58a;
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.06, 0.3),
    new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55 })
  );
  m.position.set(player.pos.x + (Math.random() - 0.5) * 0.4, player.pos.y + 0.08, player.pos.z + (Math.random() - 0.5) * 0.4);
  m.rotation.y = player.yaw + (Math.random() - 0.5) * 0.6;
  scene.add(m);
  particles.push({ mesh: m, life: 0.9 });
}
// llamitas del sol: cubitos naranjas que suben (monstruos quemándose de día)
function spawnFlame(x, y, z) {
  if (!scene) return;
  for (let i = 0; i < 3; i++) {
    if (particles.length > 60) { const old = particles.shift(); scene.remove(old.mesh); old.mesh.geometry.dispose(); old.mesh.material.dispose(); }
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.16, 0.12),
      new THREE.MeshBasicMaterial({ color: Math.random() < 0.5 ? 0xff7a00 : 0xffd23c, transparent: true, opacity: 0.95 })
    );
    m.position.set(x + (Math.random() - 0.5) * 0.6, y + Math.random() * 0.5, z + (Math.random() - 0.5) * 0.6);
    scene.add(m);
    particles.push({ mesh: m, life: 0.4 + Math.random() * 0.3, rise: 1.6 + Math.random() });
  }
}
// estallido de cubitos del color del bloque justo donde rompes/pones (en la cruz central)
function spawnBreakBurst(x, y, z, color) {
  if (!scene) return;
  for (let i = 0; i < 9; i++) {
    if (particles.length > 60) { const old = particles.shift(); scene.remove(old.mesh); old.mesh.geometry.dispose(); }
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.13, 0.13),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 })
    );
    m.position.set(x + 0.5 + (Math.random() - 0.5) * 0.7, y + 0.5 + (Math.random() - 0.5) * 0.7, z + 0.5 + (Math.random() - 0.5) * 0.7);
    scene.add(m);
    particles.push({ mesh: m, life: 0.5 + Math.random() * 0.3, vx: (Math.random() - 0.5) * 3, vy: Math.random() * 3.5, vz: (Math.random() - 0.5) * 3 });
  }
}
function tickParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.vx !== undefined) { // escombro con física: vuela y cae
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.position.y += p.vy * dt;
      p.vy -= 12 * dt;
      p.mesh.rotation.x += dt * 5; p.mesh.rotation.y += dt * 4;
    } else if (p.rise !== undefined) { p.mesh.position.y += p.rise * dt; p.mesh.rotation.y += dt * 6; } // llamas: suben
    else p.mesh.position.y += dt * 0.35; // huellas: suben y se disipan
    p.mesh.material.opacity = Math.max(0, p.life * 0.6);
    if (p.life <= 0) { scene.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.material.dispose(); particles.splice(i, 1); }
  }
}
// ---------- HUD ----------
function hud() {
  if ($("beltGold")) { $("beltGold").textContent = "🪙 " + coins; $("beltGold").hidden = false; }
  const el = $("dHp"); if (el) el.textContent = "❤ " + Math.ceil(hp);
  if ($("dCoins")) $("dCoins").textContent = "£" + coins;
  if ($("dLvlNum")) $("dLvlNum").textContent = String(level);
  if ($("dLeft")) $("dLeft").textContent = String(zombies.length);
  if ($("dWaveN")) $("dWaveN").textContent = "OLEADA " + Math.max(1, wave);
  if ($("svBarText")) $("svBarText").textContent = `⚔ Oleada ${Math.max(1, wave)} · 💀 ${zombies.length} · 🪙 ${coins} · Nv.${level}`;
  const f = $("svShopHpFill");
  if (f) f.style.width = Math.max(0, (shopHp / shopMax) * 100) + "%";
  updateBars(); // ❤ salud + 🍗 hambre del sector izquierdo
  const pf = $("svShopPanelHp");
  if (pf) {
    pf.hidden = false;
    const pl = $("svShopPanelHpLabel"); if (pl) pl.textContent = `🛒 PV TIENDA ${Math.ceil(shopHp)}/${shopMax}`;
    const pff = $("svShopPanelHpFill"); if (pff) pff.style.width = Math.max(0, (shopHp / shopMax) * 100) + "%";
  }
}

// ---------- bucle ----------
let lastT = 0, lastChunk = "";
let meshPending = []; // chunks por mallar: 2 por frame para no pegar tirones al caminar
function tick(t) {
  requestAnimationFrame(tick);
  if (!renderer || !running || paused) return;
  const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
  lastT = t;
  input.forward = !!keys.KeyW || !!keys.ArrowUp || !!input._tF;
  input.back = !!keys.KeyS || !!keys.ArrowDown || !!input._tB;
  input.left = !!keys.KeyA || !!keys.ArrowLeft || !!input._tL;
  input.right = !!keys.KeyD || !!keys.ArrowRight || !!input._tR;
  input.sprint = keys.ControlLeft || keys.ControlRight;  if (spawnPoint.planet && player) {
    const dx = player.pos.x - PLANET_C.x, dy = player.pos.y - PLANET_C.y, dz = player.pos.z - PLANET_C.z;
    const l = Math.hypot(dx, dy, dz) || 1;
    player.planetUp = { x: dx / l, y: dy / l, z: dz / l };
  }
  // curación del médico
  if (regenHp && !dead && hp < maxHp) { hp = Math.min(maxHp, hp + regenHp * dt); hud._t = (hud._t || 0) + dt; if (hud._t > 1) { hud._t = 0; hud(); } }
  // hambre: se vacía con el tiempo (más al esprintar); con barriga llena te curas solo, vacía te mueres
  if (!dead && running && !paused) {
    const moving = input.forward || input.back || input.left || input.right;
    hunger = Math.max(0, hunger - dt * (100 / 540) * (input.sprint && moving ? 2.2 : 1));
    if (hunger <= 0) { starveT += dt; if (starveT > 1) { starveT = 0; hurtPlayer(2); toast("😵 ¡Te mueres de hambre! Come fruta, carne o pescado"); } }
    else if (hunger >= 60 && hp < maxHp && hp > 0) hp = Math.min(maxHp, hp + 0.5 * dt);
    if (hunger < 30 && !hungerWarned) { hungerWarned = true; toast("😋 Tienes hambre: come fruta, carne o pescado para recuperar salud"); S("pop"); }
    if (hunger > 45) hungerWarned = false;
    barsT += dt; if (barsT > 1) { barsT = 0; updateBars(); }
  }
  // temporizadores de ZS: tienda abierta y cuenta atrás de oleada
  if (spawnPoint.planet && !dead) {
    runTime += dt;
    if (shopPhase) {
      shopT -= dt;
      if ($("svTimer")) $("svTimer").textContent = "🛒 " + Math.ceil(Math.max(0, shopT)) + "s";
      if (shopT <= 0) { shopPhase = false; nextWaveT = 5; closeShop(); }
    } else if (nextWaveT > 0 && zombies.length === 0) {
      nextWaveT -= dt;
      if ($("svTimer")) $("svTimer").textContent = "🌊 " + Math.ceil(Math.max(0, nextWaveT)) + "s";
      if (nextWaveT <= 0) { nextWaveT = 0; nextWave(); }
    } else if (!shopPhase && zombies.length > 0) {
      const mm = Math.floor(runTime / 60), ss = Math.floor(runTime % 60);
      if ($("svTimer")) $("svTimer").textContent = `Oleada ${wave} · ${mm}:${String(ss).padStart(2, "0")}`;
    }
  }
  player.update(dt, input);
  if (player.pos.y < -30) { if (Math.abs(hp) > 0 && !dead) die(); }
  // día / noche simple
  if (dayCycle) {
    dayTime = (dayTime + dt / 240) % 1;
    const ang = dayTime * Math.PI * 2;
    const s = scene.userData.sun;
    s.position.set(Math.cos(ang) * 80, Math.sin(ang) * 100 + 20, 30);
    const night = Math.sin(ang) < -0.15;
    scene.background.setHex(night ? 0x05070f : 0x87b5e5);
    scene.fog.color.copy(scene.background);
    s.intensity = night ? 0.25 : 1.1;
    scene.userData.hemi.intensity = night ? 0.35 : 0.95;
  }
  // cámara
  const eyeY = player.pos.y + player.eyeY();
  camera.position.set(player.pos.x, eyeY, player.pos.z);
  camera.rotation.set(0, 0, 0);
  camera.rotation.order = "YXZ";
  camera.rotation.y = player.yaw; camera.rotation.x = player.pitch;
  const moving = input.forward || input.back || input.left || input.right;
  tickViewmodel(dt, moving);
  // huellas: polvillo tras los pies al correr (más seguido al esprintar)
  if (player && player.onGround && moving && !player.fly) {
    footAcc += dt * (input.sprint ? 9 : 5);
    if (footAcc > 1.6) { footAcc = 0; spawnFootstep(); }
  }
  tickParticles(dt);
  tickOven(dt);
  // remesh al cambiar de chunk: se encola por cercanía y se mallan 2 por
  // frame (mallar de golpe hasta 17 chunks nuevos = segundos congelado en móvil)
  const ck = Math.floor(player.pos.x / CHUNK) + "," + Math.floor(player.pos.z / CHUNK);
  if (ck !== lastChunk) {
    lastChunk = ck;
    const [pcx, pcz] = ck.split(",").map(Number);
    meshPending = [];
    for (let dx = -renderR; dx <= renderR; dx++) for (let dz = -renderR; dz <= renderR; dz++) {
      if (!chunkMeshes.has(pcx + dx + "," + (pcz + dz))) meshPending.push([pcx + dx, pcz + dz]);
    }
    meshPending.sort((a, b) => (Math.hypot(a[0] - pcx, a[1] - pcz) - Math.hypot(b[0] - pcx, b[1] - pcz)));
    // descarga lejos
    for (const k of [...chunkMeshes.keys()]) {
      const [cx, cz] = k.split(",").map(Number);
      if (Math.max(Math.abs(cx - pcx), Math.abs(cz - pcz)) > renderR + 1) {
        const m = chunkMeshes.get(k);
        chunkGroup.remove(m); m.geometry.dispose(); chunkMeshes.delete(k);
      }
    }
  }
  if (meshPending.length) {
    for (let i = 0; i < 2 && meshPending.length; i++) {
      const [cx, cz] = meshPending.shift();
      if (!chunkMeshes.has(cx + "," + cz)) remeshChunk(cx, cz);
    }
  } else if (world.dirtyChunks.size) {
    for (const k of [...world.dirtyChunks]) {
      const [cx, cz] = k.split(",").map(Number);
      if (Math.abs(cx * CHUNK - player.pos.x) < (renderR + 1) * CHUNK && Math.abs(cz * CHUNK - player.pos.z) < (renderR + 1) * CHUNK) remeshChunk(cx, cz);
    }
    world.dirtyChunks.clear();
  }
  tickMobs(dt);
  tickPickups(dt);
  // refugio: dentro te curas (+1 PV/s) y el HUD te dice la distancia
  if (spawnPoint.planet && !dead && insideShelter() && hp < maxHp) {
    hp = Math.min(maxHp, hp + dt * 1);
    hud._t = (hud._t || 0) + dt; if (hud._t > 1) { hud._t = 0; hud(); }
  }
  if (spawnPoint.planet && !bowTime) {
    const d = shelterDist();
    const bt = $("svBarText");
    if (bt && d >= 0) bt.textContent = `⚔ Oleada ${Math.max(1, wave)} · 💀 ${zombies.length} · 🪙 ${coins} · Nv.${level} · 🏠 ${d}m`;
  }
  // temporizador del arco recogido
  if (bowTime > 0 && !dead) {
    bowTime -= dt;
    if (bowTime <= 0) { bowTime = 0; toast("🏹 Se acabaron las flechas — tu espada sigue lista"); }
    const bt = $("svBarText");
    if (bt && spawnPoint.planet) {
      const d = shelterDist();
      bt.textContent = `⚔ Oleada ${Math.max(1, wave)} · 💀 ${zombies.length} · 🪙 ${coins} · Nv.${level} · 🏹 ${Math.ceil(bowTime)}s${d >= 0 ? ` · 🏠 ${d}m` : ""}`;
    }
  }
  if (clubTime > 0 && !dead) {
    clubTime -= dt;
    if (clubTime <= 0) { clubTime = 0; toast("🪨 El garrote se rompió"); updateViewItem(); }
  }
  // cinturón de arma: arco/garrote/espada activos (todos los modos)
  const bm = $("beltMag");
  if (bm) {
    const sw = swordTier >= 0 ? SWORDS[swordTier] : null;
    const txt = clubTime > 0 ? `🪨 ${Math.ceil(clubTime)}s` : bowTime > 0 ? `🏹 ${Math.ceil(bowTime)}s` : sw ? `${sw.icon} ${sw.name.replace("Espada de ", "")} ${swordLeft}` : (!spawnPoint.planet ? "🏹 ∞" : "");
    bm.textContent = txt; bm.style.display = txt ? "block" : "none";
  }
  // pasos al andar + grillos de noche
  if (player && player.onGround && (input.forward || input.back || input.left || input.right) && !player.fly) {
    stepAcc = (stepAcc || 0) + dt * 6.5;
    if (stepAcc > 2.4) { stepAcc = 0; S("step", player.inWater); }
  }
  // ambiente según zona/bioma/día-noche + Siren Head lejano (craft de noche)
  const nightNow = dayCycle ? Math.sin(dayTime * Math.PI * 2) < -0.15 : false;
  ambT += dt;
  if (ambT > 9) { ambT = -Math.random() * 3; playAmbient(nightNow); }
  tickSiren(dt, nightNow && mode === "craft" && !spawnPoint.planet);
  // pasivos de CRAFT: aparecen solos hasta 5 (Estrellita no cuenta)
  if (!spawnPoint.planet) {
    passiveT = (passiveT || 0) + dt;
    const nPas = zombies.filter((z) => z.T.foe === false && z.T.ai !== "pet").length;
    if (passiveT > 15 && nPas < 5) {
      passiveT = 0;
      const pk = ["cow", "pig", "sheep"][Math.floor(Math.random() * 3)];
      const a = Math.random() * Math.PI * 2;
      spawnMob(pk, player.pos.x + Math.cos(a) * 14, player.pos.z + Math.sin(a) * 14);
    }
    // peces donde haya agua cerca (hasta 4)
    fishT = (fishT || 0) + dt;
    if (fishT > 12) {
      fishT = 0;
      const nFish = zombies.filter((z) => z.type === "fish").length;
      if (nFish < 4) {
        const w = findWaterNear(player.pos.x, player.pos.z, 16, player.pos.y);
        if (w) { spawnMob("fish", w.x, w.z); if (Math.random() < 0.5) spawnMob("fish", w.x + 1, w.z - 1); }
      }
    }
    // 🐶 PERRITOS en CRAFT: aparecen una vez cerca de ti; si falta alguno, vuelve al amanecer
    if (mode === "craft") {
      if (!dogSpawned && player) {
        dogSpawned = true;
        spawnDog(player.pos.x + 6, player.pos.z + 4, "dog");
        spawnDog(player.pos.x - 5, player.pos.z + 6, "dogb");
        setTimeout(() => { if (running && !paused) toast("🐶 ¿Unos perritos? Acércate a saludar…"); }, 4000);
      }
      if (!nightNow && player) {
        for (const dt2 of ["dog", "dogb"]) {
          if (!zombies.some((q) => q.type === dt2)) {
            const dd = spawnDog(player.pos.x + 3, player.pos.z + 3, dt2);
            if (dd) { dd.tamed = true; toast("⭐ ¡" + dd.T.name + " volvió a tu lado! 🐶"); S("bark"); }
          }
        }
      }
    }
    // 🌙 monstruos de noche en CRAFT (supervivencia): salen de noche, el sol los quema
    if (mode === "craft") {
      craftNightT = (craftNightT || 0) + dt;
      const nFoes = zombies.filter((z) => z.T.foe !== false && z.type !== "drowned").length;
      if (nightNow && craftNightT > 18 && nFoes < 6) {
        craftNightT = 0;
        const pool = ["zombie", "zombie", "skeleton", "spider", "creeper", "runner"];
        const tp = pool[(Math.random() * pool.length) | 0];
        for (let tries = 0; tries < 4; tries++) {
          const na = Math.random() * Math.PI * 2, rr = 16 + Math.random() * 8;
          const sx = Math.round(player.pos.x + Math.cos(na) * rr), sz = Math.round(player.pos.z + Math.sin(na) * rr);
          const gy2 = groundHeight(sx, sz, WORLD_H - 1);
          const below = world.getBlock(sx, Math.max(1, gy2 - 1), sz);
          if (below === B.WATER || below === B.AIR) continue; // ni agua ni volando
          spawnMob(tp, sx, sz);
          break;
        }
      }
      if (nightNow && !craftNightMsg) { craftNightMsg = true; toast("🌙 Se hizo de noche… ¡vienen monstruos! Aguanta hasta el amanecer"); S("night"); }
      if (!nightNow && craftNightMsg) { craftNightMsg = false; craftNightT = 10; toast("☀️ ¡Amanece! El sol quema a los monstruos 🔥"); }
    }
    // ahogados de noche donde haya agua (hasta 3; de día como mucho 1 merodeador)
    drownT = (drownT || 0) + dt;
    const night = dayCycle ? Math.sin(dayTime * Math.PI * 2) < -0.15 : false;
    if (drownT > (night ? 25 : 60)) {
      drownT = 0;
      const nDr = zombies.filter((z) => z.type === "drowned").length;
      if (nDr < (night ? 3 : 1)) {
        const w = findWaterNear(player.pos.x, player.pos.z, 20, player.pos.y);
        if (w) { spawnMob("drowned", w.x, w.z); if (night) toast("🌊 Algo se mueve en el agua…"); }
      }
    }
  }
  renderer.render(scene, camera);
}

// ---------- modo ANDROID (parece app nativa) ----------
// En móvil real los controles táctiles nunca salían (nada ponía body.touch).
// Aquí: se detecta táctil/Android, se enciende el táctil, se ocultan las
// barras tras ☰/💬 y la imagen se limpia (sin grano ni viñeta, vía CSS).
function isTouchDevice() {
  try {
    if (matchMedia("(pointer:coarse)").matches) return true;
    if (/android|iphone|ipad|mobile/i.test(navigator.userAgent)) return true;
    if ("ontouchstart" in window && Math.min(screen.width, screen.height) < 820) return true;
  } catch (e) {}
  return false;
}
function enableTouchMode() {
  document.body.classList.add("touch");
  if (isTouchDevice()) document.body.classList.add("android");
  // botones flotantes ☰ (barra superior) y 💬 (barra izquierda) del modo Android
  if (document.body.classList.contains("android") && !$("andMenuBtn")) {
    const m = document.createElement("button");
    m.id = "andMenuBtn"; m.textContent = "☰"; m.title = "Menú superior";
    m.addEventListener("click", () => document.body.classList.toggle("showTop"));
    document.body.appendChild(m);
    const c = document.createElement("button");
    c.id = "andChatBtn"; c.textContent = "💬"; c.title = "Chat y semilla";
    c.addEventListener("click", () => document.body.classList.toggle("showLeft"));
    document.body.appendChild(c);
  }
  // aviso de girar el móvil (solo si el bloqueo no pudo girar solo)
  if (document.body.classList.contains("android") && !$("andRotate")) {
    const r = document.createElement("div");
    r.id = "andRotate"; r.hidden = true;
    r.innerHTML = `<b>🔄 Gira tu móvil</b><span>Este juego se juega en horizontal (predeterminado)</span><button id="andRotateOk">▶ Jugar en vertical igualmente</button>`;
    document.body.appendChild(r);
    on($("andRotateOk"), "click", () => { portraitOk = true; if (portraitPaused) { portraitPaused = false; if (running && paused && !dead) resumeGame(); } updateOrientation(); });
  }
}
function goFullscreen() {
  // pantalla completa real (como app nativa) + arranque en horizontal:
  // al bloquear a landscape, el propio Android gira la pantalla.
  const lockLand = () => {
    try {
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(() => {});
    } catch (e) {}
  };
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      const p = document.documentElement.requestFullscreen();
      if (p && p.then) p.then(lockLand).catch(() => {});
      else setTimeout(lockLand, 300);
    } else lockLand();
  } catch (e) {}
  try { if (screen.orientation && screen.orientation.unlock) { /* se re-bloquea al volver */ } } catch (e) {}
}
let portraitOk = false; // "jugar en vertical igualmente" (vale para la sesión)
let portraitPaused = false; // el juego se pausó solo por estar en vertical
// Si el navegador no deja bloquear (p. ej. iPhone), se pide girar el móvil.
// Predeterminado en horizontal: en vertical se pausa hasta girar (o pulsar el botón).
function updateOrientation() {
  const port = window.innerHeight > window.innerWidth;
  document.body.classList.toggle("portrait", port);
  const show = document.body.classList.contains("android") && port && running && !portraitOk;
  const ov = $("andRotate");
  if (ov) ov.hidden = !show;
  if (show && running && !paused && !dead) { pauseGame(); portraitPaused = true; }
  else if (!show && portraitPaused && running && paused && !dead) { portraitPaused = false; resumeGame(); }
}
let wakeSentinel = null;
function keepAwake() {
  // que no se apague la pantalla en plena oleada (como una app nativa)
  try {
    if (navigator.wakeLock && navigator.wakeLock.request) {
      navigator.wakeLock.request("screen").then((s) => { wakeSentinel = s; }).catch(() => {});
    }
  } catch (e) {}
}
// al volver a la pestaña el bloqueo se ha perdido: se pide otra vez; y si se
// oculta en plena partida se pausa (no simula a ciegas con todo frenado)
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    try { wakeSentinel = null; } catch (e) {}
    if (running && !paused && !dead && !portraitPaused) pauseGame();
  } else {
    keepAwake();
  }
});

// ---------- boot ----------
async function boot() {
  wireMenu();
  if (window.blog) window.blog("menú listo");
  if (isTouchDevice()) enableTouchMode();
  // si es un portátil con pantalla táctil, el táctil se enciende al primer toque
  window.addEventListener("touchstart", function once() {
    enableTouchMode();
  }, { once: true, passive: true });
  // orientación: re-evaluar al girar + re-bloquear al entrar en pantalla completa
  window.addEventListener("resize", updateOrientation);
  window.addEventListener("orientationchange", () => setTimeout(updateOrientation, 200));
  document.addEventListener("fullscreenchange", () => {
    if (document.fullscreenElement && document.body.classList.contains("android")) goFullscreen();
    updateOrientation();
  });
  if (!window.WebGLRenderingContext) {
    const e = $("menuError"); if (e) e.textContent = "Este navegador no tiene WebGL.";
    return;
  }
  try { world = new World(); } catch (e) { console.error(e); if (window.blog) window.blog("❌ mundo: " + String((e && e.message) || e).slice(0, 80)); }
  player = new Player(world, new THREE.Vector3(spawnPoint.x, spawnPoint.y, spawnPoint.z));
  if (window.blog) window.blog("mundo base ok");
  try { await loadSprites(); await ensureAtlas(); } catch (e) { console.warn("atlas", e); if (window.blog) window.blog("⚠ texturas: " + String((e && e.message) || e).slice(0, 80)); }
  if (window.blog) window.blog("texturas ok");
  booted = true;
  if (window.blog) window.blog("núcleo listo ✔");
  const bw = $("bootWarn"); if (bw) bw.remove(); // el núcleo SÍ cargó: fuera el aviso
  // cuenta partidas
  try {
    const c = parseInt(localStorage.getItem("czs_plays") || "0", 10);
    if ($("playCount")) $("playCount").textContent = "🎮 Partidas: " + c;
  } catch (e) {}
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
// gancho de depuración/pruebas (solo lectura del estado de la partida)
window.__game = {
  get player() { return player; },
  get world() { return world; },
  get mode() { return mode; },
  get running() { return running; },
  get paused() { return paused; },
  get zombies() { return zombies; },
  get arrows() { return arrows; },
  get pickups() { return pickups; },
  get bowTime() { return bowTime; },
  get coins() { return coins; },
  set coins(v) { coins = v; },
  get hp() { return hp; },
  set hp(v) { hp = v; },
  get wave() { return wave; },
  get shopHp() { return shopHp; },
  get shopPhase() { return shopPhase; },
  get maxHp() { return maxHp; },
  get rawMeat() { return rawMeat; },
  set rawMeat(v) { rawMeat = v|0; },
  get cookedMeat() { return cookedMeat; },
  set cookedMeat(v) { cookedMeat = v|0; },
  get rawFish() { return rawFish; },
  set rawFish(v) { rawFish = v|0; },
  get cookedFish() { return cookedFish; },
  set cookedFish(v) { cookedFish = v|0; },
  get hunger() { return hunger; },
  set hunger(v) { hunger = +v; },
  get swordTier() { return swordTier; },
  get inv() { return inv; },
  get shelter() { return shelterPos; },
  get particles() { return particles; },
  get siren() { return siren ? { x: siren.g.position.x, z: siren.g.position.z } : null; },
  get camera() { return camera; },
  get dayTime() { return dayTime; },
  set dayTime(v) { dayTime = +v || 0; },
  get input() { return input; },
  get isTouch() { return document.body.classList.contains("touch"); },
  get isAndroid() { return document.body.classList.contains("android"); },
  resume: resumeGame,
  start: startGame,
  openOven, closeOven, pointToShelter,
  touchMode: () => { try { enableTouchMode(); } catch (e) {} },
  cook: () => { try { startCooking(); } catch (e) {} },
  eatRaw: () => { try { eatRaw(); } catch (e) {} },
  eatCooked: () => { try { eatCooked(); } catch (e) {} },
  shelterBuild: () => { try { return buildShelterAt(Math.round(player.pos.x) + 6, Math.round(player.pos.z) + 6); } catch (e) { return null; } },
  spawnMob: (t, dx, dz) => { try { spawnMob(t, player.pos.x + dx, player.pos.z + dz); } catch (e) {} },
};
