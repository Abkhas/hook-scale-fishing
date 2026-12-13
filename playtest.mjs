// Headless playtest: drives the game's own run rules with the same autopilot the staged scenes
// use, across several seeds, and reports each day's bank, bracket, ghost race and end proof.
// Run: node playtest.mjs
import { CASTS_PER_ROUND, ROUNDS } from './game/src/config.js';
import { createRandom } from './game/src/rng.js';
import { createRun } from './game/src/run.js';
import { recomputeProof } from './game/src/math.js';
import { stageShot } from './game/src/shots.js';

const SEEDS = [1, 7, 42, 99, 1234];

for (const seed of SEEDS) {
  const api = createRun(createRandom(seed));
  stageShot('end', api, seed);
  const run = api.run;
  run.delta = run.bank - run.ghostBank;
  const proof = recomputeProof({
    log: run.log,
    bank: run.bank,
    spent: run.spent,
    earned: run.earned,
    hook: run.hook,
    scale: run.scale,
    bracket: run.bracket,
    rounds: ROUNDS,
    ghostTiers: run.ghostTiers,
    ghostBank: run.ghostBank,
    delta: run.delta,
    speciesSeen: run.speciesSeen,
    landed: run.landed,
    lost: run.lost,
    gear: run.gear,
    kills: run.kills,
    rareKills: run.rareKills,
    perfects: run.perfects,
  });
  const bad = proof.lines.filter((l) => !l.ok).map((l) => `${l.name} exp ${l.expected} found ${l.found}`);
  console.log(
    `seed ${String(seed).padStart(5)}  casts ${run.cast + run.round * CASTS_PER_ROUND}/${ROUNDS * CASTS_PER_ROUND}`,
    `bank $${(run.bank / 100).toFixed(2)}  land ${run.landed} lost ${run.lost}  bracket ${run.bracket}`,
    `ghost $${(run.ghostBank / 100).toFixed(2)}  delta ${run.delta >= 0 ? '+' : ''}$${(run.delta / 100).toFixed(2)}`,
    `codex ${run.speciesSeen}/8  proof ${proof.pass ? 'PASS' : 'FAIL ' + bad.join('; ')}`,
  );
}
