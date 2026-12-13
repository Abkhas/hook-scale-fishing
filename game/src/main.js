// Boot and the one loop: input is read every frame, the run advances in fixed 1/60 s steps, and
// the renderer paints every zone. ?seed=N fixes the day. ?shot=cast|fork|end stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { ROUNDS, STEP } from './config.js';
import { createRandom } from './rng.js';
import {
  PHASE_AIM, PHASE_FIGHT, PHASE_HOOK, PHASE_LAND, PHASE_POWER, PHASE_WAIT, createRun,
} from './run.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { recomputeProof } from './math.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

window.addEventListener('error', (event) => {
  const status = document.getElementById('status');
  if (status) status.textContent = `ERROR ${event.message} at ${event.filename}:${event.lineno}`;
});

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const api = createRun(createRandom(seed));
const run = api.run;
const renderer = createRenderer(canvas);

/** Close the day: settle the delta and recompute the proof from the run's own log. */
function endRun() {
  run.delta = run.bank - run.ghostBank;
  run.proof = recomputeProof({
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
}

function newDay() {
  api.reset(Math.floor(Math.random() * 4294967296));
  screen = 'title';
}

let screen = 'title';

function handleInput(input) {
  const press = input.takePress();
  const picks = input.takePicks();
  const clicks = input.takeClicks();
  if (screen === 'title') {
    if (press) {
      screen = 'play';
      status.textContent = `Round 1 of ${ROUNDS}. Choose a spot with 1 or 2, then cast with Space.`;
    }
    return;
  }
  if (run.over) {
    if (press) newDay();
    return;
  }
  for (const pick of picks) {
    if (typeof pick === 'string') api.chooseSpot(pick);
    else if (pick.buy) api.buy(pick.buy);
  }
  for (const click of clicks) {
    // The fork's two rows and the shop's four rows are the mouse's targets.
    if (click.y >= 162 && click.y < 238 && click.x >= 648) {
      api.chooseSpot(click.y < 200 ? 'kelp' : 'wreck');
    } else if (click.x >= 406 && click.x < 830 && click.y >= 576 && click.y < 712) {
      const zone = ['rod', 'line', 'hook', 'reel'][Math.floor((click.y - 576) / 28)];
      if (zone) api.buy(zone);
    }
  }
  if (run.roundDone) {
    if (press) {
      const next = api.beginNextRound();
      if (!next) {
        endRun();
      }
    }
    return;
  }
  if (run.phase === PHASE_AIM) {
    if (press) api.startCast();
  } else if (run.phase === PHASE_POWER) {
    api.stepPower(STEP, press);
  } else if (run.phase === PHASE_WAIT) {
    api.stepWait(STEP);
  } else if (run.phase === PHASE_HOOK) {
    api.stepHook(STEP, press);
  } else if (run.phase === PHASE_FIGHT) {
    api.stepFight(STEP, input.reeling());
  } else if (run.phase === PHASE_LAND) {
    if (press) {
      run.phase = PHASE_AIM;
      api.startCast();
    }
  }
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    while (accumulator >= STEP) {
      handleInput(input);
      accumulator -= STEP;
    }
    renderer.draw(run, now / 1000, screen);
  }
  requestAnimationFrame(frame);
}

function runShot(name) {
  status.textContent = `stage ${name} start`;
  stageShot(name, api, seed);
  if (name === 'end') endRun();
  status.textContent = `stage ${name} staged`;
  // Keep repainting: a late resize event resets the canvas, and the screenshot may come after it.
  function paint() {
    requestAnimationFrame(paint);
    renderer.draw(run, 2.5, 'play');
    window.__shotReady = true;
    status.textContent = `stage ${name} painted`;
  }
  requestAnimationFrame(paint);
}

if (shot) runShot(shot);
else runGame();
