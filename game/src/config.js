// Every tuning number, fish, spot, gear item and colour in one place. The field is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule depends on the screen.
// Money is integer cents everywhere; weights are integer grams; percentages are permille.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A run: 10 rounds x 20 casts = 200 casts, about 9-12 minutes a round at human pace -> 90-120 minutes. */
export const ROUNDS = 10;
export const CASTS_PER_ROUND = 20;

export const PALETTE = {
  skyTop: '#ffb37a',
  skyLow: '#ffe7b8',
  sun: '#fff3c4',
  waterTop: '#6fe3e0',
  waterMid: '#2aa9c4',
  waterDeep: '#0d5577',
  kelp: '#7ed957',
  kelpDark: '#2f8f4e',
  rust: '#c96a3d',
  ink: '#07242e',
  panel: '#0b2f3c',
  panel2: '#114455',
  cream: '#fdf6df',
  muted: '#9fc6c9',
  coral: '#ff8a5c',
  lime: '#c8f55a',
  cyan: '#5ce1e6',
  gold: '#ffd166',
  red: '#ff5d5d',
  green: '#6ee7a0',
  white: '#ffffff',
};

export const FONT = 'ui-monospace, "Cascadia Mono", Consolas, monospace';

/** Spots: the two ends of the priced fork. `deep` is the cast-distance sweet spot (0..1). */
export const SPOTS = [
  {
    id: 'kelp',
    name: 'KELP LEDGE',
    depth: 0.38,
    blurb: 'Shallow kelp shelf: steady fish, soft fighters, safe line.',
    risk: 'LOW',
    colorA: '#7ed957',
    colorB: '#1c6b57',
  },
  {
    id: 'wreck',
    name: 'WRECK MAST',
    depth: 0.72,
    blurb: 'Deep wreck: heavy silver below, and something with teeth.',
    risk: 'HIGH',
    colorA: '#c96a3d',
    colorB: '#123a4f',
  },
];

/**
 * Fish. weight = the base odds weight, grams = [min, max], perKg = cents per kilogram,
 * pay = cents a second the fight pays out.
 * stamina and strength drive the fight; speed is the pull cycle in radians a second.
 */
export const SPECIES = [
  {
    id: 'darter', name: 'KELP DARTER', spot: 'kelp', weight: 34, grams: [300, 800], perKg: 672, pay: 42,
    stamina: 52, strength: 14, speed: 2.1, pattern: 'darter', body: '#ffe9a8', fin: '#ff9d5c', rarity: 'COMMON',
  },
  {
    id: 'snapper', name: 'OPAL SNAPPER', spot: 'kelp', weight: 22, grams: [800, 2200], perKg: 832, pay: 90,
    stamina: 78, strength: 20, speed: 1.7, pattern: 'snapper', body: '#bfefff', fin: '#5ce1e6', rarity: 'UNCOMMON',
  },
  {
    id: 'wrasse', name: 'RUBY WRASSE', spot: 'kelp', weight: 12, grams: [400, 1100], perKg: 1120, pay: 70,
    stamina: 66, strength: 17, speed: 2.6, pattern: 'wrasse', body: '#ff8a8a', fin: '#ffd166', rarity: 'UNCOMMON',
  },
  {
    id: 'serpent', name: 'TIDE SERPENT', spot: 'kelp', weight: 4, grams: [2500, 5000], perKg: 1440, pay: 260,
    stamina: 150, strength: 30, speed: 1.3, pattern: 'serpent', body: '#9ef0c8', fin: '#3bb98f', rarity: 'RARE',
  },
  {
    id: 'goby', name: 'AMBER GOBY', spot: 'kelp', weight: 18, grams: [200, 600], perKg: 560, pay: 30,
    stamina: 40, strength: 12, speed: 2.8, pattern: 'goby', body: '#ffc46b', fin: '#b5622c', rarity: 'COMMON',
  },
  {
    id: 'mullet', name: 'GLASS MULLET', spot: 'kelp', weight: 10, grams: [600, 1400], perKg: 720, pay: 60,
    stamina: 60, strength: 15, speed: 2.9, pattern: 'mullet', body: '#d8f4f0', fin: '#8fbfc0', rarity: 'UNCOMMON',
  },
  {
    id: 'grouper', name: 'RUST GROUPER', spot: 'wreck', weight: 30, grams: [2000, 5000], perKg: 235, pay: 110,
    stamina: 108, strength: 26, speed: 1.4, pattern: 'grouper', body: '#e8a06a', fin: '#a34f2c', rarity: 'COMMON',
  },
  {
    id: 'jack', name: 'COPPER JACK', spot: 'wreck', weight: 20, grams: [1000, 2500], perKg: 274, pay: 75,
    stamina: 92, strength: 22, speed: 2.4, pattern: 'jack', body: '#ffd166', fin: '#c98a2c', rarity: 'UNCOMMON',
  },
  {
    id: 'eel', name: 'LANTERN EEL', spot: 'wreck', weight: 14, grams: [1500, 3000], perKg: 402, pay: 120,
    stamina: 128, strength: 30, speed: 1.1, pattern: 'eel', body: '#c0b6ff', fin: '#7a6cff', rarity: 'UNCOMMON',
  },
  {
    id: 'shark', name: 'MAST SHARK', spot: 'wreck', weight: 3, grams: [8000, 16000], perKg: 686, pay: 420,
    stamina: 220, strength: 44, speed: 0.9, pattern: 'shark', body: '#cfd8e0', fin: '#5d6b7a', rarity: 'RARE',
  },
  {
    id: 'ray', name: 'DUSK RAY', spot: 'wreck', weight: 3, grams: [3000, 7000], perKg: 900, pay: 240,
    stamina: 180, strength: 36, speed: 1.0, pattern: 'ray', body: '#b7a6d9', fin: '#5b4a86', rarity: 'RARE',
  },
  {
    id: 'bass', name: 'IRON BASS', spot: 'wreck', weight: 18, grams: [1200, 2600], perKg: 320, pay: 80,
    stamina: 100, strength: 24, speed: 1.8, pattern: 'bass', body: '#9fb6c4', fin: '#4a6472', rarity: 'COMMON',
  },
];

/** Per-round tide: a delta on each species weight, in the species order above. Clamped at 1. */
export const TIDE = [
  { kelp: [0, 0, 0, 0, 0, 0], wreck: [0, 0, 0, 0, 0, 0] },
  { kelp: [6, -4, -2, 0, 2, 0], wreck: [-6, 4, 2, 0, 0, 2] },
  { kelp: [-6, 4, 2, 0, -2, 2], wreck: [6, -4, -2, 0, 2, -2] },
  { kelp: [2, 2, -4, 0, 0, 2], wreck: [2, 2, -4, 0, 2, 0] },
  { kelp: [0, -6, 2, 4, 4, -2], wreck: [0, -4, 2, 2, 0, 2] },
  { kelp: [-4, 6, 0, -2, 2, -2], wreck: [-2, 6, 0, -2, 2, 0] },
  { kelp: [8, -2, -6, 0, -4, 2], wreck: [4, -2, -2, 0, 2, -2] },
  { kelp: [0, 4, 0, -4, 2, 2], wreck: [-4, 2, 0, 2, -2, 2] },
  { kelp: [4, -6, 4, -2, 0, 0], wreck: [6, -2, -4, 0, -2, 2] },
  { kelp: [-2, 2, 4, -4, 2, -2], wreck: [-6, 4, 4, -2, 2, -2] },
];

/**
 * Weather: one condition a round, cycling with the round. Exact multipliers, all 1 = no change:
 * wait = the bite timer, pull = the fish's fight strength, heat = the power sweet spot's width,
 * hook = the hookset window.
 */
export const WEATHER = [
  { id: 'clear', name: 'CLEAR', wait: 1, pull: 1, heat: 1, hook: 1 },
  { id: 'crosswind', name: 'CROSSWIND', wait: 1.05, pull: 1.03, heat: 0.9, hook: 1 },
  { id: 'rain', name: 'RAIN', wait: 0.8, pull: 1.08, heat: 1, hook: 1 },
  { id: 'fog', name: 'FOG', wait: 1.15, pull: 0.95, heat: 0.95, hook: 0.8 },
  { id: 'swell', name: 'SWELL', wait: 0.95, pull: 1.12, heat: 0.95, hook: 1 },
];

/**
 * The graded strike streak: a landed fish extends it (a PERFECT hookset by 2), a lost one resets
 * it. Its grade is the band its streak is in, and its multiplier is 1 + step x min(streak, max).
 */
export const STRIKE = {
  step: 0.03,
  maxStreak: 10,
  grades: [
    { min: 10, name: 'BLAZING' },
    { min: 6, name: 'HOT' },
    { min: 3, name: 'WARM' },
    { min: 0, name: 'COLD' },
  ],
};

/** Gear: tier 1 is the starter set. Cost is cents; the shop offers the next tier of each zone. */
export const GEAR = {
  rod: [
    { name: 'REED POLE', cost: 0 },
    { name: 'GLASS ROD', cost: 1200 },
    { name: 'CARBON ROD', cost: 3200 },
    { name: 'ABYSSAL ROD', cost: 6400 },
  ],
  line: [
    { name: '6 LB LINE', cost: 0 },
    { name: '12 LB LINE', cost: 1000 },
    { name: '20 LB LINE', cost: 2800 },
    { name: '30 LB LINE', cost: 5600 },
  ],
  hook: [
    { name: 'BRONZE HOOK', cost: 0 },
    { name: 'STEEL HOOK', cost: 900 },
    { name: 'BARBED HOOK', cost: 2400 },
    { name: 'SHRIMP HOOK', cost: 5200 },
  ],
  reel: [
    { name: 'HAND REEL', cost: 0 },
    { name: 'GEARED REEL', cost: 1100 },
    { name: 'DRAG REEL', cost: 3000 },
    { name: 'TORQUE REEL', cost: 6000 },
  ],
};

export const GEAR_ZONES = ['rod', 'line', 'hook', 'reel'];

/** Line strength in newtons by line tier. */
export const LINE_STRENGTH = [40, 48, 56, 64];
/** Hookset window by hook tier, in ring units. */
export const HOOK_WINDOW = [8, 10, 12, 14];
/** Stamina drain a second by reel tier. */
export const REEL_DRAIN = [4.2, 5.2, 6.4, 7.6];
/** The ghost creel's base gain a round, in cents, before the bracket tier scale (one a round). */
export const GHOST_BASE = [12000, 12300, 12600, 12900, 13200, 13500, 13800, 14100, 14400, 14700];

/** Fight tuning. */
export const FIGHT = {
  startTension: 12,
  reelRate: 34,
  relaxRate: 26,
  bandLow: 0.35,
  bandHigh: 0.85,
  slackLimit: 3,
  slackTension: 2.5,
  snapMargin: 0,
};

/** Aim / power / hookset tuning. */
export const CAST = {
  powerMin: 20,
  powerMax: 100,
  powerSpeed: 2.6,
  idealPower: 65,
  hookShrink: 96,
  hookSeconds: 1.25,
  perfectShare: 0.4,
};

export const QUALITY = {
  PERFECT: { permille: 1250, label: 'PERFECT' },
  GOOD: { permille: 1000, label: 'GOOD' },
  EARLY: { permille: 800, label: 'EARLY' },
  LATE: { permille: 700, label: 'LATE' },
};

/** Bracket formula: hook and scale scores, their bracket, and the tier bands (S at half the top score). */
export const BRACKET = {
  hookBase: 0,
  scaleBase: 0,
  tiers: [
    { min: 500, tier: 'S' },
    { min: 330, tier: 'A' },
    { min: 170, tier: 'B' },
    { min: 0, tier: 'C' },
  ],
};

/** The spot a run opens on, and the order the fork shows them. */
export const FORK_ORDER = ['kelp', 'wreck'];
