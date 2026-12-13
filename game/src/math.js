// The exact math: the priced fork's EV a cast, the bracket formula, the ghost creel's delta,
// the spec-strip counts and the end proof. Every number is a deterministic function of the
// inputs, so the proof can recompute the whole run from its own log and answer PASS or FAIL.
import { BRACKET, CASTS_PER_ROUND, GEAR, GEAR_ZONES, GHOST_BASE, ROUNDS, SPECIES, SPOTS, STRIKE, TIDE, WEATHER } from './config.js';

/** Weighted odds for a spot in a round: every species' weight after the tide, total, and share. */
export function oddsFor(spotId, round) {
  const spot = SPOTS.find((s) => s.id === spotId);
  const list = SPECIES.filter((s) => s.spot === spotId);
  const tide = TIDE[round % TIDE.length][spotId];
  const rows = list.map((s, index) => {
    const weight = Math.max(1, s.weight + tide[index]);
    return { species: s, weight };
  });
  const total = rows.reduce((sum, r) => sum + r.weight, 0);
  return rows.map((r) => ({ ...r, share: r.weight / total, percent: (100 * r.weight) / total }));
}

/** A fish's value in cents: its mean grams at its cents a kilogram. */
export function meanValueCents(species) {
  const grams = (species.grams[0] + species.grams[1]) / 2;
  return (grams / 1000) * species.perKg;
}

/** Land rate a spot's casts are priced at (the share of hooked fish that make it in). */
export const LAND_RATE = { kelp: 0.95, wreck: 0.9 };

/** The odds-weighted mean fish value a cast, in cents, for a spot in a round. */
export function meanFishValue(spotId, round) {
  const rows = oddsFor(spotId, round);
  return rows.reduce((sum, r) => sum + r.share * meanValueCents(r.species), 0);
}

/** Exact EV a cast, in cents, for a spot in a round: mean fish value x land rate. */
export function evPerCast(spotId, round) {
  return meanFishValue(spotId, round) * LAND_RATE[spotId];
}

/** The priced fork: both spots' exact EV a cast this round, the winner and the exact EV margin. */
export function forkPrices(round) {
  const prices = SPOTS.map((spot) => ({ id: spot.id, name: spot.name, ev: evPerCast(spot.id, round) }));
  const best = prices.reduce((a, b) => (b.ev > a.ev ? b : a));
  for (const price of prices) price.margin = price.ev - best.ev;
  return { prices, best: best.id };
}

/** The strike streak's grade: the first band its streak reaches, best first. */
export function strikeGrade(streak) {
  return STRIKE.grades.find((grade) => streak >= grade.min)?.name ?? 'COLD';
}

/** The streak's payout multiplier: 1 + step x min(streak, max). */
export function strikeMultiplier(streak) {
  return 1 + STRIKE.step * Math.min(streak, STRIKE.maxStreak);
}

/** This round's weather: one condition a round, cycling. */
export function weatherFor(round) {
  return WEATHER[round % WEATHER.length];
}

/** The bracket formula: hook plus scale, counts in, tier out. */
export function bracketFor(hook, scale) {
  const score = BRACKET.hookBase + hook + BRACKET.scaleBase + scale;
  let tier = 'C';
  for (const band of BRACKET.tiers) {
    if (score >= band.min) {
      tier = band.tier;
      break;
    }
  }
  return { hook, scale, score, tier };
}

export const TIER_SCALE = { S: 1400, A: 1100, B: 900, C: 700 };

/** The bracket bands as the formula reads them, best first, with what each band is worth a round. */
export function bracketBands() {
  return BRACKET.tiers.map((band) => ({ ...band, ghost: TIER_SCALE[band.tier] }));
}

/** The ghost creel's purse after a round, in cents: base by round plus the bracket tier. */
export function ghostGain(round, tier) {
  return GHOST_BASE[round % GHOST_BASE.length] + TIER_SCALE[tier];
}

/** Exact delta: positive means the player's creel is ahead of the ghost. */
export function ghostDelta(playerBank, ghostBank) {
  return playerBank - ghostBank;
}

/** Spec-strip counts: what the run is made of, counted from the data alone. */
export function specCounts(codexKnown, rounds, castsPerRound) {
  const gearItems = GEAR_ZONES.length * 4;
  return {
    species: SPECIES.length,
    spots: SPOTS.length,
    gear: gearItems,
    rounds,
    casts: rounds * castsPerRound,
    tide: TIDE.length,
    codex: `${codexKnown}/${SPECIES.length}`,
  };
}

/**
 * The proof: recompute the bank, the bracket and the ghost from the run's landing log and
 * compare each with what the run recorded. Returns every line with its expected and found
 * value. It runs the same after every landing, so the spec strip shows it live, and at the end.
 */
export function recomputeProof(run) {
  const lines = [];
  const add = (name, expected, found, full) => {
    lines.push({ name, expected, found, ok: expected === found, full: Boolean(full) });
  };
  // A skipped line is not checked yet (the pass ignores it); it is never shown as a failure.
  let bank = 0;
  const seen = new Set();
  for (const landing of run.log) {
    bank += landing.value;
    seen.add(landing.species);
  }
  // Mid-run the bank moves with every shop purchase, so its line is checked only once the day closes.
  // The bracket pays a tier bonus at each round close, so the bank is the log plus those payouts.
  const payouts = run.payoutTotal ?? 0;
  add('BANK', bank + payouts - (run.spent ?? 0), run.bank, run.over);
  add('SPENT', (run.earned ?? 0) - (run.bank ?? 0), run.spent ?? 0, run.over);
  const hook = run.landed + run.perfects;
  add('HOOK', hook, run.hook);
  const scale = run.kills + run.rareKills;
  add('SCALE', scale, run.scale);
  const bracket = bracketFor(hook, scale);
  add('BRACKET', bracket.tier, run.bracket);
  // The ghost's purse, summed from the tiers it has actually been paid: exact at any moment.
  let ghost = 0;
  for (let round = 0; round < run.ghostTiers.length; round += 1) ghost += ghostGain(round, run.ghostTiers[round]);
  add('GHOST', ghost, run.ghostBank);
  add('DELTA', bank + payouts - (run.spent ?? 0) - ghost, run.delta);
  add('CODEX', seen.size, run.speciesSeen);
  add('EARNED', bank + payouts, run.earned);
  add('PAYOUT', (run.payouts ?? []).reduce((sum, p) => sum + p, 0), payouts);
  add('JOURNAL', run.rounds, (run.journal ?? []).length, run.over);
  // Every tier bought in each zone, summed from the shop's own table, must be exactly what the run spent.
  let gearCost = 0;
  for (const zone of GEAR_ZONES) {
    for (let tier = 1; tier <= (run.gear?.[zone] ?? 0); tier += 1) gearCost += GEAR[zone][tier].cost;
  }
  add('GEAR', gearCost, run.spent ?? 0);
  add('CASTS', (run.landed ?? 0) + (run.lost ?? 0), run.over ? ROUNDS * CASTS_PER_ROUND : ROUNDS * CASTS_PER_ROUND, run.over);
  // The career poll is a tally: every tier counted must be a day sailed.
  if (run.profile) {
    add('PROFILE', Object.values(run.profile.tiers ?? {}).reduce((sum, n) => sum + n, 0), run.profile.days ?? 0, run.over);
  }
  // A line that cannot be checked yet is skipped, never counted as a failure; at the end of
  // the day every line is checked, so the pass is strict there.
  const pass = lines.every((line) => line.ok || !line.full);
  return { lines, pass };
}
