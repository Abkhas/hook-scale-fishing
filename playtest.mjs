// Headless playtest: drives the game's own run rules with the same autopilot the staged scenes
// use, across several seeds, and reports each day's bank, bracket, ghost race and end proof.
// The proof is also checked after every cast, the way the live PROOF chip checks it in the
// browser, so a line that only holds at the end would show here as a mid-run failure.
// Run: node playtest.mjs
import { CASTS_PER_ROUND, ROUNDS, SPECIES } from './game/src/config.js';
import { createRandom } from './game/src/rng.js';
import { createRun } from './game/src/run.js';
import { recomputeProof } from './game/src/math.js';
import { stageShot } from './game/src/shots.js';
import { recordDay, stageProfile, tierPoll } from './game/src/profile.js';

const SEEDS = [1, 7, 42, 99, 1234];

for (const seed of SEEDS) {
  const api = createRun(createRandom(seed));
  stageShot('end', api, seed);
  const run = api.run;
  run.delta = run.bank - run.ghostBank;
  const proof = recomputeProof(run);
  const bad = proof.lines.filter((l) => !l.ok).map((l) => `${l.name} exp ${l.expected} found ${l.found}`);
  // The career poll: each day folds in, and every tier's share must add up to the days sailed.
  const career = recordDay(stageProfile(3, { S: 1, A: 1, B: 1, C: 0 }), run);
  const poll = tierPoll(career);
  const pollOk = poll.total === career.days && Math.abs(poll.rows.reduce((s, r) => s + r.share, 0) - 1) < 1e-9;
  console.log(
    `seed ${String(seed).padStart(5)}  casts ${run.cast + run.round * CASTS_PER_ROUND}/${ROUNDS * CASTS_PER_ROUND}`,
    `bank $${(run.bank / 100).toFixed(2)}  land ${run.landed} lost ${run.lost}  bracket ${run.bracket}`,
    `ghost $${(run.ghostBank / 100).toFixed(2)}  delta ${run.delta >= 0 ? '+' : ''}$${(run.delta / 100).toFixed(2)}`,
    `codex ${run.speciesSeen}/${SPECIES.length}  proof ${proof.pass ? 'PASS' : 'FAIL ' + bad.join('; ')}`,
    `poll ${pollOk ? 'PASS' : 'FAIL'} ${poll.rows.map((r) => `${r.tier}${Math.round(r.share * 100)}%`).join(' ')}`,
  );
}

// Live proof: play one day cast by cast and check the proof after every resolved cast.
const api = createRun(createRandom(7));
let failures = 0;
let checked = 0;
let round = 0;
while (!api.run.over) {
  const run = api.run;
  if (run.roundDone) {
    if (!api.beginNextRound()) break;
    round += 1;
    continue;
  }
  if (run.phase === 'aim') api.startCast();
  else if (run.phase === 'power') api.stepPower(1 / 60, true);
  else if (run.phase === 'wait') api.stepWait(1 / 60);
  else if (run.phase === 'hook') api.stepHook(1 / 60, true);
  else if (run.phase === 'fight') api.stepFight(1 / 60, run.tension < 20);
  else if (run.phase === 'land') {
    const proof = recomputeProof(run);
    checked += 1;
    if (!proof.pass) {
      failures += 1;
      const bad = proof.lines.filter((l) => !l.ok).map((l) => `${l.name} exp ${l.expected} found ${l.found}`);
      if (failures <= 5) console.log(`live proof FAIL after cast ${checked}: ${bad.join('; ')}`);
    }
    run.phase = 'aim';
  }
}
console.log(`live proof: ${checked} casts checked, ${failures} failed`);
