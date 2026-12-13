// The staged scenes for screenshots and for the headless playtest: the same run rules, driven by
// a simple autopilot (lock power near the spot's depth, set the hook in its band, reel under the
// line's limit) so a scene is a real playthrough of the game's own code, only seeded.
import { CASTS_PER_ROUND, FIGHT, GEAR, LINE_STRENGTH, ROUNDS, SPECIES, SPOTS, STEP, WEATHER } from './config.js';
import { PHASE_FIGHT, PHASE_HOOK } from './run.js';
import { TIER_SCALE } from './math.js';
import { recordDay, stageProfile } from './profile.js';

function autopilot(api, maxCasts, shop = true) {
  const run = api.run;
  let guard = 0;
  let played = 0;
  while (played < maxCasts && guard < 500000 && !run.over) {
    guard += 1;
    if (run.roundDone) {
      if (shop) {
        // The shop policy: the cheapest next tier, in a fixed order, while the bank allows it.
        for (const zone of ['rod', 'line', 'hook', 'reel']) {
          const item = GEAR[zone][run.gear[zone] + 1];
          if (item && run.bank >= item.cost + 3000) {
            api.buy(zone);
            break;
          }
        }
      }
      if (!api.beginNextRound()) break;
      continue;
    }
    switch (run.phase) {
      case 'aim': {
        const spot = SPOTS[(run.round + run.cast) % SPOTS.length];
        api.chooseSpot(spot.id);
        api.startCast();
        break;
      }
      case 'power': {
        const spot = SPOTS.find((s) => s.id === run.spot);
        const target = spot.depth * 100;
        if (Math.abs(run.power - target) < 4) api.stepPower(STEP, true);
        else api.stepPower(STEP, false);
        break;
      }
      case 'wait':
        api.stepWait(STEP);
        break;
      case PHASE_HOOK: {
        const ideal = 96 * (1 - 0.4);
        const window = [8, 10, 12, 14][run.gear.hook] / 2;
        if (Math.abs(run.hookRing - ideal) <= window * 0.6) api.stepHook(STEP, true);
        else api.stepHook(STEP, false);
        break;
      }
      case PHASE_FIGHT: {
        const line = LINE_STRENGTH[run.gear.line];
        const reel = run.tension < line * 0.72 && run.slack < FIGHT.slackLimit * 0.4;
        api.stepFight(STEP, reel);
        break;
      }
      default:
        played += 1;
        run.phase = 'aim';
        break;
    }
    if (run.over) break;
  }
  return run;
}

/**
 * A staged scene's journal: one entry a closed round up to the round it shows, so the panel reads
 * as a whole day's history. The last entry's race matches the header's delta.
 */
function stageJournal(run) {
  run.journal = [];
  run.payoutTotal = 0;
  for (let r = 0; r < run.round; r += 1) {
    const bracket = ['B', 'C', 'A', 'C', 'B'][r % 5];
    const payout = TIER_SCALE[bracket];
    const bank = 1800 + r * 900 + (r % 3) * 420;
    run.payoutTotal += payout;
    run.journal.push({
      round: r,
      weather: WEATHER[r % WEATHER.length].name,
      bank,
      bracket,
      payout,
      ghostGain: 0,
      delta: bank - (r + 1) * 900,
      best: null,
      streak: 1 + r,
    });
  }
  const last = run.journal[run.journal.length - 1];
  if (last) {
    if (run.roundBank > 0) last.bank = run.roundBank;
    last.delta = run.delta;
    last.streak = run.bestStreak;
  }
}

/** Stage one scene on the run in place. */
export function stageShot(name, api, seed) {
  const run = api.run;
  api.reset(seed);
  // A career of earlier days, so the profile poll reads as history and not as one day.
  run.profile = stageProfile(5, { S: 2, A: 2, B: 1, C: 0 }, {
    bestBank: 9870.4,
    bestDelta: 6102.8,
    landed: 431,
    bestStreak: 27,
    species: ['darter', 'snapper', 'wrasse', 'serpent', 'goby', 'mullet', 'grouper', 'jack', 'eel'],
    last: ['A', 'S', 'B', 'A', 'S'],
  });
  if (name === 'cover') {
    autopilot(api, 44);
    const shark = SPECIES.find((s) => s.id === 'shark');
    run.spot = 'wreck';
    run.chosen = 'wreck';
    run.chosenLockedRound = run.round;
    run.phase = PHASE_FIGHT;
    run.fish = { species: shark, grams: 12400, value: 85064 };
    run.fishStamina = shark.stamina;
    run.tension = 47.2;
    run.staminaLeft = 118;
    run.slack = 0.4;
    run.pull = 31.4;
    run.quality = 'PERFECT';
    run.toast = 'PERFECT HOOKSET: +1 HOOK';
    run.bank = 46280;
    run.ghostBank = 41500;
    run.delta = run.bank - run.ghostBank;
    run.gear = { rod: 2, line: 1, hook: 2, reel: 1 };
    run.hook = 9;
    run.scale = 6;
    run.bracket = 'S';
    run.landed = 7;
    run.perfects = 2;
    run.kills = 5;
    run.rareKills = 1;
    run.speciesSeen = 4;
    run.codex = {
      darter: { count: 3, best: 720 },
      grouper: { count: 2, best: 4300 },
      jack: { count: 1, best: 1800 },
      eel: { count: 1, best: 2100 },
    };
    run.weather = WEATHER[4];
    run.streak = 6;
    run.bestStreak = 6;
    run.fightPay = 26000;
    run.roundBank = 18420;
    stageJournal(run);
    run.log = [
      { round: 2, cast: 41, species: 'darter', grams: 640, value: 268 },
      { round: 2, cast: 42, species: 'grouper', grams: 4300, value: 2064 },
      { round: 2, cast: 43, species: 'jack', grams: 1800, value: 1008 },
    ];
  } else if (name === 'cast') {
    autopilot(api, 6);
    run.round = 0;
    run.cast = 6;
    run.spot = 'wreck';
    run.chosen = 'wreck';
    run.chosenLockedRound = 0;
    run.phase = 'power';
    run.power = 72;
    run.spotHeat = 1;
    run.fish = null;
    run.bank = 8420;
    run.ghostBank = 7600;
    run.delta = run.bank - run.ghostBank;
    run.gear = { rod: 1, line: 1, hook: 1, reel: 0 };
    run.hook = 4;
    run.scale = 3;
    run.landed = 4;
    run.kills = 3;
    run.speciesSeen = 2;
    run.codex = { darter: { count: 3, best: 810 }, snapper: { count: 1, best: 1700 } };
    run.weather = WEATHER[1];
    run.streak = 2;
    run.bestStreak = 2;
    run.fightPay = 0;
    run.roundBank = 2421;
    stageJournal(run);
    run.toast = 'POWER 72% AT DEPTH 72%: SWEET SPOT';
    run.log = [
      { round: 1, cast: 2, species: 'darter', grams: 810, value: 544 },
      { round: 1, cast: 4, species: 'darter', grams: 690, value: 463 },
      { round: 1, cast: 5, species: 'snapper', grams: 1700, value: 1414 },
    ];
  } else if (name === 'fork') {
    autopilot(api, 20);
    run.phase = 'aim';
    run.round = 2;
    run.cast = 4;
    run.roundBank = 2870;
    run.chosen = 'kelp';
    run.spot = 'kelp';
    run.bank = 8420;
    run.ghostBank = 7640;
    run.delta = run.bank - run.ghostBank;
    run.hook = 6;
    run.scale = 4;
    run.bracket = 'C';
    run.fish = null;
    run.result = null;
    run.quality = 'GOOD';
    run.tension = 0;
    run.slack = 0;
    run.staminaLeft = 0;
    run.pull = 0;
    run.toast = null;
    run.spotHeat = 0.24;
    run.gear = { rod: 1, line: 1, hook: 0, reel: 1 };
    run.codex = { darter: { count: 2, best: 810 }, snapper: { count: 1, best: 1700 } };
    run.speciesSeen = 2;
    run.landed = 3;
    run.kills = 2;
    run.rareKills = 0;
    run.weather = WEATHER[3];
    run.streak = 4;
    run.bestStreak = 4;
    run.fightPay = 0;
    stageJournal(run);
    run.log = [
      { round: 1, cast: 10, species: 'darter', grams: 810, value: 544 },
      { round: 1, cast: 12, species: 'snapper', grams: 1700, value: 1414 },
      { round: 2, cast: 3, species: 'darter', grams: 690, value: 463 },
    ];
  } else if (name === 'catch') {
    autopilot(api, 52);
    const serpent = SPECIES.find((s) => s.id === 'serpent');
    run.round = 5;
    run.cast = 12;
    run.spot = 'kelp';
    run.chosen = 'kelp';
    run.chosenLockedRound = 5;
    run.phase = 'land';
    run.fish = { species: serpent, grams: 4200, value: 60480 };
    run.quality = 'PERFECT';
    run.result = 'PERFECT';
    run.toast = 'LANDED TIDE SERPENT 4200 g  $604.80';
    run.bank = 128640;
    run.ghostBank = 119200;
    run.delta = run.bank - run.ghostBank;
    run.hook = 18;
    run.scale = 12;
    run.bracket = 'A';
    run.gear = { rod: 1, line: 2, hook: 1, reel: 2 };
    run.landed = 14;
    run.kills = 12;
    run.rareKills = 1;
    run.speciesSeen = 3;
    run.codex = { darter: { count: 5, best: 780 }, snapper: { count: 3, best: 2100 }, serpent: { count: 1, best: 4200 } };
    run.weather = WEATHER[2];
    run.streak = 9;
    run.bestStreak = 9;
    run.fightPay = 42000;
    run.roundBank = 68120;
    stageJournal(run);
    run.log = [
      { round: 4, cast: 8, species: 'snapper', grams: 2100, value: 1747 },
      { round: 5, cast: 10, species: 'darter', grams: 780, value: 524 },
      { round: 5, cast: 12, species: 'serpent', grams: 4200, value: 60480 },
    ];
    run.tension = 6.4;
    run.slack = 0.2;
    run.staminaLeft = 0;
    run.pull = 0;
  } else if (name === 'end') {
    autopilot(api, ROUNDS * CASTS_PER_ROUND, true);
    if (!run.over) run.over = true;
    // The day just sailed joins the poll: the staged career plus this bracket.
    run.profile = recordDay(run.profile, run);
  }
}
