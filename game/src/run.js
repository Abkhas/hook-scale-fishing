// The run's state and its rules, with no drawing and no browser in it: the bank, the creel, the
// bracket counts, the ghost, the gear, the codex, the round and cast counters and the landing
// log the end proof recomputes from. One cast resolves through a small state machine
// (aim -> power -> wait -> hook -> fight -> landed), and the fight's tension, stamina and slack
// advance in fixed steps from the player's reel input.
import {
  CAST, CASTS_PER_ROUND, FIGHT, GEAR, HOOK_WINDOW, LINE_STRENGTH, QUALITY, REEL_DRAIN,
  ROUNDS, SPECIES, SPOTS, TIDE, WEATHER,
} from './config.js';
import { TIER_SCALE, bracketFor, ghostGain, strikeMultiplier } from './math.js';
import { pickWeighted } from './rng.js';

export const PHASE_AIM = 'aim';
export const PHASE_POWER = 'power';
export const PHASE_WAIT = 'wait';
export const PHASE_HOOK = 'hook';
export const PHASE_FIGHT = 'fight';
export const PHASE_LAND = 'land';

export const RESULT_SNAP = 'SNAP';
export const RESULT_SLACK = 'SLACK';

/** The species rows for the current round with the tide applied, in config order. */
export function speciesRows(round) {
  const tide = TIDE[round % TIDE.length];
  const rows = [];
  for (const spot of ['kelp', 'wreck']) {
    SPECIES.filter((s) => s.spot === spot).forEach((species, index) => {
      rows.push({ species, weight: Math.max(1, species.weight + tide[spot][index]) });
    });
  }
  return rows;
}

export function createRun(random) {
  const run = {
    seed: 1,
    round: 0,
    cast: 0,
    spot: 'kelp',
    chosen: 'kelp',
    bank: 0,
    earned: 0,
    spent: 0,
    roundBank: 0,
    ghostBank: 0,
    ghostTiers: [],
    delta: 0,
    hook: 0,
    scale: 0,
    bracket: 'C',
    perfects: 0,
    kills: 0,
    rareKills: 0,
    speciesSeen: 0,
    landed: 0,
    lost: 0,
    gear: { rod: 0, line: 0, hook: 0, reel: 0 },
    codex: {},
    log: [],
    roundDone: false,
    roundSummary: null,
    phase: PHASE_AIM,
    power: CAST.powerMin,
    powerDir: 1,
    spotHeat: 0.4,
    fish: null,
    result: '',
    toast: '',
    proof: null,
    over: false,
    tension: 0,
    staminaLeft: 0,
    slack: 0,
    pull: 0,
    hookRing: 0,
    hookTimer: 0,
    waitTimer: 0,
    quality: 'GOOD',
    streak: 0,
    bestStreak: 0,
    fightPay: 0,
    payouts: [],
    payoutTotal: 0,
    journal: [],
    roundBest: null,
    weather: WEATHER[0],
  };

  function reset(seed) {
    run.seed = seed;
    run.rounds = ROUNDS;
    run.round = 0;
    run.cast = 0;
    run.spot = 'kelp';
    run.chosen = 'kelp';
    run.bank = 0;
    run.earned = 0;
    run.spent = 0;
    run.roundBank = 0;
    run.ghostBank = 0;
    run.ghostTiers = [];
    run.delta = 0;
    run.hook = 0;
    run.scale = 0;
    run.bracket = 'C';
    run.perfects = 0;
    run.kills = 0;
    run.rareKills = 0;
    run.speciesSeen = 0;
    run.landed = 0;
    run.lost = 0;
    run.gear = { rod: 0, line: 0, hook: 0, reel: 0 };
    run.codex = {};
    run.log = [];
    run.roundDone = false;
    run.roundSummary = null;
    run.phase = PHASE_AIM;
    run.power = CAST.powerMin;
    run.powerDir = 1;
    run.spotHeat = 0.4;
    run.fish = null;
    run.result = '';
    run.toast = '';
    run.proof = null;
    run.over = false;
    run.tension = 0;
    run.staminaLeft = 0;
    run.slack = 0;
    run.pull = 0;
    run.hookRing = 0;
    run.hookTimer = 0;
    run.waitTimer = 0;
    run.quality = 'GOOD';
    run.streak = 0;
    run.bestStreak = 0;
    run.fightPay = 0;
    run.payouts = [];
    run.payoutTotal = 0;
    run.journal = [];
    run.roundBest = null;
    run.weather = WEATHER[0];
    run.chosenLockedRound = -1;
    run.cycle = 0;
  }

  /** Pick this round's spot. One choice a round, and only between casts: the fork locks at the cast. */
  function chooseSpot(id) {
    if (run.roundDone || run.over) return false;
    if (run.phase !== PHASE_AIM) return false;
    if (run.chosenLockedRound === run.round) return false;
    if (!SPOTS.some((s) => s.id === id)) return false;
    run.chosen = id;
    run.spot = id;
    run.chosenLockedRound = run.round;
    run.toast = `CAST AT ${SPOTS.find((s) => s.id === id).name}`;
    return true;
  }

  function startCast() {
    if (run.over || run.roundDone || run.cast >= CASTS_PER_ROUND) return false;
    if (run.phase !== PHASE_AIM) return false;
    run.phase = PHASE_POWER;
    run.power = CAST.powerMin;
    run.powerDir = 1;
    run.result = '';
    run.fish = null;
    return true;
  }

  /** The power ring sweeps; it sets the cast's heat on the spot. Space locks it. */
  function stepPower(dt, locked) {
    if (run.phase !== PHASE_POWER) return;
    run.power += run.powerDir * CAST.powerSpeed * 60 * dt;
    if (run.power >= CAST.powerMax) {
      run.power = CAST.powerMax;
      run.powerDir = -1;
    } else if (run.power <= CAST.powerMin) {
      run.power = CAST.powerMin;
      run.powerDir = 1;
    }
    if (!locked) return;
    const spot = SPOTS.find((s) => s.id === run.spot);
    const off = Math.abs(run.power / 100 - spot.depth);
    // Weather narrows or widens the sweet spot: the same miss costs more when heat is below 1.
    run.spotHeat = Math.max(0.1, 1 - (off * 2.2) / run.weather.heat);
    run.phase = PHASE_WAIT;
    run.waitTimer = (0.45 + (1 - run.spotHeat) * 0.55) * run.weather.wait;
  }

  /** The bite lands after the wait: the hook ring starts shrinking and the hookset opens. */
  function stepWait(dt) {
    if (run.phase !== PHASE_WAIT) return;
    run.waitTimer -= dt;
    if (run.waitTimer > 0) return;
    const rows = speciesRows(run.round).filter((r) => r.species.spot === run.spot);
    const row = pickWeighted(rows, random());
    const species = row.species;
    const sizeRoll = random();
    const grams = Math.round(species.grams[0] + sizeRoll * (species.grams[1] - species.grams[0]));
    const value = Math.max(1, Math.round((grams / 1000) * species.perKg));
    run.fish = { species, grams, value };
    run.phase = PHASE_HOOK;
    run.hookRing = CAST.hookShrink;
    run.hookTimer = 0;
    run.tension = FIGHT.startTension;
    run.staminaLeft = species.stamina;
    run.slack = 0;
    run.pull = 0;
    run.cycle = 0;
    run.quality = 'GOOD';
    run.fightPay = 0;
  }

  /** The ring shrinks; Space sets the hook. The nearer the perfect band, the better the quality. */
  function stepHook(dt, setNow) {
    if (run.phase !== PHASE_HOOK) return;
    run.hookTimer += dt;
    run.hookRing = CAST.hookShrink * (1 - run.hookTimer / CAST.hookSeconds);
    const ideal = CAST.hookShrink * (1 - CAST.perfectShare);
    // The hookset window by hook tier, narrowed by fog and widened by nothing.
    const window = HOOK_WINDOW[run.gear.hook] * run.weather.hook;
    if (setNow || run.hookRing <= 0) {
      const ring = Math.max(0, run.hookRing);
      const diff = Math.abs(ring - ideal);
      if (diff <= window / 2) {
        run.quality = 'PERFECT';
        run.perfects += 1;
        run.hook += 1;
      } else if (ring > ideal) {
        run.quality = 'EARLY';
      } else {
        run.quality = 'LATE';
      }
      run.phase = PHASE_FIGHT;
      run.pull = run.fish.species.strength;
      if (run.quality === 'PERFECT') run.toast = 'PERFECT HOOKSET';
    }
  }

  function lineStrength() {
    return LINE_STRENGTH[run.gear.line];
  }

  /**
   * One fight step. Reeling raises tension by the fish's pull minus the line's give and drains
   * the fish's stamina; letting go lowers tension and builds slack. Tension over the line
   * snaps it; slack over the limit slips the hook; stamina at zero lands the fish.
   */
  function stepFight(dt, reeling) {
    if (run.phase !== PHASE_FIGHT) return;
    const species = run.fish.species;
    run.cycle += species.speed * dt;
    const wave = (Math.sin(run.cycle) + 1) / 2;
    const staminaFactor = 0.3 + 0.7 * (run.staminaLeft / species.stamina);
    run.pull = species.strength * (0.4 + 0.6 * wave) * staminaFactor * run.weather.pull;
    // The fight pays by the second: the fish's rate, paid out only if it lands (a loss pays nothing).
    run.fightPay += species.pay * dt;
    if (reeling) {
      run.tension += (run.pull - FIGHT.relaxRate) * dt;
      // The band is the reel's window: inside it the line pulls at full strength, outside it the
      // fish gives less (the share is tension over this line's strength, the bar's own numbers).
      const share = run.tension / lineStrength();
      const inBand = share >= FIGHT.bandLow && share <= FIGHT.bandHigh;
      run.staminaLeft = Math.max(0, run.staminaLeft - REEL_DRAIN[run.gear.reel] * (inBand ? 1 : 0.55) * dt);
      run.slack = Math.max(0, run.slack - dt * 2);
    } else {
      run.tension -= FIGHT.relaxRate * 0.7 * dt;
      run.slack += dt;
    }
    run.tension = Math.max(0, run.tension);
    if (run.tension > lineStrength()) {
      loseFish(RESULT_SNAP);
      return;
    }
    if (run.slack > FIGHT.slackLimit) {
      loseFish(RESULT_SLACK);
      return;
    }
    if (run.staminaLeft <= 0) landFish();
  }

  function landFish() {
    const fish = run.fish;
    const q = QUALITY[run.quality] ?? QUALITY.GOOD;
    // The streak grows with the landing (a PERFECT hookset counts 2) and grades the payout.
    run.streak += run.quality === 'PERFECT' ? 2 : 1;
    run.bestStreak = Math.max(run.bestStreak, run.streak);
    const value = Math.round(run.fightPay * (q.permille / 1000) * strikeMultiplier(run.streak));
    run.fightPay = 0;
    run.bank += value;
    run.earned += value;
    run.roundBank += value;
    run.landed += 1;
    run.kills += 1;
    const rare = fish.species.rarity === 'RARE';
    if (rare) run.rareKills += 1;
    run.hook += 1;
    run.scale += rare ? 2 : 1;
    run.log.push({ round: run.round, cast: run.cast, species: fish.species.id, grams: fish.grams, value, quality: run.quality, streak: run.streak });
    if (!run.roundBest || value > run.roundBest.value) run.roundBest = { species: fish.species.name, grams: fish.grams, value };
    if (!run.codex[fish.species.id]) {
      run.codex[fish.species.id] = { count: 0, best: 0 };
      run.speciesSeen += 1;
    }
    run.codex[fish.species.id].count += 1;
    run.codex[fish.species.id].best = Math.max(run.codex[fish.species.id].best, fish.grams);
    run.result = run.quality;
    run.toast = `LANDED ${fish.species.name} ${fish.grams} g  $${(value / 100).toFixed(2)}`;
    run.bracket = bracketFor(run.hook, run.scale).tier;
    finishCast();
  }

  function loseFish(why) {
    run.lost += 1;
    run.streak = 0;
    run.fightPay = 0;
    run.result = why;
    run.toast = why === RESULT_SNAP ? 'LINE SNAPPED' : 'HOOK SLIPPED: SLACK';
    finishCast();
  }

  function finishCast() {
    run.cast += 1;
    // The bank moved: settle the delta now, so the header is never a cast behind the creel.
    run.delta = run.bank - run.ghostBank;
    run.phase = PHASE_LAND;
    if (run.cast >= CASTS_PER_ROUND) endRound();
  }

  function endRound() {
    const bracket = bracketFor(run.hook, run.scale);
    run.bracket = bracket.tier;
    // The bracket is paid: the same tier scale the ghost's gain adds, paid into the creel.
    const payout = TIER_SCALE[bracket.tier];
    run.bank += payout;
    run.earned += payout;
    run.roundBank += payout;
    run.payouts.push(payout);
    run.payoutTotal += payout;
    const gain = ghostGain(run.round, bracket.tier);
    run.ghostBank += gain;
    run.ghostTiers.push(bracket.tier);
    run.delta = run.bank - run.ghostBank;
    run.roundDone = true;
    run.roundSummary = {
      round: run.round,
      bank: run.roundBank,
      bracket: bracket.tier,
      score: bracket.score,
      payout,
      ghostGain: gain,
      ghostBank: run.ghostBank,
      delta: run.delta,
    };
    // One journal line a round, kept for the whole day: weather, takings, tier, race.
    run.journal.push({
      round: run.round,
      weather: run.weather.name,
      bank: run.roundBank,
      bracket: bracket.tier,
      payout,
      ghostGain: gain,
      delta: run.delta,
      best: run.roundBest,
      streak: run.bestStreak,
    });
    run.roundBest = null;
    run.phase = PHASE_LAND;
  }

  /** Leave the round summary. Returns false when the run is over (the last round ended). */
  function beginNextRound() {
    if (!run.roundDone) return false;
    if (run.round + 1 >= ROUNDS) {
      run.over = true;
      return false;
    }
    run.round += 1;
    run.cast = 0;
    run.roundBank = 0;
    run.roundDone = false;
    run.roundSummary = null;
    run.phase = PHASE_AIM;
    run.fish = null;
    run.result = '';
    run.weather = WEATHER[run.round % WEATHER.length];
    run.chosenLockedRound = -1;
    return true;
  }

  function buy(zone) {
    const tier = run.gear[zone];
    const item = GEAR[zone][tier + 1];
    if (!item || run.bank < item.cost) return false;
    run.bank -= item.cost;
    run.spent += item.cost;
    run.delta = run.bank - run.ghostBank;
    run.gear[zone] += 1;
    run.toast = `GEAR: ${item.name}`;
    return true;
  }

  function refreshBracket() {
    run.bracket = bracketFor(run.hook, run.scale).tier;
  }

  reset(1);
  return {
    run,
    reset,
    chooseSpot,
    startCast,
    stepPower,
    stepWait,
    stepHook,
    stepFight,
    beginNextRound,
    buy,
    refreshBracket,
  };
}
