// Pixel-art texture atlas: real Minecraft 1.21 sprites (base blocks extracted
// from the official client for personal/fair-use in this clone; door, torch,
// glass-pane and bed sprites via minecraft.wiki texture files, bed faces
// cropped from the official 64x64 red-bed entity texture) with the old
// procedural painters kept as offline fallback. 16x4 tiles, HD-supersampled to
// 128x128px texels (2048x512 canvas) for the 128-bit look: all 16px art is
// painted small then stepped up crisp (no smoothing), so block faces stay
// sharp right up to the camera and mipmaps minify clean at distance.
export const TILE = {
  GRASS_TOP: 0, GRASS_SIDE: 1, DIRT: 2, STONE: 3,
  LOG_SIDE: 4, LOG_TOP: 5, LEAVES: 6, SAND: 7,
  PLANKS: 8, GLASS: 9, BRICK: 10, COBBLE: 11,
  BEDROCK: 12, COAL: 13, WATER: 14, SNOW: 15,
  IRON_ORE: 16, GOLD_ORE: 17, DIAMOND_ORE: 18,
  CRAFT_TOP: 19, CRAFT_SIDE: 20, FURNACE_FRONT: 21,
  FURNACE_SIDE: 22, TNT_TOP: 23, TNT_SIDE: 24,
  FLOWER_R: 25, FLOWER_Y: 26, TALLGRASS: 27,
  FURNACE_TOP: 28, PORTAL: 29,
  DOOR_SIDE: 30, DOOR_TOP_SIDE: 31, DOOR_OPEN: 32,
  BED_FOOT_SIDE: 33, BED_HEAD_SIDE: 34, BED_TOP: 35,
  PANE: 36, TORCH: 37,
  STONY: 38, MOSSY: 39, SUPPORT: 40, LAVA: 41,
  COAL_BLOCK: 42, IRON_BLOCK: 43, GOLD_BLOCK: 44, DIAM_BLOCK: 45,
  FURNACE_ON: 46, // animated lit face (pack strip, repainted per frame)
  RAW_IRON: 47, RAW_GOLD: 48, BONE_BLOCK: 49, SANDSTONE: 50,
  FENCE: 51, GATE: 52, GATE_OPEN: 53, TRAPDOOR: 54, TRAP_OPEN: 55,
  JUKEBOX: 56, LANTERN: 57, FLETCHING: 58,
  MOSSY_COBBLE: 59, CRACK_BRICK: 60, RECYCLE: 61, CACTUS: 62,
  EMERALD_ORE: 63, // last atlas slot (16x4 tiles of 16x16px)
};
// HD texel resolution: every 16px tile is supersampled 8x to 128x128px on
// the atlas canvas (the "128-bit" look). Geometry UVs are normalized tile
// fractions, so no mesh changes are needed — only pixel-space painters scale.
const SS = 8;
export const ATLAS_TILE = 16 * SS;

// atlas tile index -> file under src/tex/
const BLOCK_TEX = {
  0: "block/grass_block_top.png", 1: "block/grass_block_side.png",
  2: "block/dirt.png", 3: "block/stone.png",
  4: "block/oak_log.png", 5: "block/oak_log_top.png",
  6: "block/oak_leaves.png", 7: "block/sand.png",
  8: "block/oak_planks.png", 9: "block/glass.png",
  10: "block/bricks.png", 11: "block/cobblestone.png",
  12: "block/bedrock.png", 13: "block/coal_ore.png",
  14: "block/water_still.png", 15: "block/snow.png",
  16: "block/iron_ore.png", 17: "block/gold_ore.png",
  18: "block/diamond_ore.png", 19: "block/crafting_table_top.png",
  20: "block/crafting_table_side.png", 21: "block/furnace_front.png",
  22: "block/furnace_side.png",
  23: "block/tnt_top.png", 24: "block/tnt_side.png",
  25: "block/poppy.png", 26: "block/dandelion.png",
  27: "block/short_grass.png", 28: "block/furnace_top.png",
  30: "block/oak_door_bottom.png", 31: "block/oak_door_top.png",
  33: "block/bed_red_side.png", 34: "block/bed_red_head.png",
  35: "block/bed_red_top.png", 36: "block/glass_pane_top.png",
  37: "block/torch.png", 38: "block/stony_brick.png",
  39: "block/mossy_brick.png", 40: "block/wood_support.png",
  42: "block/coal_block.png", 43: "block/iron_block.png",
  44: "block/gold_block.png", 45: "block/diamond_block.png",
  63: "block/emerald_ore.png",
  // 46 (lit furnace strip) loads custom below — the generic 16x16 fit would squash its frames
};

// game item id -> file under src/tex/ (tools added below)
const ICON_TEX = {
  stick: "item/stick.png", coal: "item/coal.png",
  iron_raw: "item/raw_iron.png", gold_raw: "item/raw_gold.png",
  iron_ingot: "item/iron_ingot.png", gold_ingot: "item/gold_ingot.png",
  diamond: "item/diamond.png", gunpowder: "item/gunpowder.png",
  emerald: "item/emerald.png",
  flesh: "item/rotten_flesh.png", pork: "item/porkchop.png",
  pork_cooked: "item/cooked_porkchop.png", apple: "item/apple.png",
  gold_apple: "item/gold_apple.png",
  carrot: "item/carrot.png", potato: "item/potato.png",
  poisonous_potato: "item/poisonous_potato.png", baked_potato: "item/baked_potato.png",
  golden_carrot: "item/golden_carrot.png", charcoal: "item/charcoal.png",
  gold_nugget: "item/gold_nugget.png", iron_nugget: "item/iron_nugget.png",
  steak: "item/steak.png", shield: "item/shield.png",
  bone: "item/bone.png", arrow: "item/arrow.png",
  spider_eye: "item/spider_eye.png",
  bucket: "item/bucket.png", water_bucket: "item/water_bucket.png",
  lava_bucket: "item/lava_bucket.png",
  flint: "item/flint.png", feather: "item/feather.png",
  shears: "item/shears.png", snowball: "item/snowball.png",
  wool: "item/wool.png", sticky_stick: "item/sticky_stick.png",
  coin: "item/coin.png", // the survive gold coin (custom art)
  wand_wind: "item/wand_wind.png", // the survive Wind Wand (user art)
  bow: "item/bow.png", string: "item/string.png",
  ring_magnet: "item/magnet_ring.png", // wiki compass (attraction) — falls back to the procedural band offline
  furnace: "item/furnace.png", // wiki inventory icon (block keeps its atlas tiles in-world)
};
{
  const TF = { wood: "wooden", stone: "stone", iron: "iron", gold: "golden", diamond: "diamond" };
  const KF = { pick: "pico", axe: "axe", shovel: "shovel", sword: "sword" };
  for (const tool of Object.keys(KF))
    for (const tier of Object.keys(TF))
      ICON_TEX[`${tool}_${tier}`] = `item/${TF[tier]}_${KF[tool]}.png`;
}

// plains-biome tints (MC stores grass/leaves as grayscale + tints at runtime)
const GRASS_TINT = [145, 189, 89]; // #91BD59
const LEAF_TINT = [72, 181, 24]; // #48B518
// file -> tint: [r,g,b] tints whole tile, "side-strip" tints only the gray top rows
const TINT = {
  "block/grass_block_top.png": GRASS_TINT,
  "block/grass_block_side.png": "side-strip",
  "block/short_grass.png": GRASS_TINT,
  "block/oak_leaves.png": LEAF_TINT,
  "block/water_still.png": [63, 118, 228], // plains water #3F76E4 (grayscale in jar)
};
function applyTint(canvas, tint) {
  const rgb = tint === "side-strip" ? GRASS_TINT : tint;
  const g = canvas.getContext("2d");
  const img = g.getImageData(0, 0, 16, 16);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    if (tint === "side-strip") {
      const y = Math.floor(i / 4 / 16);
      const gray = Math.abs(d[i] - d[i + 1]) < 20 && Math.abs(d[i + 1] - d[i + 2]) < 20;
      if (y >= 6 || !gray) continue;
    }
    d[i] = Math.round((d[i] * rgb[0]) / 255);
    d[i + 1] = Math.round((d[i + 1] * rgb[1]) / 255);
    d[i + 2] = Math.round((d[i + 2] * rgb[2]) / 255);
  }
  g.putImageData(img, 0, 0);
}
// loaded sprite canvases: tile index -> canvas, "icon:<id>" -> canvas
const spriteCanvases = new Map();
function loadImage(src) {
  return new Promise((resolve) => {
    let done = false;
    const go = (v) => { if (!done) { done = true; resolve(v); } };
    try {
      const img = new Image();
      img.onload = () => go(img);
      img.onerror = () => go(null);
      img.src = src;
      // red lenta/colgada: ninguna textura vale una carga eterna
      setTimeout(() => go(null), 15000);
    } catch (e) { go(null); }
  });
}
export async function loadSprites() {
  const jobs = [];
  for (const [tile, file] of Object.entries(BLOCK_TEX)) {
    jobs.push((async () => {
      const img = await loadImage("src/tex/" + file);
      if (!img) return;
      const c = document.createElement("canvas");
      c.width = c.height = 16;
      const g = c.getContext("2d");
      g.imageSmoothingEnabled = false;
      // draw top 16x16 frame only (water_still.png is a 16x512 animation
      // strip); other textures scale the whole image (wiki exports 32px)
      if (file === "block/water_still.png") g.drawImage(img, 0, 0, 16, 16, 0, 0, 16, 16);
      else g.drawImage(img, 0, 0, img.width, img.height, 0, 0, 16, 16);
      if (TINT[file]) applyTint(c, TINT[file]);
      spriteCanvases.set(Number(tile), c);
    })());
  }
  for (const [id, file] of Object.entries(ICON_TEX)) {
    jobs.push((async () => {
      const img = await loadImage("src/tex/" + file);
      if (!img) return;
      const c = document.createElement("canvas");
      c.width = c.height = 16;
      const g = c.getContext("2d");
      g.imageSmoothingEnabled = false;
      // inventory sprites come in many sizes (16px classics, 160px wiki
      // exports) — fit the whole image, preserving aspect (the shield
      // wiki render is tall) instead of squashing or top-left cropping
      const s = Math.min(16 / img.width, 16 / img.height);
      const w = Math.max(1, Math.round(img.width * s)), h = Math.max(1, Math.round(img.height * s));
      g.drawImage(img, 0, 0, img.width, img.height, (16 - w) / 2, (16 - h) / 2, w, h);
      spriteCanvases.set("icon:" + id, c);
    })());
  }
  await Promise.all(jobs);
  // Diamond Lava Sword: the wiki diamond sword, reforged red-hot. Cool
  // blade pixels (blue > red) become molten red scaled by brightness so the
  // shading survives; the brown grip stays brown, white glints stay white.
  const dia = spriteCanvases.get("icon:sword_diamond");
  if (dia && !spriteCanvases.has("icon:sword_lava")) spriteCanvases.set("icon:sword_lava", lavaTint(dia));
  // Shield of Frost: the wiki shield, flash-frozen. Warm wood/leather
  // pixels become glacial blue scaled by brightness; gray metal and pale
  // glints brighten toward snow.
  const sh = spriteCanvases.get("icon:shield");
  if (sh && !spriteCanvases.has("icon:shield_frost")) spriteCanvases.set("icon:shield_frost", frostTint(sh));
}
// Animated lit furnace ("Hornos animados" pack, © 2020 Daggsy, CC-BY-NC-ND
// 4.0 via Modrinth): a 16x16xN vertical strip, mcmeta frametime 4. The atlas
// tile holds one frame; the game repaints it as the fire burns.
let furnaceStrip = null;
export function furnaceStripFrames() {
  if (!furnaceStrip) return 0;
  return Math.max(1, Math.round(furnaceStrip.height / 16));
}
export function getFurnaceStrip() { return furnaceStrip; }
export async function loadFurnaceStrip() {
  const img = await loadImage("src/tex/block/furnace_front_on.png");
  if (!img) return false;
  furnaceStrip = document.createElement("canvas");
  furnaceStrip.width = img.width; furnaceStrip.height = img.height;
  furnaceStrip.getContext("2d").drawImage(img, 0, 0);
  // frame 0 becomes the atlas tile (falls back to procedural if missing)
  const c = document.createElement("canvas");
  c.width = c.height = 16;
  c.getContext("2d").drawImage(furnaceStrip, 0, 0, 16, 16, 0, 0, 16, 16);
  spriteCanvases.set(TILE.FURNACE_ON, c);
  return true;
}
// living lava: repaint the HD atlas tile at pixel origin (px,py) with
// drifting crust bands + blinking bubble sparks. Painted small (16px) then
// stepped up crisp, deterministic per frame (no RNG state) so it loops;
// cheap enough to run a few times/sec.
let _fxScratch = null;
function fxScratch() {
  if (!_fxScratch) { _fxScratch = document.createElement("canvas"); _fxScratch.width = _fxScratch.height = 16; }
  return _fxScratch;
}
function blitFX(ctx, px, py) {
  ctx.imageSmoothingEnabled = false; // lava/water repaint stays crisp like the rest
  ctx.drawImage(_fxScratch, px, py, 16 * SS, 16 * SS);
}
export function paintLavaFrame(ctx, px, py, frame) {
  const t = frame * 0.9; // fast churn — every repaint visibly shifts the crust
  const sc = fxScratch(), sg = sc.getContext("2d");
  const img = sg.createImageData(16, 16);
  const d = img.data;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const w = Math.sin(x * 1.9 + t * 2.4 + Math.sin(y * 1.1 - t * 1.8)) +
        Math.cos(y * 2.2 - t * 2.0 + Math.sin(x * 0.8 + t * 1.2)) * 0.7 +
        Math.sin((x - y) * 1.1 + t * 3.1) * 0.5;
      let r, g, b;
      if (w > 1.0) { r = 255; g = 220; b = 90; }       // hot yellow flow
      else if (w > 0.35) { r = 250; g = 140; b = 8; }   // orange
      else if (w > -0.35) { r = 215; g = 70; b = 2; }   // deep red-orange
      else { r = 130; g = 34; b = 4; }                  // dark crust
      // bubble sparks + rising embers: fast-cycling hash lattices
      if (((x * 31 + y * 57 + frame * 37) % 97) / 97 > 0.86) { r = 255; g = 246; b = 216; }
      else if (((x * 13 + y * 41 + frame * 53) % 89) / 89 > 0.93) { r = 255; g = 170; b = 40; }
      const i = (y * 16 + x) * 4;
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    }
  }
  sg.putImageData(img, 0, 0);
  blitFX(ctx, px, py);
}
// living sea: repaint the HD atlas tile at pixel origin (px,py) with
// slow drifting swell bands + sparse foam glints. Same deterministic,
// cheap pattern as the lava painter, gentler pace (t factor 0.55).
export function paintWaterFrame(ctx, px, py, frame) {
  const t = frame * 0.55; // slow swell — every repaint shifts the waves a touch
  const sc = fxScratch(), sg = sc.getContext("2d");
  const img = sg.createImageData(16, 16);
  const d = img.data;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      // long rolling swell (wavy horizontal bands drifting) + fine ripple
      const w = Math.sin(y * 0.85 - t * 1.6 + 0.9 * Math.sin(x * 0.4 + t * 1.0)) +
        0.45 * Math.sin(x * 1.8 - t * 2.4 + y * 0.3);
      // nearly flat sea: scale the plains-water base by the swell instead of
      // hard bands, so block tiling stays calm and moire-free
      const f = 1 + w * 0.09;
      let r = Math.min(255, 63 * f + (w > 0.8 ? 14 : 0));
      let g = Math.min(255, 118 * f + (w > 0.8 ? 16 : 0));
      let b = Math.min(255, 228 * f);
      // foam glints: very sparse, crests only
      if (w > 0.9 && ((x * 29 + y * 47 + frame * 31) % 89) / 89 > 0.97) { r = 235; g = 248; b = 255; }
      const i = (y * 16 + x) * 4;
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    }
  }
  sg.putImageData(img, 0, 0);
  blitFX(ctx, px, py);
}
function frostTint(src) {
  const c = document.createElement("canvas");
  c.width = c.height = 16;
  const g = c.getContext("2d");
  g.drawImage(src, 0, 0);
  const img = g.getImageData(0, 0, 16, 16);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const r = d[i], gg = d[i + 1], b = d[i + 2];
    const L = (r + gg + b) / 3;
    if (r > b + 12) { // warm brown -> glacial blue, brightness preserved
      d[i] = Math.round(L * 0.45);
      d[i + 1] = Math.round(L * 0.75);
      d[i + 2] = Math.min(255, Math.round(L * 1.2 + 40));
    } else { // gray metal / pale glints -> snow-blue lift
      d[i] = Math.min(255, Math.round(L * 0.9 + 25));
      d[i + 1] = Math.min(255, Math.round(L * 0.95 + 30));
      d[i + 2] = Math.min(255, Math.round(L + 45));
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}
// lava recolor for the diamond sword sprite (see loadSprites tail)
function lavaTint(src) {
  const c = document.createElement("canvas");
  c.width = c.height = 16;
  const g = c.getContext("2d");
  g.drawImage(src, 0, 0);
  const img = g.getImageData(0, 0, 16, 16);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const r = d[i], gg = d[i + 1], b = d[i + 2];
    if (b > r + 20) { // diamond-blue -> molten red, brightness preserved
      const L = (r + gg + b) / 3;
      d[i] = Math.min(255, Math.round(L * 1.7));
      d[i + 1] = Math.round(L * 0.5);
      d[i + 2] = Math.round(L * 0.22);
    } else if (r > 100 && gg < r) {
      d[i] = Math.min(255, Math.round(r * 1.1)); // warm the grip slightly
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}
// inventory/hand icon sprite for a game item id, or null (caller falls back)
export function iconSprite(id) { return spriteCanvases.get("icon:" + id) || null; }

function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shade(hex, amt, rnd, jitter = 0.08) {
  // hex like "#6abe30", amt -1..1 darkens/lightens, plus random jitter
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = 1 + amt + (rnd() - 0.5) * jitter * 2;
  r = Math.max(0, Math.min(255, Math.round(r * f)));
  g = Math.max(0, Math.min(255, Math.round(g * f)));
  b = Math.max(0, Math.min(255, Math.round(b * f)));
  return `rgb(${r},${g},${b})`;
}

export function createAtlasCanvas() {
  const T = 16, N = 16, ROWS = 4, TS = T * SS; // TS = HD tile size (128)
  const cv = document.createElement("canvas");
  cv.width = TS * N; cv.height = TS * ROWS;
  const ctx = cv.getContext("2d");
  ctx.imageSmoothingEnabled = false; // crisp HD pixels: 16px art steps up to
  // chunky 8x8 screen texels, never pre-blurred (Nearest magnification in
  // the renderer then keeps block faces sharp right up to the camera)

  function tile(i, fn) {
    const rnd = mulberry(1234 + i * 777);
    const ox = (i % N) * TS, oy = Math.floor(i / N) * TS;
    const sp = spriteCanvases.get(i);
    if (sp) { ctx.drawImage(sp, ox, oy, TS, TS); return; } // real sprite, HD-upscaled
    const sc = document.createElement("canvas"); // paint small, blit big
    sc.width = sc.height = T;
    const sg = sc.getContext("2d");
    for (let y = 0; y < T; y++) {
      for (let x = 0; x < T; x++) {
        sg.fillStyle = fn(x, y, rnd);
        sg.fillRect(x, y, 1, 1);
      }
    }
    ctx.drawImage(sc, ox, oy, TS, TS);
  }
  // tile coord in canvas pixels (for icons): col/row
  tile.coord = (i) => [(i % N) * TS, Math.floor(i / N) * TS];

  const GRASS = "#6cc24a", GRASS_D = "#57a837", DIRT = "#8a5f3c", DIRT_D = "#6f4b2e";
  const STONE = "#828282", SAND = "#ddd29b", PLANK = "#b08a4f", LEAF = "#2f9e44";
  const BRICK = "#a34a38", MORTAR = "#c9b8a8", COBB = "#7a7a7a";

  tile(TILE.GRASS_TOP, (x, y, rnd) => {
    if (rnd() < 0.12) return shade(GRASS_D, 0, rnd);
    if (rnd() < 0.08) return shade("#7dd95a", 0, rnd);
    return shade(GRASS, 0, rnd);
  });

  tile(TILE.GRASS_SIDE, (x, y, rnd) => {
    if (y < 3) return shade(GRASS, y === 2 && x % 2 === 0 ? -0.15 : 0, rnd);
    if (y === 3 && x % 3 !== 0) return shade(GRASS_D, -0.1, rnd);
    if (rnd() < 0.15) return shade(DIRT_D, 0, rnd);
    return shade(DIRT, 0, rnd);
  });

  tile(TILE.DIRT, (x, y, rnd) => {
    if (rnd() < 0.18) return shade(DIRT_D, 0, rnd);
    if (rnd() < 0.06) return shade("#9c7250", 0, rnd);
    return shade(DIRT, 0, rnd);
  });

  tile(TILE.STONE, (x, y, rnd) => {
    if (rnd() < 0.12) return shade("#6f6f6f", 0, rnd);
    if (rnd() < 0.05) return shade("#969696", 0, rnd);
    return shade(STONE, 0, rnd);
  });

  tile(TILE.LOG_SIDE, (x, y, rnd) => {
    const stripe = (x % 4 === 0) ? -0.25 : ((x % 4 === 2) ? 0.08 : 0);
    if (rnd() < 0.06) return shade("#4e3420", 0, rnd);
    return shade("#6b4a2b", stripe, rnd);
  });

  tile(TILE.LOG_TOP, (x, y, rnd) => {
    const cx = 7.5, cy = 7.5, d = Math.max(Math.abs(x - cx), Math.abs(y - cy));
    if (d > 7) return shade("#6b4a2b", -0.2, rnd);
    if (Math.floor(d) % 2 === 0) return shade("#c8a86b", 0, rnd, 0.04);
    return shade("#a8824e", 0, rnd, 0.04);
  });

  tile(TILE.LEAVES, (x, y, rnd) => {
    const r = rnd();
    if (r < 0.14) return shade("#1e6b2a", -0.1, rnd);
    if (r < 0.3) return shade("#3fbf5a", 0, rnd);
    return shade(LEAF, 0, rnd);
  });

  tile(TILE.SAND, (x, y, rnd) => {
    if (rnd() < 0.1) return shade("#c9bd85", 0, rnd);
    return shade(SAND, 0, rnd, 0.05);
  });

  tile(TILE.PLANKS, (x, y, rnd) => {
    if (y % 4 === 3) return shade("#6e5128", 0, rnd);
    if (x % 8 === 7 && y % 4 !== 3) return shade("#6e5128", 0, rnd);
    if (rnd() < 0.08) return shade("#96713d", 0, rnd);
    return shade(PLANK, 0, rnd, 0.05);
  });

  tile(TILE.GLASS, (x, y, rnd) => {
    const border = x === 0 || y === 0 || x === 15 || y === 15;
    if (border) return "#dff3f7";
    if ((x + y) % 7 === 0 || (x - y + 16) % 9 === 0) return "rgba(255,255,255,0.9)";
    void rnd;
    return "#bcd9de";
  });

  tile(TILE.BRICK, (x, y, rnd) => {
    if (y % 4 === 3) return shade(MORTAR, 0, rnd, 0.03);
    const off = Math.floor(y / 4) % 2 === 0 ? 0 : 4;
    if ((x + off) % 8 === 7) return shade(MORTAR, 0, rnd, 0.03);
    if (rnd() < 0.1) return shade("#7e3527", 0, rnd);
    return shade(BRICK, 0, rnd);
  });

  tile(TILE.COBBLE, (x, y, rnd) => {
    const cell = ((Math.floor(x / 4) + Math.floor(y / 4)) % 2 === 0);
    if (x % 4 === 0 || y % 4 === 0) return shade("#4f4f4f", 0, rnd);
    if (rnd() < 0.1) return shade("#9a9a9a", 0, rnd);
    return shade(cell ? COBB : "#8a8a8a", 0, rnd);
  });

  tile(TILE.BEDROCK, (x, y, rnd) => {
    const r = rnd();
    if (r < 0.3) return shade("#2b2b2b", 0, rnd);
    if (r < 0.6) return shade("#4a4a4a", 0, rnd);
    return shade("#5f5f5f", 0, rnd);
  });

  tile(TILE.COAL, (x, y, rnd) => {
    // stone base + coal blobs at fixed spots
    const blobs = (x > 2 && x < 6 && y > 3 && y < 7) || (x > 9 && x < 13 && y > 9 && y < 13) || (x > 10 && x < 12 && y > 2 && y < 5);
    if (blobs) return shade("#1c1c1c", (rnd() - 0.5) * 0.2, rnd);
    if (rnd() < 0.12) return shade("#6f6f6f", 0, rnd);
    return shade(STONE, 0, rnd);
  });

  tile(TILE.WATER, (x, y, rnd) => {
    if ((x + y * 2) % 8 === 0) return shade("#7cc7e8", 0, rnd, 0.03);
    return shade("#3b7fd4", 0, rnd, 0.06);
  });
  tile(TILE.LAVA, (x, y, rnd) => {
    const band = (x * 3 + y * 5) % 9;
    if (band < 2) return shade("#ffd23f", 0, rnd, 0.05);
    if (band < 5) return shade("#f58a07", 0, rnd, 0.08);
    return shade("#d94801", 0, rnd, 0.08);
  });

  tile(TILE.SNOW, (x, y, rnd) => {
    if (rnd() < 0.06) return shade("#cfd8e3", 0, rnd);
    return shade("#eef3f7", 0, rnd, 0.02);
  });

  function oreTile(base, blob, spots) {
    return (x, y, rnd) => {
      for (const [sx, sy, w, h] of spots) {
        if (x >= sx && x < sx + w && y >= sy && y < sy + h)
          return shade(blob, (rnd() - 0.5) * 0.2, rnd);
      }
      if (rnd() < 0.12) return shade("#6f6f6f", 0, rnd);
      return shade(base, 0, rnd);
    };
  }
  // solid mineral blocks: dark riveted border, lightly mottled face
  const metalTile = (base, edge) => (x, y, rnd) => {
    if (x === 0 || y === 0 || x === 15 || y === 15) return shade(edge, 0, rnd, 0.04);
    if ((x + y) % 7 === 0) return shade(base, 0.15, rnd, 0.03);
    return shade(base, 0, rnd, 0.05);
  };
  tile(TILE.COAL_BLOCK, metalTile("#232323", "#0c0c0c"));
  tile(TILE.IRON_BLOCK, metalTile("#d8d8d8", "#8f8f8f"));
  tile(TILE.GOLD_BLOCK, metalTile("#f5d54a", "#b8912a"));
  tile(TILE.DIAM_BLOCK, metalTile("#5df2e0", "#2a9e9e"));
  const oreSpots = [[3, 3, 3, 3], [10, 9, 3, 3], [10, 2, 2, 3]];
  tile(TILE.IRON_ORE, oreTile(STONE, "#d8a17a", oreSpots));
  tile(TILE.GOLD_ORE, oreTile(STONE, "#f5d54a", oreSpots));
  tile(TILE.DIAMOND_ORE, oreTile(STONE, "#5df2e0", [[3, 4, 2, 2], [10, 9, 3, 3], [11, 2, 2, 2]]));

  tile(TILE.CRAFT_TOP, (x, y, rnd) => {
    if (x % 8 === 0 || y % 8 === 0) return shade("#6e5128", 0, rnd);
    if (rnd() < 0.08) return shade("#96713d", 0, rnd);
    return shade(PLANK, 0, rnd, 0.05);
  });

  tile(TILE.CRAFT_SIDE, (x, y, rnd) => {
    if (y < 5) {
      if (x % 8 < 2 || y % 5 === 0) return shade("#6e5128", 0, rnd);
      return shade(PLANK, 0, rnd, 0.05);
    }
    if (x < 2 || x > 13) return shade("#6e5128", 0, rnd);
    if (rnd() < 0.08) return shade("#96713d", 0, rnd);
    return shade(PLANK, 0, rnd, 0.05);
  });

  tile(TILE.FURNACE_FRONT, (x, y, rnd) => {
    if (rnd() < 0.1) return shade("#6f6f6f", 0, rnd);
    if (x < 2 || x > 13 || y < 2 || y > 13) return shade(STONE, 0, rnd);
    if (x >= 5 && x <= 10 && y >= 6 && y <= 9) {
      if (rnd() < 0.4) return shade("#ff9a2a", 0, rnd, 0.1);
      return shade("#2b1a0d", 0, rnd, 0.05);
    }
    return shade("#5a5a5a", 0, rnd);
  });

  tile(TILE.FURNACE_SIDE, (x, y, rnd) => {
    if (rnd() < 0.1) return shade("#6f6f6f", 0, rnd);
    return shade("#5a5a5a", 0, rnd);
  });

  tile(TILE.TNT_TOP, (x, y, rnd) => {
    if (x < 3 || x > 12 || y < 3 || y > 12) return shade("#c03a28", 0, rnd);
    return shade("#e8e0d0", 0, rnd, 0.03);
  });

  tile(TILE.TNT_SIDE, (x, y, rnd) => {
    if (y < 3 || y > 12) return shade("#c03a28", 0, rnd);
    if (y >= 6 && y <= 9) {
      if (x >= 2 && x <= 4) return "#222";
      return shade("#e8e0d0", 0, rnd, 0.03);
    }
    if (rnd() < 0.1) return shade("#8e2a1e", 0, rnd);
    return shade("#c03a28", 0, rnd);
  });

  function transparent() { return "rgba(0,0,0,0)"; }
  tile(TILE.FLOWER_R, (x, y, rnd) => {
    void rnd;
    if (x === 7 || x === 8) {
      if (y >= 6) return "#3f9e3f";
      if (y >= 2 && y <= 5 && x >= 6 && x <= 9) return "#d52b2b";
    }
    if (y >= 2 && y <= 5 && x >= 6 && x <= 9) {
      if ((x + y) % 2 === 0) return "#e84c4c";
      return "#d52b2b";
    }
    return transparent();
  });

  tile(TILE.FLOWER_Y, (x, y, rnd) => {
    void rnd;
    if (x === 7 || x === 8) {
      if (y >= 6) return "#3f9e3f";
      if (y >= 2 && y <= 5 && x >= 6 && x <= 9) return "#e8c832";
    }
    if (y >= 2 && y <= 5 && x >= 6 && x <= 9) {
      if ((x + y) % 2 === 0) return "#f5dd55";
      return "#e8c832";
    }
    return transparent();
  });

  tile(TILE.TALLGRASS, (x, y, rnd) => {
    if (y < 5) return transparent();
    if ((x * 7 + y * 3) % 5 < 2 && y > 5) return shade("#4da63f", 0, rnd);
    if ((x + y) % 3 === 0 && y > 8) return "#57b847";
    return transparent();
  });

  tile(TILE.FURNACE_TOP, (x, y, rnd) => {
    if (x === 0 || y === 0 || x === 15 || y === 15) return shade("#3a3a3a", 0, rnd);
    return shade("#5a5a5a", 0, rnd);
  });

  tile(TILE.PORTAL, (x, y, rnd) => {
    void rnd;
    // swirling nether-like gate: dark purple field, magenta diagonal bands, pale core
    const band = (x + y * 2) % 8;
    if (x === 0 || y === 0 || x === 15 || y === 15) return "#2a0a3a";
    if (band === 0 || band === 1) return "#c55aff";
    if (band === 2) return "#8a2be2";
    if (x >= 6 && x <= 9 && y >= 6 && y <= 9) return "#f0d0ff";
    return "#4a1060";
  });

  const doorPanel = (x, y, rnd) => {
    if (x < 2 || x > 13) return shade("#6e5128", 0, rnd); // frame posts
    if (y < 2 || y > 13) return shade("#6e5128", 0, rnd); // frame rails
    // recessed panels
    const inPanel = x >= 4 && x <= 11 && ((y >= 4 && y <= 7) || (y >= 9 && y <= 12));
    if (inPanel) {
      if (x === 4 || x === 11 || y === 4 || y === 7 || y === 9 || y === 12)
        return shade("#5a3d1e", 0, rnd);
      return shade("#8a5f3c", -0.08, rnd);
    }
    if (rnd() < 0.06) return shade("#96713d", 0, rnd);
    return shade(PLANK, 0, rnd, 0.05);
  };
  tile(TILE.DOOR_SIDE, (x, y, rnd) => {
    if (x >= 11 && x <= 12 && y >= 7 && y <= 8) return "#222"; // knob
    return doorPanel(x, y, rnd);
  });

  tile(TILE.DOOR_TOP_SIDE, (x, y, rnd) => doorPanel(x, y, rnd));

  tile(TILE.DOOR_OPEN, (x, y, rnd) => {
    // door seen edge-on: dark gap with a thin plank edge down the middle
    if (x >= 7 && x <= 8) {
      if (rnd() < 0.06) return shade("#96713d", 0, rnd);
      return shade(PLANK, 0, rnd, 0.05);
    }
    if (x === 6 || x === 9) return shade("#5a3d1e", 0, rnd);
    return "#14100b";
  });

  const bedSide = (pillow) => (x, y, rnd) => {
    if (y >= 13) return shade("#4e3420", (rnd() - 0.5) * 0.1, rnd); // legs/base
    if (y >= 11) return shade("#6b4a2b", 0, rnd); // wooden base rim
    if (y >= 8) return shade("#c03a28", 0, rnd); // red blanket
    return shade("#e8e0d0", 0, rnd, 0.03); // white sheet (+pillow band on head)
  };
  tile(TILE.BED_FOOT_SIDE, bedSide(false));
  tile(TILE.BED_HEAD_SIDE, bedSide(true));

  tile(TILE.BED_TOP, (x, y, rnd) => {
    if (x === 0 || x === 15) return shade("#7e3527", 0, rnd);
    if (y >= 11) return shade("#e8e0d0", 0, rnd, 0.03); // pillow end
    if (y === 10) return shade("#8e2a1e", 0, rnd);
    if (rnd() < 0.08) return shade("#a34a38", 0, rnd);
    return shade("#c03a28", 0, rnd);
  });

  tile(TILE.PANE, (x, y, rnd) => {
    const border = x === 0 || y === 0 || x === 15 || y === 15;
    if (border) return "#e8f6f9";
    if ((x + y) % 7 === 0 || (x - y + 16) % 9 === 0) return "rgba(255,255,255,0.85)";
    void rnd;
    return "#bcd9de";
  });

  tile(TILE.TORCH, (x, y, rnd) => {
    void rnd;
    if (x === 7 || x === 8) {
      if (y >= 6) return "#7a5230"; // stick
      if (y >= 4) return "#5a3d1e"; // charred top
    }
    // flame blob
    const dx = Math.abs(x - 7.5), dy = Math.abs(y - 3);
    if (dx + dy * 0.7 < 3.4) {
      if (dx + dy * 0.7 < 1.6) return "#ffe9a3"; // hot core
      return (x + y) % 2 === 0 ? "#ff9a2a" : "#f5b93c";
    }
    return "rgba(0,0,0,0)";
  });

  // medieval_rp mod blocks (real sprites blit over these when present)
  const stoneBrick = (x, y, rnd) => {
    if (y % 4 === 3) return shade("#5a5a5a", 0, rnd, 0.03);
    const off = Math.floor(y / 4) % 2 === 0 ? 0 : 4;
    if ((x + off) % 8 === 7) return shade("#5a5a5a", 0, rnd, 0.03);
    if (rnd() < 0.1) return shade("#6f6f6f", 0, rnd);
    return shade(STONE, 0, rnd);
  };
  tile(TILE.STONY, stoneBrick);
  tile(TILE.MOSSY, (x, y, rnd) => {
    if (rnd() < 0.3) return shade("#4a7c2f", 0, rnd, 0.06); // moss patches
    return stoneBrick(x, y, rnd);
  });
  tile(TILE.SUPPORT, (x, y, rnd) => {
    if (x % 5 === 4) return shade("#3a2413", 0, rnd); // gaps between beams
    if (rnd() < 0.08) return shade("#4e3420", 0, rnd);
    return shade("#5a3d1e", (x % 5 === 0 ? -0.12 : 0.06), rnd);
  });

  // wiki crafting haul: storage blocks reuse the riveted-mineral look in
  // their raw-ore colors; everything else gets a small readable motif
  tile(TILE.RAW_IRON, metalTile("#d8a17a", "#8a5f43"));
  tile(TILE.RAW_GOLD, metalTile("#f2c94c", "#a8842a"));
  tile(TILE.BONE_BLOCK, (x, y, rnd) => {
    if (x === 0 || y === 0 || x === 15 || y === 15) return shade("#b8ab8d", 0, rnd, 0.04);
    if (y === 3 || y === 12) return shade("#8f8468", 0, rnd); // marrow grooves
    if (rnd() < 0.08) return shade("#cfc3a5", 0, rnd);
    return shade("#e8e0d0", 0, rnd, 0.03);
  });
  tile(TILE.SANDSTONE, (x, y, rnd) => {
    if (y >= 12) { // chiseled-look base band
      if (y === 12 || y === 15) return shade("#b3a678", 0, rnd);
      if ((x + Math.floor(y / 2)) % 4 === 0) return shade("#b3a678", 0, rnd);
    }
    if (y <= 1) return shade("#e8dfae", 0, rnd); // smooth cap
    if (rnd() < 0.1) return shade("#c9bd85", 0, rnd);
    return shade(SAND, 0, rnd, 0.05);
  });
  tile(TILE.CACTUS, (x, y, rnd) => {
    if (x === 0 || x === 15) return shade("#1e6b2a", -0.1, rnd); // dark rim
    if (x % 4 === 0) return shade("#3fbf5a", 0, rnd); // vertical ribs
    if ((x + y) % 7 === 0) return shade("#d8e8d0", 0, rnd, 0.03); // spine glints
    if (rnd() < 0.1) return shade("#256b33", 0, rnd);
    return shade("#2f9e44", 0, rnd, 0.05);
  });
  const postRails = (x, y, rnd) => { // fence post + two rails, gaps stay clear
    if (x >= 6 && x <= 9) {
      if (x === 6 || x === 9) return shade("#6e5128", 0, rnd);
      if (rnd() < 0.08) return shade("#96713d", 0, rnd);
      return shade(PLANK, 0, rnd, 0.05);
    }
    if ((y >= 4 && y <= 6) || (y >= 9 && y <= 11)) {
      if (y === 4 || y === 6 || y === 9 || y === 11) return shade("#6e5128", 0, rnd);
      return shade(PLANK, 0, rnd, 0.05);
    }
    return "rgba(0,0,0,0)";
  };
  tile(TILE.FENCE, postRails);
  tile(TILE.GATE, (x, y, rnd) => { // closed gate: braced plank panel
    if (x < 2 || x > 13 || y < 1 || y > 14) return shade("#6e5128", 0, rnd);
    if (x === y || x === 15 - y) return shade("#5a3d1e", 0, rnd); // cross brace
    if (x >= 3 && x <= 4 && y >= 7 && y <= 8) return "#222"; // latch
    if (rnd() < 0.06) return shade("#96713d", 0, rnd);
    return shade(PLANK, 0, rnd, 0.05);
  });
  tile(TILE.GATE_OPEN, (x, y, rnd) => { // open gate: swung aside, posts only
    if (x <= 3 || x >= 12) return shade(PLANK, 0, rnd, 0.05);
    return "rgba(0,0,0,0)";
  });
  tile(TILE.TRAPDOOR, (x, y, rnd) => { // closed hatch: framed panel + ring
    if (x < 1 || x > 14 || y < 1 || y > 14) return shade("#6e5128", 0, rnd);
    const dx = Math.abs(x - 7.5), dy = Math.abs(y - 7.5);
    if (dx < 2.5 && dy < 2.5) return shade("#3a2a16", 0, rnd); // ring shadow
    if (dx < 1.5 && dy < 1.5) return "rgba(0,0,0,0)"; // ring hole
    if (x % 4 === 0) return shade("#6e5128", 0, rnd);
    if (rnd() < 0.06) return shade("#96713d", 0, rnd);
    return shade(PLANK, 0, rnd, 0.05);
  });
  tile(TILE.TRAP_OPEN, (x, y, rnd) => { // open hatch: frame over the hole
    if (x < 1 || x > 14 || y < 1 || y > 14) return shade("#6e5128", 0, rnd);
    if (x < 3 || x > 12 || y < 3 || y > 12) return shade(PLANK, 0, rnd, 0.05);
    return "rgba(0,0,0,0)";
  });
  tile(TILE.JUKEBOX, (x, y, rnd) => {
    if (x === 0 || y === 0 || x === 15 || y === 15) return shade("#6e5128", 0, rnd);
    const dx = Math.abs(x - 7.5), dy = Math.abs(y - 7.5);
    if (dx + dy < 3) {
      if (dx + dy < 1.2) return "#9ff2f2"; // record glint
      return "#123a3a"; // speaker hole
    }
    if (x % 8 === 7) return shade("#6e5128", 0, rnd);
    if (rnd() < 0.08) return shade("#96713d", 0, rnd);
    return shade(PLANK, 0, rnd, 0.05);
  });
  tile(TILE.LANTERN, (x, y, rnd) => {
    void rnd;
    if (x === 0 || y === 0 || x === 15 || y === 15) return "#2b2b2b"; // iron cage
    if (x < 3 || x > 12) return "#3d3d3d";
    const dx = Math.abs(x - 7.5);
    if (y <= 2) return "#1c1c1c"; // cap
    if (dx < 4.5) { // candle glow
      if (dx < 1.5 && y >= 5 && y <= 9) return "#fff6d8"; // hot core
      return (x + y) % 2 === 0 ? "#ffc44d" : "#ff9a2a";
    }
    return "#7a5a22"; // dim glass edge
  });
  tile(TILE.FLETCHING, (x, y, rnd) => {
    if (x === 0 || y === 0 || x === 15 || y === 15) return shade("#6e5128", 0, rnd);
    if (x === y || x === 15 - y) return shade("#e8e0d0", 0, rnd, 0.03); // crossed shafts
    if (x >= 6 && x <= 9 && y >= 6 && y <= 9) return shade("#8e2a1e", 0, rnd); // target boss
    if (rnd() < 0.08) return shade("#96713d", 0, rnd);
    return shade(PLANK, 0, rnd, 0.05);
  });
  tile(TILE.MOSSY_COBBLE, (x, y, rnd) => {
    if (rnd() < 0.3) return shade("#4a7c2f", 0, rnd, 0.06); // moss patches
    const cell = ((Math.floor(x / 4) + Math.floor(y / 4)) % 2 === 0);
    if (x % 4 === 0 || y % 4 === 0) return shade("#4f4f4f", 0, rnd);
    return shade(cell ? COBB : "#8a8a8a", 0, rnd);
  });
  tile(TILE.CRACK_BRICK, (x, y, rnd) => {
    if ((x - y + 32) % 7 === 0 || (x + y) % 11 === 0) return shade("#3a3a3a", 0, rnd); // cracks
    return stoneBrick(x, y, rnd);
  });
  tile(TILE.RECYCLE, (x, y, rnd) => {
    if (y < 2) return shade("#3d3d3d", 0, rnd); // rim
    if (y > 13) return shade("#262626", 0, rnd); // base shadow
    if (x % 4 === 0) return shade("#3a3a3a", 0, rnd); // ridges
    const d = Math.abs(((x + y) % 8) - 4);
    if (y >= 5 && y <= 10 && d < 2) return shade("#3fae4a", 0, rnd, 0.08); // green chevron band
    return shade("#5a5a5a", 0, rnd, 0.06); // galvanized bin
  });

  return cv;
}
