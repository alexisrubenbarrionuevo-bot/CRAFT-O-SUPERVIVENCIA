// Voxel world: storage, terrain generation, chunk meshing.
import { TILE } from "./textures.js";

export const B = {
  AIR: 0, GRASS: 1, DIRT: 2, STONE: 3, LOG: 4, LEAVES: 5,
  SAND: 6, PLANKS: 7, GLASS: 8, BRICK: 9, COBBLE: 10,
  BEDROCK: 11, COAL: 12, WATER: 13, SNOW: 14,
  IRON: 15, GOLD: 16, DIAMOND: 17, CRAFT: 18, FURNACE: 19,
  TNT: 20, FLOWER_R: 21, FLOWER_Y: 22, TALLGRASS: 23, PORTAL: 24,
  TORCH: 25, DOOR: 26, DOOR_TOP: 27, DOOR_OPEN: 28,
  BED_FOOT: 29, BED_HEAD: 30, PANE: 31, LAVA: 35,
  COAL_BLOCK: 36, IRON_BLOCK: 37, GOLD_BLOCK: 38, DIAM_BLOCK: 39,
  STONY: 32, MOSSY: 33, SUPPORT: 34, // medieval_rp mod blocks
  FURNACE_ON: 40, // lit furnace (animated pack face while burning)
  OAK_WOOD: 41, RAW_IRON: 42, RAW_GOLD: 43, BONE_BLOCK: 44,
  SANDSTONE: 45, SMOOTH_SAND: 46, SNOW_BLOCK: 47, FENCE: 48,
  GATE: 49, GATE_OPEN: 50, TRAPDOOR: 51, TRAP_OPEN: 52,
  JUKEBOX: 53, LANTERN: 54, FLETCHING: 55, MOSSY_COBBLE: 56,
  CRACK_BRICK: 57, SMOOTH_STONE: 58, // wiki crafting haul
  RECYCLE: 59, // recycle bin (12-slot storage + delete-all switch)
  CACTUS: 60, // desert spikes
  EMERALD_ORE: 61, // mountain gem: trade currency with villagers
  STONE_SLAB: 62, // bottom-half stone step
  STONE_SLAB_TOP: 63, // top-half stone step
  STONE_STAIR_XN: 64, // stone stairs, high side toward -x (ascend west)
  STONE_STAIR_XP: 65, // high side toward +x (ascend east)
  STONE_STAIR_ZN: 66, // high side toward -z (ascend north)
  STONE_STAIR_ZP: 67, // high side toward +z (ascend south)
  AMETHYST: 68, // purple crystal block (the purple twin's crust)
};

export const BLOCK_NAMES = {
  1: "Hierba", 2: "Tierra", 3: "Piedra", 4: "Tronco de roble", 5: "Hojas",
  6: "Arena", 7: "Tablones", 8: "Cristal", 9: "Ladrillos", 10: "Roca",
  11: "Piedra base", 12: "Mena de carbón", 13: "Agua", 14: "Nieve",
  15: "Mena de hierro", 16: "Mena de oro", 17: "Mena de diamante", 18: "Mesa de trabajo",
  19: "Horno", 20: "TNT", 21: "Amapola", 22: "Diente de león", 23: "Mata de hierba",
  24: "Portal", 25: "Antorcha", 26: "Puerta de roble", 27: "Puerta de roble", 28: "Puerta de roble (abierta)",
  29: "Cama roja", 30: "Cama roja", 31: "Panel de cristal", 35: "Lava",
  36: "Bloque de carbón", 37: "Bloque de hierro", 38: "Bloque de oro", 39: "Bloque de diamante",
  32: "Ladrillo de piedra", 33: "Ladrillo musgoso", 34: "Soporte de madera",
  40: "Horno",
  41: "Madera de roble", 42: "Bloque de hierro bruto", 43: "Bloque de oro bruto",
  44: "Bloque de hueso", 45: "Arenisca", 46: "Arenisca lisa",
  47: "Bloque de nieve", 48: "Valla de roble", 49: "Portón de roble",
  50: "Portón de roble (abierto)", 51: "Trampilla de roble",
  52: "Trampilla de roble (abierta)", 53: "Gramola", 54: "Farol",
  55: "Mesa de flechas", 56: "Roca musgosa",
  57: "Ladrillo de piedra agrietado", 58: "Piedra lisa",
  59: "Papelera",
  60: "Cactus",
  61: "Mena de esmeralda",
  62: "Losa de piedra",
  63: "Losa de piedra",
  64: "Escaleras de piedra",
  65: "Escaleras de piedra",
  66: "Escaleras de piedra",
  67: "Escaleras de piedra",
  68: "Bloque de amatista",
};

// [top, bottom, side] tile per block
const FACE_TILES = {
  1: [TILE.GRASS_TOP, TILE.DIRT, TILE.GRASS_SIDE],
  2: [TILE.DIRT, TILE.DIRT, TILE.DIRT],
  3: [TILE.STONE, TILE.STONE, TILE.STONE],
  4: [TILE.LOG_TOP, TILE.LOG_TOP, TILE.LOG_SIDE],
  5: [TILE.LEAVES, TILE.LEAVES, TILE.LEAVES],
  6: [TILE.SAND, TILE.SAND, TILE.SAND],
  7: [TILE.PLANKS, TILE.PLANKS, TILE.PLANKS],
  8: [TILE.GLASS, TILE.GLASS, TILE.GLASS],
  9: [TILE.BRICK, TILE.BRICK, TILE.BRICK],
  10: [TILE.COBBLE, TILE.COBBLE, TILE.COBBLE],
  11: [TILE.BEDROCK, TILE.BEDROCK, TILE.BEDROCK],
  12: [TILE.COAL, TILE.COAL, TILE.COAL],
  13: [TILE.WATER, TILE.WATER, TILE.WATER],
  14: [TILE.SNOW, TILE.DIRT, TILE.GRASS_SIDE],
  15: [TILE.IRON_ORE, TILE.IRON_ORE, TILE.IRON_ORE],
  16: [TILE.GOLD_ORE, TILE.GOLD_ORE, TILE.GOLD_ORE],
  17: [TILE.DIAMOND_ORE, TILE.DIAMOND_ORE, TILE.DIAMOND_ORE],
  18: [TILE.CRAFT_TOP, TILE.PLANKS, TILE.CRAFT_SIDE],
  19: [TILE.STONE, TILE.STONE, TILE.FURNACE_FRONT],
  40: [TILE.STONE, TILE.STONE, TILE.FURNACE_ON],
  20: [TILE.TNT_TOP, TILE.TNT_SIDE, TILE.TNT_SIDE],
  21: [TILE.FLOWER_R, TILE.FLOWER_R, TILE.FLOWER_R],
  22: [TILE.FLOWER_Y, TILE.FLOWER_Y, TILE.FLOWER_Y],
  23: [TILE.TALLGRASS, TILE.TALLGRASS, TILE.TALLGRASS],
  24: [TILE.PORTAL, TILE.PORTAL, TILE.PORTAL],
  25: [TILE.TORCH, TILE.TORCH, TILE.TORCH],
  26: [TILE.PLANKS, TILE.PLANKS, TILE.DOOR_SIDE],
  27: [TILE.PLANKS, TILE.PLANKS, TILE.DOOR_TOP_SIDE],
  28: [TILE.PLANKS, TILE.PLANKS, TILE.DOOR_OPEN],
  29: [TILE.BED_TOP, TILE.PLANKS, TILE.BED_FOOT_SIDE],
  30: [TILE.BED_TOP, TILE.PLANKS, TILE.BED_HEAD_SIDE],
  31: [TILE.PANE, TILE.PANE, TILE.PANE],
  32: [TILE.STONY, TILE.STONY, TILE.STONY],
  33: [TILE.MOSSY, TILE.MOSSY, TILE.MOSSY],
  34: [TILE.SUPPORT, TILE.SUPPORT, TILE.SUPPORT],
  41: [TILE.LOG_SIDE, TILE.LOG_SIDE, TILE.LOG_SIDE],
  42: [TILE.RAW_IRON, TILE.RAW_IRON, TILE.RAW_IRON],
  43: [TILE.RAW_GOLD, TILE.RAW_GOLD, TILE.RAW_GOLD],
  44: [TILE.BONE_BLOCK, TILE.BONE_BLOCK, TILE.BONE_BLOCK],
  45: [TILE.SANDSTONE, TILE.SANDSTONE, TILE.SANDSTONE],
  46: [TILE.SAND, TILE.SAND, TILE.SAND],
  47: [TILE.SNOW, TILE.SNOW, TILE.SNOW],
  48: [TILE.FENCE, TILE.FENCE, TILE.FENCE],
  49: [TILE.GATE, TILE.GATE, TILE.GATE],
  50: [TILE.GATE_OPEN, TILE.GATE_OPEN, TILE.GATE_OPEN],
  51: [TILE.TRAPDOOR, TILE.TRAPDOOR, TILE.TRAPDOOR],
  52: [TILE.TRAP_OPEN, TILE.TRAP_OPEN, TILE.TRAP_OPEN],
  53: [TILE.JUKEBOX, TILE.JUKEBOX, TILE.JUKEBOX],
  54: [TILE.LANTERN, TILE.LANTERN, TILE.LANTERN],
  55: [TILE.FLETCHING, TILE.FLETCHING, TILE.FLETCHING],
  56: [TILE.MOSSY_COBBLE, TILE.MOSSY_COBBLE, TILE.MOSSY_COBBLE],
  57: [TILE.CRACK_BRICK, TILE.CRACK_BRICK, TILE.CRACK_BRICK],
  58: [TILE.STONE, TILE.STONE, TILE.STONE],
  59: [TILE.RECYCLE, TILE.RECYCLE, TILE.RECYCLE],
  60: [TILE.CACTUS, TILE.CACTUS, TILE.CACTUS],
  61: [TILE.EMERALD_ORE, TILE.EMERALD_ORE, TILE.EMERALD_ORE],
  62: [TILE.STONE, TILE.STONE, TILE.STONE],
  63: [TILE.STONE, TILE.STONE, TILE.STONE],
  64: [TILE.STONE, TILE.STONE, TILE.STONE],
  65: [TILE.STONE, TILE.STONE, TILE.STONE],
  66: [TILE.STONE, TILE.STONE, TILE.STONE],
  67: [TILE.STONE, TILE.STONE, TILE.STONE],
  68: [TILE.PORTAL, TILE.PORTAL, TILE.PORTAL], // amethyst reuses the purple crystal swirl (atlas is full — all 64 slots taken)
};

export function faceTile(blockId, faceDir) {
  // faceDir: 0=+y(top) 1=-y(bottom) else side
  const t = FACE_TILES[blockId];
  if (!t) return TILE.STONE;
  if (faceDir === 0) return t[0];
  if (faceDir === 1) return t[1];
  return t[2];
}

export function isOpaque(id) {
  return id !== B.AIR && id !== B.GLASS && id !== B.WATER && id !== B.LAVA &&
    id !== B.FLOWER_R && id !== B.FLOWER_Y && id !== B.TALLGRASS &&
    id !== B.PORTAL && id !== B.TORCH && id !== B.PANE &&
    id !== B.FENCE && id !== B.GATE_OPEN && id !== B.TRAP_OPEN;
}
export function isSolid(id) {
  return id !== B.AIR && id !== B.WATER && id !== B.LAVA &&
    id !== B.FLOWER_R && id !== B.FLOWER_Y && id !== B.TALLGRASS &&
    id !== B.PORTAL && id !== B.TORCH && id !== B.DOOR_OPEN &&
    id !== B.GATE_OPEN && id !== B.TRAP_OPEN;
}
export function isCutout(id) {
  return id === B.FLOWER_R || id === B.FLOWER_Y || id === B.TALLGRASS ||
    id === B.TORCH;
}
export function isTransparent(id) {
  return id === B.AIR || id === B.GLASS || id === B.WATER;
}
// half-height step blocks: slabs occupy one half of the cell, stairs add a
// top step on the high (back) half. One item each — placement picks the cell.
export function isSlab(id) {
  return id === B.STONE_SLAB || id === B.STONE_SLAB_TOP;
}
export function isStair(id) {
  return id === B.STONE_STAIR_XN || id === B.STONE_STAIR_XP ||
    id === B.STONE_STAIR_ZN || id === B.STONE_STAIR_ZP;
}
export function isPartial(id) { return isSlab(id) || isStair(id); }
// solid collision boxes in local cell coords ([x0,y0,z0,x1,y1,z1]); full
// cubes return null (the whole cell). Stairs always fill the bottom half,
// plus the top step on the high side.
export function blockAABBs(id) {
  if (id === B.STONE_SLAB) return [[0, 0, 0, 1, 0.5, 1]];
  if (id === B.STONE_SLAB_TOP) return [[0, 0.5, 0, 1, 1, 1]];
  if (id === B.STONE_STAIR_XN) return [[0, 0, 0, 1, 0.5, 1], [0, 0.5, 0, 0.5, 1, 1]];
  if (id === B.STONE_STAIR_XP) return [[0, 0, 0, 1, 0.5, 1], [0.5, 0.5, 0, 1, 1, 1]];
  if (id === B.STONE_STAIR_ZN) return [[0, 0, 0, 1, 0.5, 1], [0, 0.5, 0, 1, 1, 0.5]];
  if (id === B.STONE_STAIR_ZP) return [[0, 0, 0, 1, 0.5, 1], [0, 0.5, 0.5, 1, 1, 1]];
  return null;
}

export const CHUNK = 16;
export const WORLD_H = 560; // room for ~500-high mountain ranges (plus build headroom above the peaks)
export const SEA = 84;
// flat normal map (user spec: no hills, no mountains) — the overworld grows
// dead flat at sea level; biomes, trees, caves, ores and decor still vary.
// Set false to bring back rolling hills + rare mountain ranges.
export const FLAT_WORLD = true;
export const FLAT_H = 86; // flat ground height (2 above SEA: grass plains with trees/flowers/cacti/animals — 84 grew beach sand, which blocked all of that)

// ---------- High mineral mesa (user spec: high land with all minerals, 500 high) ----------
// A 150x150 stone plateau near spawn (x 75..225, z 75..225) rising to y=500.
// Its 500-tall columns hold every ore band (diamond/gold/iron/coal deep,
// emerald sliver + peak emeralds high), capped with snow like the old peaks.
// The flat plains (84) around it are untouched; wildSpawn skips it (h<100 gate)
// so you still wake on the lowland and walk to it.
export const HIGH_MESA_CX = 150, HIGH_MESA_CZ = 150;
export const HIGH_MESA_HALF = 75, HIGH_MESA_H = 500;
export function inHighMesa(x, z) { return x >= HIGH_MESA_CX - HIGH_MESA_HALF && x <= HIGH_MESA_CX + HIGH_MESA_HALF && z >= HIGH_MESA_CZ - HIGH_MESA_HALF && z <= HIGH_MESA_CZ + HIGH_MESA_HALF; }

// ---------- Night Survive arena (seed -1): a whole walkable planet ----------
// The survive mode is fought on a voxel sphere you can walk all the way
// around: radial gravity pulls toward the core, a flat bedrock shop pad sits
// at the north pole (shop/guards/spawn), and the shell is diggable
// (grass/dirt/stone + ore speckle) around a bedrock core nugget.
// Generated (not built from diffs) so every player lands in the same arena
// with zero save bloat, and bedrock is unbreakable so it can't be griefed.
export const SV_SEED = -1;
export const ARENA_CX = 8, ARENA_CZ = 8; // shop / player-start center (the planet's north pole)
export const ARENA_R = 200; // legacy arena radius (kept for compat — the planet uses PLANET_R)
export const ARENA_FLOOR = 200; // pole pad height = planet top (all arena refs are symbolic, so they follow)
export const ARENA_WALL_H = 50; // legacy wall height (kept for compat — planets have no walls)
// ---------- Walkable planet (the ZOMBIE SURVIVE map) ----------
// A voxel sphere you can walk all the way around: radial gravity pulls
// toward the center, the shop pad stays flat at the pole, and the shell is
// diggable (grass/dirt/stone + ore speckle) around a bedrock core.
export const PLANET_R = 160; // planet radius in blocks (1005-block equator walk — 60% bigger)
export const PLANET_C = { x: ARENA_CX, y: ARENA_FLOOR - PLANET_R, z: ARENA_CZ }; // planet center
export const PLANET_PAD_R = 54; // flat bedrock shop pad radius at the pole (+6000 more shop bedrock vs r32: pi*54^2-pi*32^2 ~= 5944 columns, ~9161 total)
// ---------- DIG TO SURVIVE tube (same arena seed, far from the planets) ----------
// A vertical mine shaft you dig DOWN: surface platform at DIG_TOP, hollow
// shaft to the bedrock floor at DIG_BOT, bedrock outer shell (ungriefable),
// ore speckle that gets richer with depth (coal → iron → gold → diamond →
// emerald power crystals), alternating ledge rings to catch falls, wide
// chambers at band boundaries, and a flattened rim apron so the entrance is
// never buried. Generated (not built), so every player gets the same tube.
export const DIG_CX = -600, DIG_CZ = -600; // tube axis (lowland h~97, clear of planets/zoo/M-3/M-999/M-77/M-78)
export const DIG_TOP = 130; // surface platform height (mesa above the local terrain)
export const DIG_BOT = 8; // shaft floor (bedrock)
export const DIG_SHAFT_R = 4.5; // hollow bore half-width — a BIG tube (9 across): start at the mouth, dig down
export const DIG_R = 10; // bedrock shell outer radius
export const DIG_RIM = 20; // flattened apron outer radius
export const DIG_BAND_H = 20; // depth meters per band (6 bands to the bottom)
export const DIG_JUMP_MUL = 8; // ⛏ tube jump HEIGHT x8 (~24 blocks off the doubled 3-block leap): climb back up the shaft
export const FLAT_GRAV = 14; // half-g moon-like pull on flat ground (was Earth-like 28): floaty falls, doubled ~3-block leap

// ---------- M-1000 mega-flat (user spec: a 1000x1000 block slab) ----------
// A giant calm build plate at day height, far from every other pocket (M-3
// at 600, M-999 at 700, M-77 at 800, LOW at 900, RIDE at 1000 — this sits at
// 2000). Generated procedurally in genChunk (not stamped with setBlock), so
// entering costs nothing: ~3900 chunks of mostly-air with a bedrock floor,
// and player edits ride the normal diffs layer on top.
export const SV_M1000_SIZE = 1000, SV_M1000_FLOOR = 120;
export const SV_M1000_CX = 2000, SV_M1000_CZ = 2000; // sky slab corner: day-lit, clear of every other pocket
export function inM1000Region(x, z) { return x >= SV_M1000_CX && x < SV_M1000_CX + SV_M1000_SIZE && z >= SV_M1000_CZ && z < SV_M1000_CZ + SV_M1000_SIZE; }
export function digDist(x, z) { return Math.hypot(x - DIG_CX, z - DIG_CZ); }
export function inDigRegion(x, z) { return digDist(x, z) <= DIG_RIM; }
// chamber centers (absolute y) at band boundaries — wide rooms in the shaft
export function digChamberAt(y) {
  for (const cy of [90, 50, 20]) if (Math.abs(y - cy) <= 3) return cy;
  return 0;
}
// ledge rings: alternating half-disc shelves every 12 blocks to catch falls
// (even bands jut from the east, odd bands from the west — never sealing the bore)
export function digLedgeAt(x, y, z) {
  if (y <= DIG_BOT + 2 || y >= DIG_TOP - 2) return false;
  if (digChamberAt(y)) return false;
  if ((y - 4) % 12 !== 0) return false;
  const east = (Math.floor((y - 4) / 12) % 2) === 0;
  if (east ? x <= DIG_CX : x > DIG_CX) return false;
  return digDist(x, z) <= DIG_SHAFT_R + 1.5;
}
// ---------- second planet: a RED twin, tangent to the first (user spec) ----------
// A smaller twin, touching the main planet at exactly one point (x = ARENA_CX + 160:
// main equator-east = red equator-west) so you just walk/pass across.
// Heavy world: 2x EARTH gravity, short hop only (extra muscle to clear 1
// block), 55% slower movement, wrapped in a
// 20-block red-light zone (RED_LIGHT_R) that tints sky + fog red.
export const RED_R = 100;
export const RED_C = { x: ARENA_CX + PLANET_R + RED_R, y: PLANET_C.y, z: ARENA_CZ }; // (268,40,8)
export const RED_LIGHT_R = 20; // red-light zone: this far above the red shell the sky burns red + you slow down
export const RED_MOVE_MUL = 0.45; // 55% slower on the red planet (and in its light)
export const RED_JUMP_MUL = 1.25; // short hop: extra muscle just to clear 1 block under 2x gravity (still lower + snappier than main's floaty leap)
// ---------- third planet: a WHITE twin, tangent to the west (user spec) ----------
// A smaller twin, touching the main globe at exactly one point (x = ARENA_CX - 160:
// main equator-west = white equator-east) so you just walk/pass across.
// Heavy world: 2x EARTH gravity, 5% slower movement, SHORT low hop (extra
// muscle to clear 1 block), wrapped in a 20-block white-light zone (WHITE_LIGHT_R) that tints
// sky + fog white. Zombies love its light: more spawn + every zombie death
// resurrects 3 more (one generation — the risen never re-trigger).
export const WHITE_R = 100;
export const WHITE_C = { x: ARENA_CX - PLANET_R - WHITE_R, y: PLANET_C.y, z: ARENA_CZ }; // (-252,40,8)
export const WHITE_LIGHT_R = 20; // white-light zone: this far above the white shell the sky burns white + you slow down
export const WHITE_MOVE_MUL = 0.95; // 5% slower on the white planet (and in its light)
export const WHITE_JUMP_MUL = 1.25; // short hop: extra muscle just to clear 1 block under 2x gravity (still lower + snappier than main's floaty leap)
// ---------- fourth planet: a PURPLE twin, tangent to the south (user spec) ----------
// A smaller twin, touching the main globe at exactly one point (z = ARENA_CZ + 160:
// main equator-south = purple equator-north) so you just walk/pass across.
// Bonus world: amethyst crust, wrapped in a 20-block purple-light zone
// (PURPLE_LIGHT_R) that tints sky + fog purple. Its light is lucky: kills pay
// 2x gold, HP regen +5%/s, mana regen +20%/s, crit chance +50%. Gravity stays
// main-like (2x Moon, floaty) so the bonus never punishes.
export const PURPLE_R = 100;
export const PURPLE_C = { x: ARENA_CX, y: PLANET_C.y, z: ARENA_CZ + PLANET_R + PURPLE_R }; // (8,40,268)
export const PURPLE_LIGHT_R = 20; // purple-light zone: this far above the purple shell the sky burns purple + buffs apply
export const PURPLE_GOLD_MUL = 2; // kills in the purple light pay double gold
export const PURPLE_HP_MUL = 1.05; // +5% HP regen per sec in the purple light
export const PURPLE_MP_MUL = 1.2; // +20% mana regen per sec in the purple light
export const PURPLE_CRIT_MUL = 1.5; // +50% crit chance (Luck) in the purple light
// ---------- fifth planet: a CHROMA twin, tangent near the shop (user spec) ----------
// A small twin, touching the main globe just outside the shop pad rim (the
// closest planet to the shop). Normal green crust like the main globe; it
// starts NORMAL, then every 5 min of live run its light aura shifts color —
// normal → red → white → purple → normal (the same colors the planets have).
// Sky-tint only: gravity stays main-like (2x Moon, floaty), no buffs.
export const CHROMA_R = 60;
export const CHROMA_C = { x: ARENA_CX, y: PLANET_C.y + 201, z: ARENA_CZ + 89.4 }; // (8,241,97.4): |C-main| = 220 = 160+60, tangent just off the pad rim
export const CHROMA_LIGHT_R = 20; // chroma-light zone: this far above the chroma shell the sky takes the current aura color
export const CHROMA_EVERY = 300; // aura shifts every 5 min of live run
export const CHROMA_ORDER = ["normal", "red", "white", "purple"]; // aura cycle (starts normal)
// ---------- planet gravity: main = 2x the Moon, red = 2x Earth (user spec) ----------
// Real Moon gravity is 1.62 m/s^2 vs Earth's 9.81: the main planet pulls at
// 2*1.62 = 3.24 m/s^2 (~1/3 of the flat Earth-like world), the red one at
// 2*9.81 = 19.62 m/s^2 (2x flat). Terminals scale by sqrt (terminal velocity
// grows with sqrt(g)). Main-planet jump is unchanged (high floaty Moon leaps);
// the heavy twins need extra muscle just to clear 1 block (short snappy hop,
// still lower than main's leap — see RED_JUMP_MUL / WHITE_JUMP_MUL).
export const PLANET_GRAV_SCALE = (2 * 1.62) / 9.81; // ~0.3303
export const RED_GRAV_SCALE = 2; // 2x Earth
export const WHITE_GRAV_SCALE = 2; // 2x Earth (same heavy pull as red)
const PLANET_TERM_SCALE = Math.sqrt(PLANET_GRAV_SCALE); // ~0.5746
const RED_TERM_SCALE = Math.sqrt(RED_GRAV_SCALE); // ~1.4142
const WHITE_TERM_SCALE = Math.sqrt(WHITE_GRAV_SCALE); // ~1.4142
export const PLANET_GRAV = 28 * PLANET_GRAV_SCALE; // player: flat 28 -> ~9.25
export const PLANET_TERM = 22 * PLANET_TERM_SCALE; // player terminal: flat 22 -> ~12.6
export const PLANET_MOB_GRAV = 22 * PLANET_GRAV_SCALE; // walkers/fish: flat 22 -> ~7.26
export const PLANET_MOB_TERM = 18 * PLANET_TERM_SCALE; // walkers/fish terminal: flat 18 -> ~10.3
export const PLANET_BOLT_GRAV = 6 * PLANET_GRAV_SCALE; // foe arrows: flat 6 -> ~1.98
export const PLANET_DROP_GRAV = 14 * PLANET_GRAV_SCALE; // ground drops: flat 14 -> ~4.62
export const PLANET_DROP_TERM = 12 * PLANET_TERM_SCALE; // drop terminal: flat 12 -> ~6.9
export const PLANET_SHOT_GRAV = 20 * PLANET_GRAV_SCALE; // player shots: flat 20 -> ~6.6
export const RED_GRAV = 28 * RED_GRAV_SCALE; // player on red: 56 (heavy — short hop only, short falls hurt)
export const RED_TERM = 22 * RED_TERM_SCALE; // red player terminal: ~31.1
export const RED_MOB_GRAV = 22 * RED_GRAV_SCALE; // red walkers/fish: 44
export const RED_MOB_TERM = 18 * RED_TERM_SCALE; // red walkers/fish terminal: ~25.5
export const RED_BOLT_GRAV = 6 * RED_GRAV_SCALE; // red foe arrows: 12
export const RED_DROP_GRAV = 14 * RED_GRAV_SCALE; // red ground drops: 28
export const RED_DROP_TERM = 12 * RED_TERM_SCALE; // red drop terminal: ~17.0
export const RED_SHOT_GRAV = 20 * RED_GRAV_SCALE; // red player shots: 40
export const WHITE_GRAV = 28 * WHITE_GRAV_SCALE; // player on white: 56 (heavy — short hop only, short falls hurt)
export const WHITE_TERM = 22 * WHITE_TERM_SCALE; // white player terminal: ~31.1
export const WHITE_MOB_GRAV = 22 * WHITE_GRAV_SCALE; // white walkers/fish: 44
export const WHITE_MOB_TERM = 18 * WHITE_TERM_SCALE; // white walkers/fish terminal: ~25.5
export const WHITE_BOLT_GRAV = 6 * WHITE_GRAV_SCALE; // white foe arrows: 12
export const WHITE_DROP_GRAV = 14 * WHITE_GRAV_SCALE; // white ground drops: 28
export const WHITE_DROP_TERM = 12 * WHITE_TERM_SCALE; // white drop terminal: ~17.0
export const WHITE_SHOT_GRAV = 20 * WHITE_GRAV_SCALE; // white player shots: 40
export function planetHorDist(x, z) { return Math.hypot(x - PLANET_C.x, z - PLANET_C.z); }
export function redHorDist(x, z) { return Math.hypot(x - RED_C.x, z - RED_C.z); }
export function whiteHorDist(x, z) { return Math.hypot(x - WHITE_C.x, z - WHITE_C.z); }
export function purpleHorDist(x, z) { return Math.hypot(x - PURPLE_C.x, z - PURPLE_C.z); }
export function chromaHorDist(x, z) { return Math.hypot(x - CHROMA_C.x, z - CHROMA_C.z); }
function bodyDist2(x, y, z, C) { const dx = x - C.x, dy = y - C.y, dz = z - C.z; return dx * dx + dy * dy + dz * dz; }
function planetNearest(x, y, z) { // the twins are gone — every column belongs to main (tie: main)
  if (planetHorDist(x, z) <= PLANET_PAD_R) return 0; // the shop pad disc always belongs to main
  return 0;
}
export function planetIsRed(x, y, z) { // nearest body is the red twin (tie: main)
  return false; // twin removed
}
export function planetIsWhite(x, y, z) { // nearest body is the white twin (tie: main)
  return false; // twin removed
}
export function planetIsPurple(x, y, z) { // nearest body is the purple twin (tie: main)
  return false; // twin removed
}
export function planetIsChroma(x, y, z) { // nearest body is the chroma twin (tie: main)
  return false; // twin removed
}
export function planetUp(x, y, z) { // normalized radial up from the NEAREST body (plain object — no THREE dep)
  const n = planetNearest(x, y, z);
  const C = n === 1 ? RED_C : n === 2 ? WHITE_C : n === 3 ? PURPLE_C : n === 4 ? CHROMA_C : PLANET_C;
  const dx = x - C.x, dy = y - C.y, dz = z - C.z;
  const l = Math.hypot(dx, dy, dz) || 1;
  return { x: dx / l, y: dy / l, z: dz / l };
}
export function planetAlt(x, y, z) { // signed height above the main shell (twins removed)
  return Math.sqrt(bodyDist2(x, y, z, PLANET_C)) - PLANET_R;
}
export function redAlt(x, y, z) { // signed height above the RED shell only
  return Math.sqrt(bodyDist2(x, y, z, RED_C)) - RED_R;
}
export function whiteAlt(x, y, z) { // signed height above the WHITE shell only
  return Math.sqrt(bodyDist2(x, y, z, WHITE_C)) - WHITE_R;
}
export function purpleAlt(x, y, z) { // signed height above the PURPLE shell only
  return Math.sqrt(bodyDist2(x, y, z, PURPLE_C)) - PURPLE_R;
}
export function chromaAlt(x, y, z) { // signed height above the CHROMA shell only
  return Math.sqrt(bodyDist2(x, y, z, CHROMA_C)) - CHROMA_R;
}
export function planetTopY(x, z) { // generated surface-top Y at a column (pad-aware, -1 = off-planet; twins removed)
  const hd = planetHorDist(x, z);
  if (hd <= PLANET_PAD_R) return ARENA_FLOOR;
  if (hd > PLANET_R) return -1;
  return PLANET_C.y + Math.sqrt(PLANET_R * PLANET_R - hd * hd);
}
export function inPlanetRegion(x, z) { return planetHorDist(x, z) <= PLANET_R + 2; } // main globe only — the twins are gone
// tangent yaw frame at up U (plain objects): F = projected flat-forward,
// R = F x U (flat: the usual (-sin,0,-cos)/(cos,0,-sin) pair, exact)
export function planetFrame(yaw, U) {
  const f0x = -Math.sin(yaw), f0z = -Math.cos(yaw);
  const d = f0x * U.x + f0z * U.z;
  let Fx = f0x - U.x * d, Fy = -U.y * d, Fz = f0z - U.z * d;
  let Fl = Math.hypot(Fx, Fy, Fz);
  if (Fl < 1e-4) { // facing straight along U: fall back to projected right
    const r0x = Math.cos(yaw), r0z = -Math.sin(yaw);
    const d2 = r0x * U.x + r0z * U.z;
    Fx = r0x - U.x * d2; Fy = -U.y * d2; Fz = r0z - U.z * d2;
    Fl = Math.hypot(Fx, Fy, Fz) || 1;
  }
  Fx /= Fl; Fy /= Fl; Fz /= Fl;
  let Rx = Fy * U.z - Fz * U.y, Ry = Fz * U.x - Fx * U.z, Rz = Fx * U.y - Fy * U.x;
  const Rl = Math.hypot(Rx, Ry, Rz) || 1;
  return { F: { x: Fx / Rl, y: Fy / Rl, z: Fz / Rl }, R: { x: Rx / Rl, y: Ry / Rl, z: Rz / Rl } };
}
// the shop-roof lava: the whole hut roof top is sealed lava (touch = 1 HP/sec
// for EVERYONE, players floored at 1 HP so lava never kills — mobs burn the
// same). Buckets can't scoop it, blasts can't take it, mining can't
// target fluids — so it stays put forever.
export const SHOP_LAVA_Y = ARENA_FLOOR + 5; // roof top surface (roof slab is F+4)
export function isShopRoofLava(x, y, z) { return y === SHOP_LAVA_Y && x >= 0 && x <= 16 && z >= -3 && z <= 18; }
// circular lava wall at the EDGE of the bedrock pad: 10-high lava (F+1..F+11)
// on the two outermost pad rings — the rim of the bedrock, sealed like the
// roof (buckets/blasts refuse it, walkers stroll straight through it
// burning, so it marks the boundary without ever blocking movement). Two rings
// thick so every outward ray crosses lava (a 1-thick circle steps over its own
// band on near-axis rays, leaving corner-only joints).
export const PAD_WALL_LAVA_Y = ARENA_FLOOR + 11;
export function isPadWall(x, z) { // outer-two pad ring cells?
  const dx = (Math.floor(x) + 0.5) - ARENA_CX, dz = (Math.floor(z) + 0.5) - ARENA_CZ;
  const d = Math.hypot(dx, dz);
  return d <= PLANET_PAD_R && d > PLANET_PAD_R - 2;
}
export function isPadWallLava(x, y, z) { // sealed lava of the pad-rim ring
  if (y < ARENA_FLOOR + 1 || y > PAD_WALL_LAVA_Y) return false;
  return isPadWall(x, z);
}
export function isArenaSeed() { return WORLD_SEED === SV_SEED; }
export function arenaDist(x, z) { return Math.hypot(x - ARENA_CX, z - ARENA_CZ); }

// secret ADMIN-only menagerie (seed -99): a bare bedrock plaza where every
// creature stands frozen in labeled glass pens. Same generated-not-built
// trick as the arena (zero save bloat, ungriefable); pens + labels are
// rebuilt by zooBuild() in main.js, the creatures are spawned frozen.
export const ZOO_SEED = -99;
export const ZOO_CX = 0, ZOO_CZ = 0; // plaza center (pens row along x)
export const ZOO_R = 46; // flat plaza radius from the center
export const ZOO_FLOOR = 88; // same height as the arena floor (above the sea)
export function isZooSeed() { return WORLD_SEED === ZOO_SEED; }
export function zooDist(x, z) { return Math.hypot(x - ZOO_CX, z - ZOO_CZ); }

// world seed: offsets all noise/hash inputs so different seeds grow different
// terrain. Seed 0 = zero offset (the classic layout).
export let WORLD_SEED = 0;
// generated structures (minecraft.wiki/w/Structure): grid-anchored ruins,
// temples, wrecks and hideouts stamped into terrain after trees/flowers/lava.
// STRUCTURES_ON mirrors the wiki's "Generar estructuras" world option.
export let STRUCTURES_ON = true;
export function setStructuresOn(v) { STRUCTURES_ON = !!v; structFitCache.clear(); }
let _soX = 0, _soZ = 0, _soSeed = null;
export function setWorldSeed(s) {
  WORLD_SEED = (s | 0) || 0;
  _soSeed = null; // invalidate cached offsets
}
function seedOff() {
  if (_soSeed !== WORLD_SEED) {
    _soSeed = WORLD_SEED;
    _soX = Math.imul(WORLD_SEED, 7349) % 100003;
    _soZ = Math.imul(WORLD_SEED, 9113) % 100003;
  }
  return [_soX, _soZ];
}

// --- deterministic hashes ---
export function hash2(x, z) {
  let h = (x * 374761393 + z * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function hash2i(x, z, s) {
  return hash2(x * 31 + s * 1013, z * 17 + s * 77);
}
export function hash3(x, y, z) {
  let h = (x * 374761393 + y * 2246822519 + z * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// value noise 2D w/ smoothstep
function smooth(t) { return t * t * (3 - 2 * t); }
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z);
  const xf = x - xi, zf = z - zi;
  const a = hash2(xi, zi), b = hash2(xi + 1, zi);
  const c = hash2(xi, zi + 1), d = hash2(xi + 1, zi + 1);
  const u = smooth(xf), v = smooth(zf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm2(x, z, oct = 4) {
  let amp = 0.5, f = 1, sum = 0, norm = 0;
  for (let i = 0; i < oct; i++) {
    sum += amp * vnoise(x * f, z * f);
    norm += amp;
    amp *= 0.5; f *= 2.03;
  }
  return sum / norm;
}
function vnoise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = smooth(x - xi), yf = smooth(y - yi), zf = smooth(z - zi);
  const c000 = hash3(xi, yi, zi), c100 = hash3(xi + 1, yi, zi);
  const c010 = hash3(xi, yi + 1, zi), c110 = hash3(xi + 1, yi + 1, zi);
  const c001 = hash3(xi, yi, zi + 1), c101 = hash3(xi + 1, yi, zi + 1);
  const c011 = hash3(xi, yi + 1, zi + 1), c111 = hash3(xi + 1, yi + 1, zi + 1);
  const x00 = c000 + (c100 - c000) * xf, x10 = c010 + (c110 - c010) * xf;
  const x01 = c001 + (c101 - c001) * xf, x11 = c011 + (c111 - c011) * xf;
  const y0 = x00 + (x10 - x00) * yf, y1 = x01 + (x11 - x01) * yf;
  return y0 + (y1 - y0) * zf;
}

export function terrainHeight(x, z) {
  // the planet: generated surface top (pad-flat at the pole, curving away);
  // the zoo plaza is dead flat so the creature pens sit level
  if (isArenaSeed() && inPlanetRegion(x, z)) return Math.floor(planetTopY(x, z));
  if (isZooSeed() && zooDist(x, z) <= ZOO_R + 10) return ZOO_FLOOR;
  if (inM1000Region(x, z)) return SV_M1000_FLOOR; // the mega-flat reads at floor height (bedrock top grows nothing: no trees/flowers/cacti/lava fit)
  // smooth map: a plus-shaped blur of the raw height rounds off the 1-block
  // staircase (same hills/valleys, gentler steps). Radius 2 reads smoother
  // than radius 1 for almost no extra cost (5 samples, not 9 or 25). The sea
  // dip runs AFTER the blur (per column), so smoothing can never fill the
  // oceans in — shores stay exactly where the raw field put them.
  const r = 2;
  const h = terrainRaw(x, z) * 0.4
    + terrainRaw(x + r, z) * 0.15 + terrainRaw(x - r, z) * 0.15
    + terrainRaw(x, z + r) * 0.15 + terrainRaw(x, z - r) * 0.15;
  let s = h;
  // deep oceans: below-sea land digs down steeply (up to ~26 blocks), so the
  // sea is a real sea instead of a wading pool. Ocean AREA is unchanged (the
  // h < SEA test is the same) — only the floor drops, with a gentle shore
  // (dips of 1 stay shallow) and depth in the middle.
  if (s < SEA) { const d = SEA - s; s = SEA - Math.min(26, Math.round(Math.pow(d, 1.5) + d * 3)); }
  return Math.max(4, Math.min(520, Math.floor(s))); // peaks top out just above 500
}
function terrainRaw(x, z) { // un-smoothed continuous LAND height, no sea dip (the blur above samples this)
  if (inHighMesa(x, z)) return HIGH_MESA_H; // high mineral mesa wins over the flat plains
  if (FLAT_WORLD) {
    // flat plains with real seas: low-frequency basins dip to 68 (16 below
    // SEA), so the blur + ocean-dip turn them into lakes/seas with beaches.
    // Spawn (+90) and the mesa apron (+30) stay dry land.
    if (Math.hypot(x - 8, z - 8) < 90) return FLAT_H;
    if (x >= HIGH_MESA_CX - HIGH_MESA_HALF - 30 && x <= HIGH_MESA_CX + HIGH_MESA_HALF + 30 &&
        z >= HIGH_MESA_CZ - HIGH_MESA_HALF - 30 && z <= HIGH_MESA_CZ + HIGH_MESA_HALF + 30) return FLAT_H;
    const [ox, oz] = seedOff();
    const seaM = fbm2((x + ox) * 0.004 + 2000, (z + oz) * 0.004 - 2000, 3);
    if (seaM > 0.66) return 68; // sea basin (becomes ~58 floor after the ocean dip = 26-deep sea)
    return FLAT_H; // flat normal map: dead flat plains, no hills, no ranges (biomes/trees/decor still vary)
  }
  const [ox, oz] = seedOff();
  const xx = x + ox, zz = z + oz;
  const base = fbm2(xx * 0.009, zz * 0.009, 4);       // broad rolling hills (low frequency = gentle slopes)
  const hills = fbm2(xx * 0.022 + 500, zz * 0.022 - 500, 2); // soft bumps, not chop (was 0.045: a bump every ~22 blocks)
  const mtn = Math.pow(fbm2(xx * 0.006 + 900, zz * 0.006 + 300, 3), 2.2);
  // mountain ranges: a broad low-frequency mask picks out rare range belts;
  // inside them the terrain climbs toward ~500, with soft foothills at the
  // edges. Between ranges the mask adds nothing, so open lowlands stay
  // smooth and classic. (Kept rare AND broad: low mask frequency = gentle
  // giant slopes, high threshold = most of the map is calm rolling terrain.)
  const mMask = fbm2(xx * 0.0025 + 1300, zz * 0.0025 - 700, 3);
  const mPow = Math.pow(Math.max(0, mMask - 0.60) / 0.40, 2.4);
  return 84 + (base - 0.5) * 9 + (hills - 0.5) * 4 + mtn * 18 + mPow * 400;
}

export function treeAt(x, z) {
  // deterministic: returns height 4-6 or 0
  const [ox, oz] = seedOff();
  const h = terrainHeight(x, z);
  if (h <= SEA + 1 || h > 102) return 0;        // no trees on beach/water/snow peaks
  const b = biomeAt(x, z);
  if (b === 4) return 0;                        // deserts stay bare
  const r = hash2i(x + ox, z + oz, 7);
  const dens = b === 5 ? 0.06 : 0.012;          // forests grow thick, plains sparse
  if (r < dens) return 4 + Math.floor(hash2i(x + ox, z + oz, 13) * 3);
  return 0;
}

export class World {
  constructor() {
    this.chunks = new Map(); // "cx,cz" -> Uint8Array
    this.diffs = new Map();  // "x,y,z" -> block (overrides + player edits)
    this.chunkDiffs = new Map(); // "cx,cz" -> Map(localIdx -> block): per-chunk index so
                                 // generating one chunk never scans the whole edit log
    this.dirtyChunks = new Set();
  }
  key(cx, cz) { return cx + "," + cz; }

  getChunk(cx, cz, create = true) {
    const k = this.key(cx, cz);
    let c = this.chunks.get(k);
    if (!c && create) {
      c = this.genChunk(cx, cz);
      this.chunks.set(k, c);
    }
    return c;
  }

  genChunk(cx, cz) {
    const data = new Uint8Array(CHUNK * CHUNK * WORLD_H);
    const idx = (lx, y, lz) => (y * CHUNK + lz) * CHUNK + lx;
    const [ox, oz] = seedOff();
    // terrain
    const arena = isArenaSeed();
    const zoo = isZooSeed();
    for (let lx = 0; lx < CHUNK; lx++) {
      for (let lz = 0; lz < CHUNK; lz++) {
        const wx = cx * CHUNK + lx, wz = cz * CHUNK + lz;
        const zooCol = zoo && zooDist(wx, wz) <= ZOO_R + 10;
        const planetSkip = arena && inPlanetRegion(wx, wz); // shell columns are finished above — no caves/trees/flowers
        const digSkip = arena && inDigRegion(wx, wz); // tube columns are finished above too
        if (inM1000Region(wx, wz)) {
          // M-1000 mega-flat: bedrock floor at day height, air above and
          // below (bedrock at y0-1 so the void never peeks through). Player
          // edits apply on top via diffs; caves/trees/flowers/cacti/lava/
          // structures all skip the slab (their own guards below).
          data[idx(lx, 0, lz)] = B.BEDROCK;
          data[idx(lx, 1, lz)] = B.BEDROCK;
          data[idx(lx, SV_M1000_FLOOR, lz)] = B.BEDROCK;
          continue;
        }
        // the main planet: a voxel sphere (no wall ring — you can walk all the
        // way around). Flat bedrock shop pad at the pole, diggable shell + ores
        // curving away, bedrock core nugget at the center. (The red/white/purple/
        // chroma twin globes are gone per user request — no more walls looming
        // over the shop; their footprints grow normal terrain below.)
        if (arena && inPlanetRegion(wx, wz)) {
          const hd = planetHorDist(wx, wz);
          if (hd <= PLANET_PAD_R) {
            // shop pad: flat bedrock cap like the old arena floor; the
            // bedrock core nugget runs up through it (ungriefable spine)
            data[idx(lx, 0, lz)] = B.BEDROCK;
            data[idx(lx, 1, lz)] = B.BEDROCK;
            for (let y = 2; y < ARENA_FLOOR; y++) {
              const prr = Math.hypot(wx - PLANET_C.x, y - PLANET_C.y, wz - PLANET_C.z);
              data[idx(lx, y, lz)] = prr < 12 ? B.BEDROCK : B.STONE;
            }
            data[idx(lx, ARENA_FLOOR, lz)] = B.BEDROCK;
          } else {
            const dy = Math.sqrt(PLANET_R * PLANET_R - hd * hd);
            const top = Math.floor(PLANET_C.y + dy);
            const bot = Math.max(0, Math.ceil(PLANET_C.y - dy));
            for (let y = bot; y <= top; y++) {
              const depth = top - y;
              const rr = Math.hypot(wx - PLANET_C.x, y - PLANET_C.y, wz - PLANET_C.z);
              let id;
              if (rr < 12) id = B.BEDROCK; // core nugget
              else if (depth === 0) id = B.GRASS;
              else if (depth <= 3) id = B.DIRT;
              else {
                id = B.STONE;
                if (depth > 4) { // ore speckle by shell depth (MC-like bands)
                  const r = hash3(wx + ox, y, wz + oz);
                  if (depth <= 24 && r < 0.08) id = B.COAL;
                  else if (depth <= 50 && r < 0.06) id = B.IRON;
                  else if (depth <= 80 && r < 0.04) id = B.GOLD;
                  else if (r < 0.03) id = B.DIAMOND;
                }
              }
              data[idx(lx, y, lz)] = id;
            }
          }
          continue; // no caves, water, trees or grass tufts on the planet shell
        }
        if (arena && inDigRegion(wx, wz)) {
          // ⛏ DIG TO SURVIVE tube: shaft + chambers + shell + rim apron (all
          // deterministic — every player gets the same tube, zero save bloat)
          const hd = digDist(wx, wz);
          const inShaft = hd <= DIG_SHAFT_R;
          const inShell = hd <= DIG_R;
          for (let y = 0; y <= DIG_TOP + 1; y++) {
            let id = B.AIR;
            if (y <= 1) id = B.BEDROCK; // world floor
            else {
              const chCy = digChamberAt(y);
              if (chCy && hd <= 7) id = (y === chCy - 3) ? B.STONE : B.AIR; // chamber room + stone floor
              else if (inShaft) {
                if (y === DIG_BOT) id = B.BEDROCK; // shaft floor (the bottom)
                else if (y < DIG_BOT) id = B.STONE; // plug under the floor
                else if (y <= DIG_TOP) id = digLedgeAt(wx, y, wz) ? B.STONE : B.AIR; // ledges catch falls
              } else if (inShell) {
                if (y > DIG_TOP) id = B.AIR;
                else if (hd > DIG_R - 2) id = B.BEDROCK; // outer shell: ungriefable ring
                else if (y === DIG_TOP && hd > DIG_SHAFT_R && hd <= DIG_SHAFT_R + 2) id = B.COBBLE; // cobble lip around the mouth
                else {
                  id = B.STONE; // mineable walls with depth-banded ore speckle
                  const r = hash3(wx + ox, y, wz + oz);
                  if (y >= 110) { if (r < 0.08) id = B.COAL; }
                  else if (y >= 70) { if (r < 0.06) id = B.COAL; else if (r < 0.12) id = B.IRON; }
                  else if (y >= 40) { if (r < 0.06) id = B.IRON; else if (r < 0.10) id = B.GOLD; }
                  else if (y >= 15) { if (r < 0.04) id = B.GOLD; else if (r < 0.07) id = B.DIAMOND; }
                  else { if (r < 0.04) id = B.DIAMOND; else if (r < 0.08) id = B.EMERALD_ORE; }
                }
              } else {
                // rim apron: flat mesa at DIG_TOP so the entrance is never buried
                if (y > DIG_TOP) id = B.AIR;
                else if (y === DIG_TOP) id = (hd <= DIG_SHAFT_R + 2) ? B.COBBLE : B.GRASS; // cobble lip around the mouth
                else if (y >= DIG_TOP - 3) id = B.DIRT;
                else id = B.STONE;
              }
            }
            if (id !== B.AIR) data[idx(lx, y, lz)] = id;
          }
          continue; // no caves, water, trees or grass tufts in the tube
        }
        if (zooCol) {
          // the zoo floor: solid bedrock underfoot, stone beneath, open sky
          data[idx(lx, 0, lz)] = B.BEDROCK;
          data[idx(lx, 1, lz)] = B.BEDROCK;
          for (let y = 2; y < ZOO_FLOOR; y++) data[idx(lx, y, lz)] = B.STONE;
          data[idx(lx, ZOO_FLOOR, lz)] = B.BEDROCK;
          continue; // no caves, ores, water or grass inside — bare bedrock
        }
        const h = terrainHeight(wx, wz);
        const bcol = biomeAt(wx, wz);
        const beach = bcol === 1;
        const snowy = bcol === 2;
        const desert = bcol === 4;
        for (let y = 0; y <= Math.max(h, SEA); y++) {
          let id = B.AIR;
          if (y === 0 || (y === 1 && hash3(wx + ox, y, wz + oz) < 0.5)) id = B.BEDROCK;
          else if (y < h - 3 && !(desert && y >= h - 5)) {
            id = B.STONE;
            // ores by depth band (MC-like distribution, stretched for the deeper world)
            const r = hash3(wx + ox, y, wz + oz);
            if (r < 0.2 && y < h - 2 && y > 3) {
              if (y <= 20 && r < 0.05) id = B.DIAMOND;
              else if (FLAT_WORLD && y <= 16 && r < 0.06) id = B.EMERALD_ORE; // flat map has no peaks — emeralds hide deep instead (villager trade stays)
              else if (y <= 36 && r < 0.08) id = B.GOLD;
              else if (y <= 60 && r < 0.10) id = B.IRON;
              else if (y <= 70 && r < 0.2) id = B.COAL;
              // high mountain stone (new ground — nothing up here had ores before)
              else if (y > 70 && r < 0.03) id = B.IRON;
              else if (y > 70 && r < 0.08) id = B.COAL;
              // emeralds hide in the high peaks (trade them with villagers)
              else if (y > 150 && y < h - 1 && r < 0.115) id = B.EMERALD_ORE;
            }
          }
          else if (y < h) {
            if (beach && h < SEA + 4) id = B.SAND;
            else if (desert) id = y >= h - 3 ? B.SAND : y >= h - 5 ? B.SANDSTONE : B.STONE;
            else if (h > 150) id = B.STONE; // bare mountain rock, no dirt band
            else id = B.DIRT;
          }
          else if (y === h) {
            if (y < SEA) id = B.SAND;
            else if (desert) id = B.SAND;
            else if (beach && h < SEA + 4) id = B.SAND;
            else if (snowy || h >= 150) id = B.SNOW; // snow caps on the high peaks
            else id = B.GRASS;
          } else if (y > h && y <= SEA) id = B.WATER;
          if (id !== B.AIR) data[idx(lx, y, lz)] = id;
        }
        // caves: carve (second pass per column to avoid re-loop cost — inline check)
        // (never inside the arena or zoo: the floor is solid bedrock wall to wall)
        if (!planetSkip && !digSkip && !zooCol) for (let y = 4; y < h - 3; y++) {
          const n = vnoise3((wx + ox) * 0.06, y * 0.09, (wz + oz) * 0.06);
          const n2 = vnoise3((wx + ox) * 0.03 + 400, y * 0.05, (wz + oz) * 0.03, );
          if (n > 0.68 && n2 > 0.6) data[idx(lx, y, lz)] = B.AIR;
        }
      }
    }
    // trees: check trunks in 2-block expanded area so canopies crossing borders appear
    for (let ox = -2; ox < CHUNK + 2; ox++) {
      for (let oz = -2; oz < CHUNK + 2; oz++) {
        const wx = cx * CHUNK + ox, wz = cz * CHUNK + oz;
        if ((arena && inPlanetRegion(wx, wz)) || (arena && inDigRegion(wx, wz)) || (zoo && zooDist(wx, wz) <= ZOO_R + 10) || inM1000Region(wx, wz)) continue; // the planet shell, the dig tube, the zoo and the mega-flat stay bare (no trees)
        const th = treeAt(wx, wz);
        if (!th) continue;
        const gy = terrainHeight(wx, wz);
        if (this._colHasWater(wx, wz, data, cx, cz)) continue;
        // trunk
        for (let i = 1; i <= th; i++) this._setLocal(data, cx, cz, wx, gy + i, wz, B.LOG, true);
        // canopy: 2 layers
        const top = gy + th;
        for (let dx = -2; dx <= 2; dx++) {
          for (let dz = -2; dz <= 2; dz++) {
            for (let dy = -1; dy <= 1; dy++) {
              if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
              if (dy === 1 && (Math.abs(dx) > 1 || Math.abs(dz) > 1)) continue;
              if (dx === 0 && dz === 0 && dy <= 0) continue;
              if (hash3(wx + dx + ox, top + dy, wz + dz + oz) < 0.12) continue;
              this._setLocal(data, cx, cz, wx + dx, top + dy, wz + dz, B.LEAVES, false);
            }
          }
        }
      }
    }
    // flowers + tall grass on open grass (after trees so canopies aren't overwritten)
    for (let lx = 0; lx < CHUNK; lx++) {
      for (let lz = 0; lz < CHUNK; lz++) {
        const wx = cx * CHUNK + lx, wz = cz * CHUNK + lz;
        if (inM1000Region(wx, wz)) continue; // the mega-flat stays bare (bedrock top grows nothing)
        const gy = terrainHeight(wx, wz);
        if (gy <= SEA + 1 || gy > 100) continue;
        if (data[idx(lx, gy, lz)] !== B.GRASS) continue;
        if (data[idx(lx, gy + 1, lz)] !== B.AIR) continue;
        const r = hash2i(wx + ox, wz + oz, 99);
        if (biomeAt(wx, wz) === 5) { // lush forest undergrowth
          if (r < 0.02) data[idx(lx, gy + 1, lz)] = B.FLOWER_R;
          else if (r < 0.04) data[idx(lx, gy + 1, lz)] = B.FLOWER_Y;
          else if (r < 0.15) data[idx(lx, gy + 1, lz)] = B.TALLGRASS;
        } else {
          if (r < 0.008) data[idx(lx, gy + 1, lz)] = B.FLOWER_R;
          else if (r < 0.016) data[idx(lx, gy + 1, lz)] = B.FLOWER_Y;
          else if (r < 0.06) data[idx(lx, gy + 1, lz)] = B.TALLGRASS;
        }
      }
    }
    // desert cacti: scattered 1-3 high spikes on open sand
    for (let lx = 0; lx < CHUNK; lx++) {
      for (let lz = 0; lz < CHUNK; lz++) {
        const wx = cx * CHUNK + lx, wz = cz * CHUNK + lz;
        if (inM1000Region(wx, wz)) continue; // the mega-flat stays bare
        if (biomeAt(wx, wz) !== 4) continue;
        const gy = terrainHeight(wx, wz);
        if (gy <= SEA + 1 || gy > 100) continue;
        if (data[idx(lx, gy, lz)] !== B.SAND) continue;
        if (data[idx(lx, gy + 1, lz)] !== B.AIR) continue;
        if (hash2i(wx + ox, wz + oz, 303) >= 0.012) continue;
        const ch = 1 + Math.floor(hash2i(wx + ox, wz + oz, 304) * 3);
        for (let i = 1; i <= ch; i++) this._setLocal(data, cx, cz, wx, gy + i, wz, B.CACTUS, false);
      }
    }
    // rare surface lava pools: a flat patch of natural ground gets a small
    // still lava disc (deterministic per chunk; cleared flowers, builds win
    // later since diffs apply after)
    if (hash2i(cx * 3 + 11, cz * 3 + 7, 911) < 0.07) {
      const clx = 3 + Math.floor(hash2i(cx, cz, 912) * 10);
      const clz = 3 + Math.floor(hash2i(cx, cz, 913) * 10);
      const cwx = cx * CHUNK + clx, cwz = cz * CHUNK + clz;
      if (inM1000Region(cwx, cwz) || (arena && inDigRegion(cwx, cwz))) { /* the mega-flat stays clean and the tube keeps its own floors — no lava pools inside */ }
      else {
      const ch = terrainHeight(cwx, cwz);
      if (ch > SEA + 1 && ch < 100) {
        let flat = true;
        for (let ax = -1; ax <= 1 && flat; ax++) {
          for (let az = -1; az <= 1 && flat; az++) {
            if (terrainHeight(cwx + ax, cwz + az) !== ch) { flat = false; break; }
            const top = data[idx(clx + ax, ch, clz + az)];
            if (top !== B.GRASS && top !== B.DIRT && top !== B.SAND && top !== B.STONE && top !== B.SNOW) flat = false;
          }
        }
        if (flat) {
          for (const [ax, az] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
            data[idx(clx + ax, ch, clz + az)] = B.LAVA;
            data[idx(clx + ax, ch + 1, clz + az)] = B.AIR;
          }
        }
      }
      }
    }
    // farm ponds: small spring-fed pools on the flat plains (deterministic per
    // chunk) — 3-deep bowls (sand floor, water to the brim) so fish spawn in
    // them; structures + diffs stamp over them later
    if (hash2i(cx * 3 + 5, cz * 3 + 3, 917) < 0.07) {
      const plx = 3 + Math.floor(hash2i(cx, cz, 918) * 10);
      const plz = 3 + Math.floor(hash2i(cx, cz, 919) * 10);
      const pwx = cx * CHUNK + plx, pwz = cz * CHUNK + plz;
      if (!isArenaSeed() && !isZooSeed() && !inM1000Region(pwx, pwz)) {
      const ph = terrainHeight(pwx, pwz);
      if (ph > SEA + 1 && ph < 100) {
        let pflat = true;
        for (let ax = -3; ax <= 3 && pflat; ax++) {
          for (let az = -3; az <= 3 && pflat; az++) {
            if (Math.hypot(ax, az) > 3) continue;
            if (terrainHeight(pwx + ax, pwz + az) !== ph) { pflat = false; break; }
          }
        }
        if (pflat) {
          for (let ax = -3; ax <= 3; ax++) {
            for (let az = -3; az <= 3; az++) {
              const d = Math.hypot(ax, az);
              if (d > 3) continue;
              const wx = pwx + ax, wz = pwz + az;
              if (d <= 2) {
                this._setLocal(data, cx, cz, wx, ph - 3, wz, B.SAND, true);
                for (let y = ph - 2; y <= ph; y++) this._setLocal(data, cx, cz, wx, y, wz, B.WATER, true);
              } else {
                this._setLocal(data, cx, cz, wx, ph, wz, B.SAND, true); // sandy shore ring
              }
            }
          }
        }
      }
      }
    }
    // stamp wiki-style structures (deterministic per seed; diffs apply after
    // so player edits and the castle/cloud always win over natural terrain)
    stampStructures(data, cx, cz);
    // the survive shop hut (arena seed only — a no-op anywhere else)
    if (arena) stampArenaShop(data, cx, cz);
    // apply saved diffs for this chunk only (per-chunk index — never scans the whole log)
    const cd = this.chunkDiffs.get(this.key(cx, cz));
    if (cd) for (const [i, v] of cd) data[i] = v;
    return data;
  }

  _colHasWater(wx, wz, data, cx, cz) {
    // tree spots on sand near water: skip if any water nearby at surface — approximate via terrain
    return terrainHeight(wx, wz) <= SEA + 1;
  }
  _setLocal(data, cx, cz, wx, y, wz, id, overwrite) {
    const lx = wx - cx * CHUNK, lz = wz - cz * CHUNK;
    if (lx < 0 || lx >= CHUNK || lz < 0 || lz >= CHUNK) return;
    if (y < 1 || y >= WORLD_H) return;
    const i = (y * CHUNK + lz) * CHUNK + lx;
    if (overwrite || data[i] === B.AIR) data[i] = id;
  }

  getBlock(x, y, z) {
    x = Math.floor(x); y = Math.floor(y); z = Math.floor(z);
    if (y < 0) return B.BEDROCK;
    if (y >= WORLD_H) return B.AIR;
    const dk = x + "," + y + "," + z;
    const d = this.diffs.get(dk);
    if (d !== undefined) return d;
    const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
    const c = this.getChunk(cx, cz);
    const lx = x - cx * CHUNK, lz = z - cz * CHUNK;
    return c[(y * CHUNK + lz) * CHUNK + lx];
  }

  setBlock(x, y, z, id, record = true) {
    x = Math.floor(x); y = Math.floor(y); z = Math.floor(z);
    if (y < 0 || y >= WORLD_H) return false;
    const cx0 = Math.floor(x / CHUNK), cz0 = Math.floor(z / CHUNK);
    const lx0 = x - cx0 * CHUNK, lz0 = z - cz0 * CHUNK;
    const old = this.getBlock(x, y, z);
    if (old === id) return false;
    if (record) {
      this.diffs.set(x + "," + y + "," + z, id);
      // keep the per-chunk index in sync (genChunk reads this, not the whole log)
      const ck = this.key(cx0, cz0);
      let m = this.chunkDiffs.get(ck);
      if (!m) { m = new Map(); this.chunkDiffs.set(ck, m); }
      m.set((y * CHUNK + lz0) * CHUNK + lx0, id);
    } else {
      const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
      const c = this.getChunk(cx, cz);
      c[(y * CHUNK + (z - cz * CHUNK)) * CHUNK + (x - cx * CHUNK)] = id;
    }
    // sync live chunk arrays
    const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
    const c = this.chunks.get(this.key(cx, cz));
    if (c) c[(y * CHUNK + (z - cz * CHUNK)) * CHUNK + (x - cx * CHUNK)] = id;
    // mark dirty incl. neighbors on border
    this.dirtyChunks.add(this.key(cx, cz));
    const lx = x - cx * CHUNK, lz = z - cz * CHUNK;
    if (lx === 0) this.dirtyChunks.add(this.key(cx - 1, cz));
    if (lx === CHUNK - 1) this.dirtyChunks.add(this.key(cx + 1, cz));
    if (lz === 0) this.dirtyChunks.add(this.key(cx, cz - 1));
    if (lz === CHUNK - 1) this.dirtyChunks.add(this.key(cx, cz + 1));
    return true;
  }

  loadDiffs(obj) {
    if (!obj) return;
    this.diffs.clear(); // replace (new worlds / saves), never merge — stale builds must not haunt fresh terrain
    this.chunkDiffs.clear();
    for (const k of Object.keys(obj)) {
      const v = obj[k];
      this.diffs.set(k, v);
      // rebuild the per-chunk index (parsed once here, not once per generated chunk)
      const [x, y, z] = k.split(",").map(Number);
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) continue;
      if (y < 0 || y >= WORLD_H) continue;
      const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
      const ck = this.key(cx, cz);
      let m = this.chunkDiffs.get(ck);
      if (!m) { m = new Map(); this.chunkDiffs.set(ck, m); }
      m.set((y * CHUNK + (z - cz * CHUNK)) * CHUNK + (x - cx * CHUNK), v);
    }
    this.chunks.clear();
    this.dirtyChunks.clear();
  }
  exportDiffs() {
    const o = {};
    for (const [k, v] of this.diffs) o[k] = v;
    return o;
  }
}

// --- generated structures (minecraft.wiki/w/Structure) ---
// Grid-anchored like MC: each kind divides the world into cells with at most
// one candidate origin per cell (hash-gated, deterministic per seed). Fit +
// stamp read ONLY terrainHeight + hashes, so locate/discovery reproduce
// genChunk exactly. Stamps run before diffs, so player edits always win.
// Loot is physical (gold/diamond/iron blocks to mine + usable furniture) —
// there are no chest/spawner/rail/redstone systems to build on yet, and no
// Nether/End dimensions, so those wiki structures are skipped (see README).
function structSet(data, cx, cz, wx, y, wz, id, ov = true) {
  const lx = wx - cx * CHUNK, lz = wz - cz * CHUNK;
  if (lx < 0 || lx >= CHUNK || lz < 0 || lz >= CHUNK) return;
  if (y < 1 || y >= WORLD_H) return;
  const i = (y * CHUNK + lz) * CHUNK + lx;
  if (ov || data[i] === B.AIR) data[i] = id;
}
// biome codes: 0 ocean, 1 beach, 2 snow, 3 plains grass, 4 desert, 5 forest.
// Snow caps the peaks and beaches ring the sea; deserts and forests are
// large inland climate patches from low-frequency noise (deterministic per
// seed). Sandy = beach or desert (wells/pyramids/treasure), green = plains
// or forest (temples/towers/hamlets).
function desertAt(x, z) {
  const [ox, oz] = seedOff();
  return fbm2((x + ox) * 0.004 + 1000, (z + oz) * 0.004 - 1000, 3);
}
function forestAt(x, z) {
  const [ox, oz] = seedOff();
  return fbm2((x + ox) * 0.004 - 2000, (z + oz) * 0.004 + 2000, 3);
}
export function biomeAt(x, z) {
  const h = terrainHeight(x, z);
  if (h < SEA) return 0;
  if (h >= 102) return 2;
  if (h <= SEA + 1) return 1;
  if (desertAt(x, z) > 0.70) return 4;
  if (forestAt(x, z) > 0.66) return 5;
  return 3;
}
export function biomeName(b) {
  return ["Ocean", "Beach", "Snow", "Plains", "Desert", "Forest"][b] || "?";
}
// biomas elegibles en el menú (código -> nombre en español + emoji)
export const BIOME_OPTIONS = [
  { code: 3, name: "Llanura", icon: "🌾", desc: "pradera clásica con árboles y flores" },
  { code: 5, name: "Bosque", icon: "🌲", desc: "bosque espeso: madera sin fin" },
  { code: 4, name: "Desierto", icon: "🏜", desc: "arena, cactus, pozos y pirámides" },
  { code: 1, name: "Playa", icon: "🏖", desc: "orilla del mar: agua y pesca cerca" },
];
// busca en anillos cuadrados crecientes la primera columna del bioma pedido
// sobre el nivel del mar (biomeAt es ruido puro: barato, sin mundo instanciado).
// Sin tronco justo en los pies. Devuelve {x, y, z} o null si no hay en 3000 bloques.
export function findBiomeSpawn(code, fromX = 8, fromZ = 20) {
  const tryCol = (x, z) => {
    if (code === 1) {
      // la playa no existe como bioma en el mapa llano (el mar linda directo
      // con la hierba): orilla = columna seca con mar a la vista (a ≤10).
      const h = terrainHeight(x, z);
      if (h <= SEA || treeAt(x, z)) return null;
      const W = 10, D = 7;
      if (biomeAt(x - W, z) !== 0 && biomeAt(x + W, z) !== 0 &&
          biomeAt(x, z - W) !== 0 && biomeAt(x, z + W) !== 0 &&
          biomeAt(x - D, z - D) !== 0 && biomeAt(x + D, z - D) !== 0 &&
          biomeAt(x - D, z + D) !== 0 && biomeAt(x + D, z + D) !== 0) return null;
      // claro abierto: sin árboles en ±9, columna a columna (que se vea el agua al aparecer)
      for (let ax = x - 9; ax <= x + 9; ax++)
        for (let az = z - 9; az <= z + 9; az++)
          if (treeAt(ax, az)) return null;
      return { x, y: h + 2, z };
    }
    const h = terrainHeight(x, z);
    if (h <= SEA) return null; // nada de aparecer bajo el agua
    if (biomeAt(x, z) !== code) return null;
    if (treeAt(x, z)) return null; // sin tronco justo en los pies
    // interior del bioma, no el borde: % de columnas iguales en ±28
    const R = 28, st = 4;
    let same = 0, n = 0;
    for (let ax = x - R; ax <= x + R; ax += st)
      for (let az = z - R; az <= z + R; az += st) {
        n++;
        if (biomeAt(ax, az) === code) same++;
      }
    if (same / n < 0.6) return null;
    return { x, y: h + 2, z };
  };
  const hit0 = tryCol(fromX, fromZ);
  if (hit0) return hit0;
  for (let r = 24; r <= 3000; r += r < 240 ? 24 : 48) {
    const st = r < 240 ? 6 : 12;
    for (let dx = -r; dx <= r; dx += st) {
      const a = tryCol(fromX + dx, fromZ - r) || tryCol(fromX + dx, fromZ + r);
      if (a) return a;
    }
    for (let dz = -r + st; dz <= r - st; dz += st) {
      const b = tryCol(fromX - r, fromZ + dz) || tryCol(fromX + r, fromZ + dz);
      if (b) return b;
    }
  }
  return null;
}
const SANDY = (b) => b === 1 || b === 4; // beach sand or desert
const GREEN = (b) => b === 3 || b === 5; // plains grass or forest
// flatness of an ox..ox+w rect; null when it varies more than maxD
function structFlat(ox, oz, w, d, maxD) {
  let mn = Infinity, mx = -Infinity;
  for (let x = ox; x < ox + w; x++) {
    for (let z = oz; z < oz + d; z++) {
      const h = terrainHeight(x, z);
      if (h < mn) mn = h;
      if (h > mx) mx = h;
      if (mx - mn > maxD) return null;
    }
  }
  return { mn, mx };
}
// prep a land footprint: foundation fill up to baseY, clear air above
function structPrep(data, cx, cz, ox, oz, w, d, baseY, clearH, fill = B.SAND) {
  for (let x = ox; x < ox + w; x++) {
    for (let z = oz; z < oz + d; z++) {
      const h = terrainHeight(x, z);
      for (let y = h; y < baseY; y++) structSet(data, cx, cz, x, y, z, fill);
      const top = Math.max(h, baseY);
      for (let y = top + 1; y <= baseY + clearH; y++) structSet(data, cx, cz, x, y, z, B.AIR);
    }
  }
}
function structOrigin(K, ccx, ccz) {
  if (hash2i(ccx * 7 + K.s, ccz * 13 - K.s, K.s) >= K.dens) return null;
  return {
    ox: ccx * K.cell + Math.floor(hash2i(ccx, ccz, K.s + 1) * K.cell),
    oz: ccz * K.cell + Math.floor(hash2i(ccx, ccz, K.s + 2) * K.cell),
  };
}
const structFitCache = new Map(); // "key:ccx,ccz" -> fit info or null
function structFit(S, ccx, ccz) {
  const ck = S.K.key + ":" + ccx + "," + ccz;
  if (structFitCache.has(ck)) return structFitCache.get(ck);
  const o = structOrigin(S.K, ccx, ccz);
  const info = o ? S.fit(o.ox, o.oz) : null;
  if (structFitCache.size > 6000) structFitCache.clear();
  structFitCache.set(ck, info);
  return info;
}
// the arena shop: NO hut anymore (user spec) — open shop grounds at the
// spawn center. The shop itself is the wooden chest mesh (src/models/shop-chest.glb);
// walls/roof/roof-lava are gone, the pad-rim lava ring stays (arena edge).
// No torches on purpose — torchlight is a safe pocket, and the shop must
// not become a bunker to camp the waves in.
function stampArenaShop(data, cx, cz) {
  // pad-rim lava ring (r + 2 cells each way) — chunk gate computed from PLANET_PAD_R so wider pads keep stamping their rim
  const _rr = PLANET_PAD_R + 2;
  if ((cx + 1) * CHUNK <= ARENA_CX - _rr || cx * CHUNK > ARENA_CX + _rr || (cz + 1) * CHUNK <= ARENA_CZ - _rr || cz * CHUNK > ARENA_CZ + _rr) return;
  const F = ARENA_FLOOR;
  const set = (x, y, z, id) => {
    const lx = x - cx * CHUNK, lz = z - cz * CHUNK;
    if (lx < 0 || lx >= CHUNK || lz < 0 || lz >= CHUNK || y < 1 || y >= WORLD_H) return;
    data[(y * CHUNK + lz) * CHUNK + lx] = id;
  };
  // (hut walls/roof/roof-lava removed — open ground; the shop chest mesh marks the heart)
  for (let x = ARENA_CX - PLANET_PAD_R - 2; x <= ARENA_CX + PLANET_PAD_R + 2; x++) { // pad-rim ring: 10-high LAVA wall F+1..F+11 on the two outermost pad cells — the edge of the bedrock
    for (let z = ARENA_CZ - PLANET_PAD_R - 2; z <= ARENA_CZ + PLANET_PAD_R + 2; z++) {
      const dx = (x + 0.5) - ARENA_CX, dz = (z + 0.5) - ARENA_CZ;
      const d = Math.hypot(dx, dz);
      if (d > PLANET_PAD_R || d <= PLANET_PAD_R - 2) continue;
      for (let y = F + 1; y <= ARENA_FLOOR + 10; y++) set(x, y, z, B.LAVA);
      set(x, PAD_WALL_LAVA_Y, z, B.LAVA); // crown
    }
  }
  // hut interior stays empty: the shop is the wooden chest mesh (src/models/shop-chest.glb) at the old counter spot — no blocks inside
}
function stampStructures(data, cx, cz) {
  if (isArenaSeed() || isZooSeed()) return; // the arena and zoo stay bare: floor, hut/shop and pens only
  if (!STRUCTURES_ON) return;
  const x0 = cx * CHUNK, z0 = cz * CHUNK;
  if (!(x0 + 15 < SV_M1000_CX || x0 >= SV_M1000_CX + SV_M1000_SIZE || z0 + 15 < SV_M1000_CZ || z0 >= SV_M1000_CZ + SV_M1000_SIZE)) return; // the mega-flat stays clean: no temples/towers/wells on the build plate
  for (const S of STRUCT_DEFS) {
    const K = S.K;
    const ccx0 = Math.floor((x0 - K.fx) / K.cell), ccx1 = Math.floor((x0 + 15 + K.fx) / K.cell);
    const ccz0 = Math.floor((z0 - K.fz) / K.cell), ccz1 = Math.floor((z0 + 15 + K.fz) / K.cell);
    for (let ccx = ccx0; ccx <= ccx1; ccx++) {
      for (let ccz = ccz0; ccz <= ccz1; ccz++) {
        const info = structFit(S, ccx, ccz);
        if (info) S.stamp(data, cx, cz, info);
      }
    }
  }
}
// what structure (if any) covers world column (x,z)? for the discovery toast
export function structureAt(x, z) {
  if (!STRUCTURES_ON) return null;
  if (inM1000Region(x, z)) return null; // the mega-flat holds no structures (no discovery toasts on the build plate)
  x = Math.floor(x); z = Math.floor(z);
  for (const S of STRUCT_DEFS) {
    const K = S.K;
    const c0x = Math.floor(x / K.cell), c0z = Math.floor(z / K.cell);
    for (let ccx = c0x - 1; ccx <= c0x; ccx++) {
      for (let ccz = c0z - 1; ccz <= c0z; ccz++) {
        const o = structOrigin(K, ccx, ccz);
        if (!o) continue;
        if (o.ox > x + 1 || o.ox + K.fx < x - 1 || o.oz > z + 1 || o.oz + K.fz < z - 1) continue;
        const info = structFit(S, ccx, ccz);
        if (info && x >= info.ox - 1 && x <= info.ox + info.w + 1 &&
            z >= info.oz - 1 && z <= info.oz + info.d + 1) {
          return { key: K.key, name: K.name, icon: K.icon, ox: info.ox, oz: info.oz };
        }
      }
    }
  }
  return null;
}
// wiki /locate: nearest structure of a kind within maxR blocks of (x,z)
export function locateStructure(key, x, z, maxR = 6000) {
  const S = STRUCT_DEFS.find((q) => q.K.key === key);
  if (!S || !STRUCTURES_ON) return null;
  const K = S.K, ccx0 = Math.floor(x / K.cell), ccz0 = Math.floor(z / K.cell);
  const rings = Math.max(1, Math.ceil(maxR / K.cell));
  for (let r = 0; r <= rings; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const info = structFit(S, ccx0 + dx, ccz0 + dz);
        if (!info) continue;
        const sx = info.ox + info.w / 2, sz = info.oz + info.d / 2;
        return { key: K.key, name: K.name, icon: K.icon, x: sx, z: sz, y: terrainHeight(Math.round(sx), Math.round(sz)) };
      }
    }
  }
  return null;
}
export function structureKinds() {
  return STRUCT_DEFS.map((S) => ({ key: S.K.key, name: S.K.name, icon: S.K.icon }));
}
function hamHouse(data, cx, cz, hx, hz, w, d, baseY, salt) {
  // log-frame house: plank floor + walls, log corners + stepped log roof,
  // plank door, glass windows, furnished with bed + furnace + table + torch.
  // an iron block hides in the floor under the furnace.
  for (let x = hx; x < hx + w; x++) {
    for (let z = hz; z < hz + d; z++) {
      const h = terrainHeight(x, z);
      for (let y = h; y < baseY; y++) structSet(data, cx, cz, x, y, z, B.DIRT);
      for (let y = Math.max(h, baseY) + 1; y <= baseY + 6; y++) structSet(data, cx, cz, x, y, z, B.AIR);
      structSet(data, cx, cz, x, baseY, z, B.PLANKS);
    }
  }
  const dx0 = hx + (w >> 1); // south doorway
  for (let y = baseY + 1; y <= baseY + 2; y++) {
    for (let x = hx; x < hx + w; x++) {
      for (let z = hz; z < hz + d; z++) {
        const edge = x === hx || x === hx + w - 1 || z === hz || z === hz + d - 1;
        if (!edge) continue;
        if (z === hz + d - 1 && x === dx0) continue; // doorway
        const corner = (x === hx || x === hx + w - 1) && (z === hz || z === hz + d - 1);
        let id = corner ? B.LOG : B.PLANKS;
        if (!corner && y === baseY + 2 && hash3(x, y, z + salt) < 0.3) id = B.GLASS; // windows
        structSet(data, cx, cz, x, y, z, id);
      }
    }
  }
  structSet(data, cx, cz, dx0, baseY + 1, hz + d - 1, B.DOOR);
  structSet(data, cx, cz, dx0, baseY + 2, hz + d - 1, B.DOOR_TOP);
  for (let x = hx; x < hx + w; x++) {
    for (let z = hz; z < hz + d; z++) structSet(data, cx, cz, x, baseY + 3, z, B.LOG);
  }
  for (let x = hx + 1; x < hx + w - 1; x++) {
    for (let z = hz + 1; z < hz + d - 1; z++) structSet(data, cx, cz, x, baseY + 4, z, B.LOG);
  }
  const fx = hx + w - 2, fz = hz + 1; // furnace corner (+ hidden iron below)
  structSet(data, cx, cz, fx, baseY, fz, B.IRON_BLOCK);
  structSet(data, cx, cz, fx, baseY + 1, fz, B.FURNACE);
  structSet(data, cx, cz, hx + 1, baseY + 1, hz + d - 2, B.CRAFT);
  structSet(data, cx, cz, hx + 1, baseY + 1, hz + 1, B.BED_FOOT);
  structSet(data, cx, cz, hx + 1, baseY + 1, hz + 2, B.BED_HEAD);
  structSet(data, cx, cz, hx + (w >> 1), baseY + 1, hz + (d >> 1), B.TORCH);
}
const STRUCT_DEFS = [
  { K: { key: "well", name: "Pozo del desierto", icon: "💧", cell: 96, dens: 0.10, s: 101, fx: 5, fz: 5 },
    fit(ox, oz) {
      const f = structFlat(ox, oz, 5, 5, 2);
      if (!f) return null;
      if (!SANDY(biomeAt(ox + 2, oz + 2)) || !SANDY(biomeAt(ox, oz)) || !SANDY(biomeAt(ox + 4, oz + 4))) return null;
      return { ox, oz, w: 5, d: 5, baseY: f.mx };
    },
    stamp(data, cx, cz, info) {
      const { ox, oz, baseY } = info;
      structPrep(data, cx, cz, ox, oz, 5, 5, baseY, 4);
      for (let x = ox; x < ox + 5; x++) {
        for (let z = oz; z < oz + 5; z++) structSet(data, cx, cz, x, baseY, z, B.SAND);
      }
      structSet(data, cx, cz, ox + 2, baseY, oz + 2, B.WATER); // the water hole
      for (const [px, pz] of [[0, 0], [4, 0], [0, 4], [4, 4]]) {
        structSet(data, cx, cz, ox + px, baseY + 1, oz + pz, B.BRICK);
        structSet(data, cx, cz, ox + px, baseY + 2, oz + pz, B.BRICK);
      }
      for (let x = ox + 1; x <= ox + 3; x++) {
        for (let z = oz + 1; z <= oz + 3; z++) structSet(data, cx, cz, x, baseY + 3, z, B.SAND);
      }
    } },
  { K: { key: "treasure", name: "Tesoro enterrado", icon: "💰", cell: 64, dens: 0.06, s: 203, fx: 3, fz: 3 },
    fit(ox, oz) {
      if (!SANDY(biomeAt(ox + 1, oz + 1))) return null;
      const h = terrainHeight(ox + 1, oz + 1);
      return { ox, oz, w: 3, d: 3, bx: ox + 1, bz: oz + 1, by: h - 3 };
    },
    stamp(data, cx, cz, info) {
      structSet(data, cx, cz, info.bx, info.by, info.bz, B.GOLD_BLOCK);
      if (hash2i(info.bx, info.bz, 204) < 0.5) structSet(data, cx, cz, info.bx + 1, info.by, info.bz, B.IRON_BLOCK);
    } },
  { K: { key: "pyramid", name: "Pirámide del desierto", icon: "🏜", cell: 512, dens: 0.30, s: 305, fx: 21, fz: 21 },
    fit(ox, oz) {
      const f = structFlat(ox, oz, 21, 21, 2);
      if (!f) return null;
      if (!SANDY(biomeAt(ox + 10, oz + 10))) return null;
      return { ox, oz, w: 21, d: 21, baseY: f.mx };
    },
    stamp(data, cx, cz, info) {
      const { ox, oz, baseY } = info;
      structPrep(data, cx, cz, ox, oz, 21, 21, baseY, 9);
      for (let L = 0; L < 7; L++) {
        const ins = Math.floor(L * 1.5), y = baseY + 1 + L;
        for (let x = ox + ins; x < ox + 21 - ins; x++) {
          for (let z = oz + ins; z < oz + 21 - ins; z++) {
            const edge = x === ox + ins || x === ox + 20 - ins || z === oz + ins || z === oz + 20 - ins;
            structSet(data, cx, cz, x, y, z, edge ? B.BRICK : B.SAND);
          }
        }
      }
      // buried treasure room: brick floor, cobble walls, gold + TNT trap
      const rx = ox + 8, rz = oz + 8;
      for (let x = rx; x < rx + 5; x++) {
        for (let z = rz; z < rz + 5; z++) {
          for (let y = baseY - 3; y <= baseY - 1; y++) {
            const edge = x === rx || x === rx + 4 || z === rz || z === rz + 4 || y === baseY - 3;
            structSet(data, cx, cz, x, y, z, edge ? (y === baseY - 3 ? B.BRICK : B.COBBLE) : B.AIR);
          }
        }
      }
      structSet(data, cx, cz, ox + 10, baseY - 2, oz + 10, B.GOLD_BLOCK);
      for (const [ax, az] of [[9, 10], [11, 10], [10, 9], [10, 11]])
        structSet(data, cx, cz, ox + ax, baseY - 3, oz + az, B.TNT); // trapped floor
      structSet(data, cx, cz, ox + 10, baseY - 4, oz + 10, B.TNT);
    } },
  { K: { key: "temple", name: "Templo de la jungla", icon: "🛕", cell: 448, dens: 0.30, s: 407, fx: 13, fz: 13 },
    fit(ox, oz) {
      const f = structFlat(ox, oz, 13, 13, 2);
      if (!f) return null;
      if (!GREEN(biomeAt(ox + 6, oz + 6))) return null;
      return { ox, oz, w: 13, d: 13, baseY: f.mx };
    },
    stamp(data, cx, cz, info) {
      const { ox, oz, baseY } = info;
      structPrep(data, cx, cz, ox, oz, 13, 13, baseY, 7, B.DIRT);
      const tiers = [[0, 13, 1], [2, 9, 2], [4, 5, 3]];
      for (const [ins, size, hh] of tiers) {
        for (let x = ox + ins; x < ox + ins + size; x++) {
          for (let z = oz + ins; z < oz + ins + size; z++)
            structSet(data, cx, cz, x, baseY + hh, z, hash3(x, baseY + hh, z) < 0.12 ? B.MOSSY : B.COBBLE);
        }
      }
      // top shrine: cobble walls, doorway south, cobble cap
      for (let y = baseY + 4; y <= baseY + 5; y++) {
        for (let x = ox + 4; x <= ox + 8; x++) {
          for (let z = oz + 4; z <= oz + 8; z++) {
            const edge = x === ox + 4 || x === ox + 8 || z === oz + 4 || z === oz + 8;
            if (!edge) continue;
            if (z === oz + 8 && x === ox + 6) continue; // doorway
            structSet(data, cx, cz, x, y, z, hash3(x, y, z) < 0.15 ? B.MOSSY : B.COBBLE);
          }
        }
      }
      for (let x = ox + 4; x <= ox + 8; x++) {
        for (let z = oz + 4; z <= oz + 8; z++) structSet(data, cx, cz, x, baseY + 6, z, B.COBBLE);
      }
      structSet(data, cx, cz, ox + 6, baseY + 4, oz + 6, B.GOLD_BLOCK); // visible offering
      structSet(data, cx, cz, ox + 6, baseY + 2, oz + 6, B.DIAM_BLOCK); // buried under the floor
    } },
  { K: { key: "igloo", name: "Igloo", icon: "🧊", cell: 128, dens: 0.30, s: 509, fx: 7, fz: 7 },
    fit(ox, oz) {
      const f = structFlat(ox, oz, 7, 7, 2);
      if (!f) return null;
      if (biomeAt(ox + 3, oz + 3) !== 2) return null;
      return { ox, oz, w: 7, d: 7, baseY: f.mx };
    },
    stamp(data, cx, cz, info) {
      const { ox, oz, baseY } = info;
      structPrep(data, cx, cz, ox, oz, 7, 7, baseY, 5);
      for (let x = ox; x < ox + 7; x++) {
        for (let z = oz; z < oz + 7; z++) structSet(data, cx, cz, x, baseY, z, B.SNOW);
      }
      for (let y = baseY + 1; y <= baseY + 2; y++) {
        for (let x = ox; x < ox + 7; x++) {
          for (let z = oz; z < oz + 7; z++) {
            const edge = x === ox || x === ox + 6 || z === oz || z === oz + 6;
            if (!edge) continue;
            if (z === oz + 6 && x === ox + 3) continue; // doorway
            let id = B.SNOW;
            if ((z === oz && x === ox + 3 && y === baseY + 1) || (x === ox + 6 && z === oz + 3 && y === baseY + 2)) id = B.GLASS;
            structSet(data, cx, cz, x, y, z, id);
          }
        }
      }
      for (let x = ox + 1; x <= ox + 5; x++) {
        for (let z = oz + 1; z <= oz + 5; z++) structSet(data, cx, cz, x, baseY + 3, z, B.SNOW);
      }
      for (let x = ox + 2; x <= ox + 4; x++) {
        for (let z = oz + 2; z <= oz + 4; z++) structSet(data, cx, cz, x, baseY + 4, z, B.SNOW);
      }
      structSet(data, cx, cz, ox + 2, baseY + 1, oz + 3, B.BED_FOOT);
      structSet(data, cx, cz, ox + 2, baseY + 1, oz + 4, B.BED_HEAD);
      structSet(data, cx, cz, ox + 4, baseY + 1, oz + 4, B.TORCH);
    } },
  { K: { key: "tower", name: "Watchtower", icon: "🗼", cell: 384, dens: 0.28, s: 611, fx: 11, fz: 11 },
    fit(ox, oz) {
      const f = structFlat(ox, oz, 11, 11, 3);
      if (!f) return null;
      if (!GREEN(biomeAt(ox + 2, oz + 2))) return null;
      return { ox, oz, w: 11, d: 11, baseY: f.mx };
    },
    stamp(data, cx, cz, info) {
      const { ox, oz, baseY } = info;
      structPrep(data, cx, cz, ox, oz, 11, 11, baseY, 11, B.DIRT);
      for (let x = ox; x < ox + 5; x++) {
        for (let z = oz; z < oz + 5; z++) structSet(data, cx, cz, x, baseY, z, B.COBBLE);
      }
      for (let y = baseY + 1; y <= baseY + 9; y++) {
        for (let x = ox; x < ox + 5; x++) {
          for (let z = oz; z < oz + 5; z++) {
            const corner = (x === ox || x === ox + 4) && (z === oz || z === oz + 4);
            const edge = x === ox || x === ox + 4 || z === oz || z === oz + 4;
            if (!edge) continue;
            if (z === oz + 4 && x === ox + 2 && y <= baseY + 3) continue; // doorway
            structSet(data, cx, cz, x, y, z, corner ? B.LOG : B.COBBLE);
          }
        }
      }
      for (let x = ox; x < ox + 5; x++) {
        for (let z = oz; z < oz + 5; z++) {
          structSet(data, cx, cz, x, baseY + 5, z, B.PLANKS);
          structSet(data, cx, cz, x, baseY + 9, z, B.PLANKS);
        }
      }
      structSet(data, cx, cz, ox + 2, baseY + 10, oz + 2, B.GOLD_BLOCK); // lookout loot
      structSet(data, cx, cz, ox, baseY + 10, oz, B.TORCH);
      structSet(data, cx, cz, ox + 4, baseY + 10, oz + 4, B.TORCH);
      // holding cage beside the tower
      for (let x = ox + 6; x <= ox + 8; x++) {
        for (let z = oz + 1; z <= oz + 3; z++) structSet(data, cx, cz, x, baseY, z, B.PLANKS);
      }
      for (const [px, pz] of [[6, 1], [8, 1], [6, 3], [8, 3]]) {
        structSet(data, cx, cz, ox + px, baseY + 1, oz + pz, B.LOG);
        structSet(data, cx, cz, ox + px, baseY + 2, oz + pz, B.LOG);
      }
      for (let x = ox + 6; x <= ox + 8; x++) {
        for (let z = oz + 1; z <= oz + 3; z++) structSet(data, cx, cz, x, baseY + 3, z, B.LOG);
      }
    } },
  { K: { key: "hamlet", name: "Hamlet", icon: "🏘", cell: 768, dens: 0.30, s: 713, fx: 41, fz: 41 },
    fit(ox, oz) {
      const f = structFlat(ox, oz, 41, 41, 3);
      if (!f) return null;
      if (!GREEN(biomeAt(ox + 20, oz + 20))) return null;
      return { ox, oz, w: 41, d: 41, baseY: f.mx };
    },
    stamp(data, cx, cz, info) {
      const { ox, oz, baseY } = info;
      structPrep(data, cx, cz, ox, oz, 41, 41, baseY, 6, B.DIRT);
      hamHouse(data, cx, cz, ox + 2, oz + 2, 7, 5, baseY, 1);
      hamHouse(data, cx, cz, ox + 24, oz + 4, 6, 5, baseY, 2);
      hamHouse(data, cx, cz, ox + 12, oz + 24, 5, 5, baseY, 3);
      // farm: dirt soil, water ditch, tall-grass crops, torch corners
      for (let x = ox + 26; x <= ox + 31; x++) {
        for (let z = oz + 26; z <= oz + 31; z++) structSet(data, cx, cz, x, baseY, z, B.DIRT);
      }
      structSet(data, cx, cz, ox + 28, baseY, oz + 28, B.WATER);
      structSet(data, cx, cz, ox + 29, baseY, oz + 28, B.WATER);
      for (let x = ox + 26; x <= ox + 31; x++) {
        for (let z = oz + 26; z <= oz + 31; z++) {
          if ((x + z) % 2 === 0 && hash3(x, baseY, z) < 0.7 &&
              !(x >= ox + 28 && x <= ox + 29 && z === oz + 28))
            structSet(data, cx, cz, x, baseY + 1, z, B.TALLGRASS);
        }
      }
      // sand paths linking houses + farm
      for (let x = ox + 5; x <= ox + 27; x++) structSet(data, cx, cz, x, baseY, oz + 12, B.SAND);
      for (let z = oz + 12; z <= oz + 26; z++) structSet(data, cx, cz, ox + 27, baseY, z, B.SAND);
      // lamp posts along the path
      for (const [lx, lz] of [[10, 12], [20, 12], [27, 18]]) {
        structSet(data, cx, cz, ox + lx, baseY + 1, oz + lz, B.LOG);
        structSet(data, cx, cz, ox + lx, baseY + 2, oz + lz, B.LOG);
        structSet(data, cx, cz, ox + lx, baseY + 3, oz + lz, B.TORCH);
      }
      // meadow tufts reclaim the dirt clearing (houses have plank floors,
      // paths are sand and the farm is excluded — only bare dirt sprouts)
      for (let x = ox; x < ox + 41; x++) {
        for (let z = oz; z < oz + 41; z++) {
          if (x >= ox + 26 && x <= ox + 31 && z >= oz + 26 && z <= oz + 31) continue;
          if (hash3(x, baseY, z + 77) >= 0.15) continue;
          const lx = x - cx * CHUNK, lz = z - cz * CHUNK;
          if (lx < 0 || lx >= CHUNK || lz < 0 || lz >= CHUNK) continue;
          const bi = (baseY * CHUNK + lz) * CHUNK + lx;
          const ai = ((baseY + 1) * CHUNK + lz) * CHUNK + lx;
          if (data[bi] === B.DIRT && data[ai] === B.AIR)
            data[ai] = hash3(x, baseY + 1, z) < 0.12 ? B.FLOWER_Y : B.TALLGRASS;
        }
      }
    } },
  { K: { key: "wreck", name: "Shipwreck", icon: "🚢", cell: 128, dens: 0.50, s: 827, fx: 13, fz: 7 },
    fit(ox, oz) {
      const f = structFlat(ox, oz, 11, 5, 5);
      if (!f || f.mx > SEA - 2 || f.mn < 4) return null;
      return { ox, oz, w: 11, d: 5, baseY: f.mx };
    },
    stamp(data, cx, cz, info) {
      const { ox, oz, baseY } = info;
      for (let x = ox; x < ox + 11; x++) {
        for (let z = oz; z < oz + 5; z++) {
          const h = terrainHeight(x, z);
          for (let y = h; y < baseY; y++) structSet(data, cx, cz, x, y, z, B.SAND);
          for (let y = Math.max(h, baseY) + 1; y <= baseY + 9; y++) {
            if (y > SEA) structSet(data, cx, cz, x, y, z, B.AIR);
          }
        }
      }
      // hull: log walls, carved air pocket inside, stern deck, mast
      for (let x = ox; x < ox + 11; x++) {
        for (let z = oz; z < oz + 5; z++) {
          const edge = x === ox || x === ox + 10 || z === oz || z === oz + 4;
          if (edge) {
            for (let y = baseY + 1; y <= baseY + 3; y++) structSet(data, cx, cz, x, y, z, B.LOG);
          } else if (x >= ox + 1 && x <= ox + 9) {
            structSet(data, cx, cz, x, baseY + 1, z, B.AIR);
            structSet(data, cx, cz, x, baseY + 2, z, B.AIR);
          }
        }
      }
      structSet(data, cx, cz, ox + 11, baseY + 1, oz + 2, B.LOG); // bow point
      structSet(data, cx, cz, ox + 11, baseY + 2, oz + 2, B.LOG);
      for (let x = ox; x <= ox + 3; x++) {
        for (let z = oz; z < oz + 5; z++) structSet(data, cx, cz, x, baseY + 3, z, B.PLANKS); // stern deck
      }
      for (let y = baseY + 3; y <= baseY + 8; y++) structSet(data, cx, cz, ox + 5, y, oz + 2, B.LOG); // mast
      structSet(data, cx, cz, ox + 2, baseY + 1, oz + 1, B.IRON_BLOCK); // hold loot
      structSet(data, cx, cz, ox + 2, baseY + 1, oz + 3, B.GOLD_BLOCK);
    } },
  { K: { key: "ruins", name: "Ruinas oceánicas", icon: "🏛", cell: 128, dens: 0.35, s: 929, fx: 13, fz: 13 },
    fit(ox, oz) {
      const f = structFlat(ox, oz, 13, 13, 5);
      if (!f || f.mx >= SEA || f.mn < 4) return null;
      return { ox, oz, w: 13, d: 13 };
    },
    stamp(data, cx, cz, info) {
      const { ox, oz } = info;
      for (let p = 0; p < 4; p++) {
        const px = ox + 2 + Math.floor(hash2i(ox, oz, 930 + p) * 9);
        const pz = oz + 2 + Math.floor(hash2i(ox, oz, 940 + p) * 9);
        const h = terrainHeight(px, pz);
        if (h >= SEA || h < 4) continue;
        const mat = p % 2 ? B.BRICK : B.STONY;
        const tall = 1 + Math.floor(hash2i(px, pz, 950 + p) * 3);
        for (let y = h + 1; y <= h + tall; y++) structSet(data, cx, cz, px, y, pz, mat);
        for (let s = 0; s < 3; s++) {
          const sx = px + Math.floor(hash2i(px, pz, 960 + p * 7 + s) * 5) - 2;
          const sz = pz + Math.floor(hash2i(px, pz, 970 + p * 7 + s) * 5) - 2;
          const sh = terrainHeight(sx, sz);
          if (sh < SEA && sh >= 4) structSet(data, cx, cz, sx, sh + 1, sz, mat);
        }
        if (p === 0) structSet(data, cx, cz, px, h - 1, pz, B.GOLD_BLOCK); // buried in the seabed
      }
    } },
  { K: { key: "portal", name: "Portal en ruinas", icon: "🌀", cell: 320, dens: 0.25, s: 941, fx: 9, fz: 9 },
    fit(ox, oz) {
      const f = structFlat(ox, oz, 9, 9, 3);
      if (!f || f.mn <= SEA + 1) return null;
      const b = biomeAt(ox + 4, oz + 4);
      if (!SANDY(b) && !GREEN(b)) return null;
      return { ox, oz, w: 9, d: 9, baseY: f.mx };
    },
    stamp(data, cx, cz, info) {
      const { ox, oz, baseY } = info;
      structPrep(data, cx, cz, ox, oz, 9, 9, baseY, 7);
      const alongX = hash2i(ox, oz, 942) < 0.5;
      for (let x = ox + 2; x <= ox + 6; x++) {
        for (let z = oz + 2; z <= oz + 6; z++)
          structSet(data, cx, cz, x, baseY, z, hash3(x, baseY, z) < 0.3 ? B.MOSSY : B.STONY);
      }
      // broken frame: ring minus top corners + one hashed gap (never PORTAL — unlit ruin)
      const missing = 1 + Math.floor(hash2i(ox, oz, 943) * 3);
      for (let i = 0; i <= 4; i++) {
        for (let y = 1; y <= 5; y++) {
          const ring = i === 0 || i === 4 || y === 1 || y === 5;
          if (!ring) continue;
          if (y === 5 && (i === 0 || i === 4)) continue; // ruined top corners
          if (i === missing && y >= 3) continue; // collapsed side
          if (y === 5 && i === 2) continue; // broken crown
          const mat = hash3(ox + i, baseY + y, oz) < 0.15 ? B.MOSSY : B.STONY;
          if (alongX) structSet(data, cx, cz, ox + 2 + i, baseY + y, oz + 4, mat);
          else structSet(data, cx, cz, ox + 4, baseY + y, oz + 2 + i, mat);
        }
      }
      structSet(data, cx, cz, ox + 4, baseY + 1, oz + 4, B.LAVA); // still-hot pocket
      if (hash2i(ox, oz, 944) < 0.5) {
        if (alongX) structSet(data, cx, cz, ox + 3, baseY + 1, oz + 4, B.LAVA);
        else structSet(data, cx, cz, ox + 4, baseY + 1, oz + 3, B.LAVA);
      }
      structSet(data, cx, cz, ox + 2, baseY + 1, oz + 2, B.GOLD_BLOCK);
      structSet(data, cx, cz, ox + 6, baseY + 1, oz + 6, B.GOLD_BLOCK);
    } },
  { K: { key: "dungeon", name: "Dungeon", icon: "🕳", cell: 160, dens: 0.12, s: 953, fx: 9, fz: 9 },
    fit(ox, oz) {
      const f = structFlat(ox, oz, 9, 9, 4);
      if (!f || f.mx < 30 || f.mx > 110) return null;
      return { ox, oz, w: 9, d: 9, y0: f.mx - 11 };
    },
    stamp(data, cx, cz, info) {
      const { ox, oz, y0 } = info;
      for (let x = ox + 1; x <= ox + 7; x++) {
        for (let z = oz + 1; z <= oz + 7; z++) {
          for (let y = y0; y <= y0 + 4; y++) {
            const edge = x === ox + 1 || x === ox + 7 || z === oz + 1 || z === oz + 7 || y === y0 || y === y0 + 4;
            if (!edge) { structSet(data, cx, cz, x, y, z, B.AIR); continue; }
            structSet(data, cx, cz, x, y, z, (y === y0 && hash3(x, y, z) < 0.3) ? B.MOSSY : B.COBBLE);
          }
        }
      }
      structSet(data, cx, cz, ox + 4, y0 + 1, oz + 4, B.GOLD_BLOCK);
      structSet(data, cx, cz, ox + 2, y0 + 1, oz + 2, B.TORCH);
      structSet(data, cx, cz, ox + 6, y0 + 1, oz + 6, B.TORCH);
      structSet(data, cx, cz, ox + 1, y0 + 2, oz + 4, B.IRON);
      structSet(data, cx, cz, ox + 7, y0 + 2, oz + 3, B.IRON);
      structSet(data, cx, cz, ox + 4, y0 + 2, oz + 1, B.COAL);
      structSet(data, cx, cz, ox + 3, y0 + 2, oz + 7, B.COAL);
    } },
  { K: { key: "mine", name: "Mineshaft", icon: "⛏", cell: 256, dens: 0.30, s: 967, fx: 22, fz: 22 },
    fit(ox, oz) {
      const h = terrainHeight(ox, oz);
      if (h < 45 || h > 115) return null;
      const yT = h - 16;
      if (yT < 12) return null;
      return { ox, oz, w: 41, d: 41, yT };
    },
    stamp(data, cx, cz, info) {
      const { ox, oz, yT } = info;
      const carve = (x, y, z) => structSet(data, cx, cz, x, y, z, B.AIR);
      const oreInWall = (x, y, z) => {
        const lx = x - cx * CHUNK, lz = z - cz * CHUNK;
        if (lx < 0 || lx >= CHUNK || lz < 0 || lz >= CHUNK || y < 1 || y >= WORLD_H) return;
        const i = (y * CHUNK + lz) * CHUNK + lx;
        if (data[i] === B.STONE) data[i] = hash3(x, y, z) < 0.25 ? B.GOLD : B.IRON;
      };
      for (let i = -20; i <= 20; i++) {
        // tunnel A along x
        for (let dz = -1; dz <= 1; dz++) {
          for (let y = yT; y <= yT + 2; y++) carve(ox + i, y, oz + dz);
        }
        structSet(data, cx, cz, ox + i, yT, oz, B.PLANKS); // walkway
        if (((i % 5) + 5) % 5 === 0) {
          for (let y = yT; y <= yT + 2; y++) {
            structSet(data, cx, cz, ox + i, y, oz - 1, B.SUPPORT);
            structSet(data, cx, cz, ox + i, y, oz + 1, B.SUPPORT);
          }
          structSet(data, cx, cz, ox + i, yT + 2, oz, B.SUPPORT); // lintel
        }
        if (((i % 10) + 10) % 10 === 0) structSet(data, cx, cz, ox + i, yT + 1, oz, B.TORCH);
        if (hash3(ox + i, yT, oz) < 0.2) oreInWall(ox + i, yT + 1, oz - 2);
        if (hash3(ox + i, yT, oz + 99) < 0.2) oreInWall(ox + i, yT + 1, oz + 2);
        // tunnel B along z
        for (let dx = -1; dx <= 1; dx++) {
          for (let y = yT; y <= yT + 2; y++) carve(ox + dx, y, oz + i);
        }
        structSet(data, cx, cz, ox, yT, oz + i, B.PLANKS);
        if (((i % 5) + 5) % 5 === 0) {
          for (let y = yT; y <= yT + 2; y++) {
            structSet(data, cx, cz, ox - 1, y, oz + i, B.SUPPORT);
            structSet(data, cx, cz, ox + 1, y, oz + i, B.SUPPORT);
          }
          structSet(data, cx, cz, ox, yT + 2, oz + i, B.SUPPORT);
        }
        if (((i % 10) + 10) % 10 === 5) structSet(data, cx, cz, ox, yT + 1, oz + i, B.TORCH);
        if (hash3(ox + 99, yT, oz + i) < 0.2) oreInWall(ox - 2, yT + 1, oz + i);
        if (hash3(ox - 99, yT, oz + i) < 0.2) oreInWall(ox + 2, yT + 1, oz + i);
      }
    } },
];

// --- meshing ---
const FACES = [
  // dir, corners (counter-clockwise viewed from outside), shade
  { d: [0, 1, 0], dirIndex: 0, shade: 1.0, corners: [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]] },
  { d: [0, -1, 0], dirIndex: 1, shade: 0.55, corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { d: [1, 0, 0], dirIndex: 2, shade: 0.8, corners: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { d: [-1, 0, 0], dirIndex: 2, shade: 0.8, corners: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { d: [0, 0, 1], dirIndex: 3, shade: 0.7, corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { d: [0, 0, -1], dirIndex: 3, shade: 0.7, corners: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];

export function buildChunkArrays(world, cx, cz) {
  // ensure neighbors exist so edge faces cull correctly
  world.getChunk(cx, cz);
  world.getChunk(cx + 1, cz); world.getChunk(cx - 1, cz);
  world.getChunk(cx, cz + 1); world.getChunk(cx, cz - 1);

  const opaque = [];
  const translucent = []; // glass + water
  const pos = [], norm = [], uv = [], col = [], idx = [];

  function pushFace(x, y, z, f, tile, arrays, isWater) {
    const [px, pz] = [x, z];
    const base = arrays.pos.length / 3;
    const u0 = tile / 16, u1 = (tile + 1) / 16;
    const inset = 0.5 / 256;
    const uu0 = u0 + inset * 4, uu1 = u1 - inset * 4;
    let vv0 = inset * 2, vv1 = 1 - inset * 2;
    if (isWater) {
      // lower water surface slightly
      vv1 = 1 - inset * 2;
    }
    const quadUV = [[uu0, vv0], [uu1, vv0], [uu1, vv1], [uu0, vv1]];
    // flip V because canvas row 0 is top
    for (let i = 0; i < 4; i++) {
      const c = f.corners[i];
      let cy = c[1];
      if (isWater && f.d[1] === 1 && cy === 1) cy = 0.88;
      arrays.pos.push(px + c[0], y + cy, pz + c[2]);
      arrays.norm.push(f.d[0], f.d[1], f.d[2]);
      arrays.uv.push(quadUV[i][0], 1 - quadUV[i][1]);
      arrays.col.push(f.shade, f.shade, f.shade);
    }
    arrays.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  for (let y = 0; y < WORLD_H; y++) {
    for (let lz = 0; lz < CHUNK; lz++) {
      for (let lx = 0; lx < CHUNK; lx++) {
        const wx = cx * CHUNK + lx, wz = cz * CHUNK + lz;
        const id = world.getBlock(wx, y, wz);
        if (id === B.AIR) continue;
        const translucentBlock = (id === B.GLASS || id === B.WATER);
        for (const f of FACES) {
          const nid = world.getBlock(wx + f.d[0], y + f.d[1], wz + f.d[2]);
          let show = false;
          if (nid === B.AIR) show = true;
          else if (translucentBlock) show = nid !== id;         // glass next to glass: hide
          else if (!isOpaque(nid)) show = true;                 // solid next to glass/water: show
          if (!show) continue;
          // water: hide bottom faces under water, hide top face if water above
          if (id === B.WATER && f.d[1] === -1) continue;
          const target = translucentBlock ? translucent : opaque;
          pushFace(wx, y, wz, f, faceTile(id, f.dirIndex), target, id === B.WATER);
        }
      }
    }
  }
  return { opaque, translucent, pos, norm, uv, col, idx };
}
