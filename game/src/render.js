// Everything drawn, one zone at a time on the fixed 1280x720 field: the water behind it all,
// the header and spec strip, the live cast hero (spot heat, power ring, hook ring, tension and
// stamina with exact numbers), the priced fork, the one odds table, the ghost creel race, the
// creel, the gear shop, the codex, and the end proof. Bright, dense and legible: every zone is
// on the field at once, and nothing is a modal.
import {
  BRACKET, CAST, CASTS_PER_ROUND, FIELD, FIGHT, FONT, GEAR, GEAR_ZONES, GHOST_BASE, HOOK_WINDOW,
  LINE_STRENGTH, PALETTE, ROUNDS, SPOTS, SPECIES, STRIKE, WEATHER,
} from './config.js';
import {
  LAND_RATE, TIER_SCALE, bracketBands, bracketFor, evPerCast, forkPrices, ghostGain, meanFishValue,
  oddsFor, specCounts, strikeGrade, strikeMultiplier,
} from './math.js';
import { drawBubbles, drawFish, drawKelp, drawWreck } from './fishart.js';
import { tierPoll } from './profile.js';

const W = FIELD.width;
const H = FIELD.height;

function font(ctx, size, weight = '400') {
  ctx.font = `${weight} ${size}px ${FONT}`;
}

export function fmtMoney(cents) {
  const sign = cents < 0 ? '-' : '';
  const v = Math.abs(cents) / 100;
  const whole = Math.floor(v);
  const frac = Math.round((v - whole) * 100);
  return `${sign}$${whole.toLocaleString('en-US')}.${String(frac).padStart(2, '0')}`;
}

function fmtSigned(cents) {
  return `${cents >= 0 ? '+' : ''}${fmtMoney(cents)}`;
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(7, 36, 46, 0.8)';
  ctx.strokeStyle = 'rgba(92, 225, 230, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  if (title) {
    font(ctx, 12, '700');
    ctx.fillStyle = PALETTE.cyan;
    ctx.fillText(title, x + 12, y + 20);
  }
}

function bar(ctx, x, y, w, h, share, color, label, value, band) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(0, Math.min(1, share)) * w, h, 4);
  ctx.fill();
  // A safe band, drawn as two exact edge marks over the bar: the zone between them is the window.
  if (band) {
    ctx.fillStyle = 'rgba(200, 245, 90, 0.95)';
    for (const edge of band) {
      ctx.fillRect(x + Math.max(0, Math.min(1, edge)) * w - 1, y - 2, 2, h + 4);
    }
  }
  if (label) {
    font(ctx, 11, '700');
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(label, x, y - 5);
    if (value) {
      ctx.textAlign = 'right';
      ctx.fillText(value, x + w, y - 5);
      ctx.textAlign = 'left';
    }
  }
}

function chip(ctx, x, y, text, color) {
  font(ctx, 11, '700');
  const w = ctx.measureText(text).width + 14;
  ctx.fillStyle = 'rgba(7, 36, 46, 0.7)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 20, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillText(text, x + 7, y + 14);
  return w + 6;
}

function water(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, 96);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 96);
  // The sun sits on the horizon and its glow falls into the water below it.
  const glow = ctx.createRadialGradient(1150, 96, 10, 1150, 96, 360);
  glow.addColorStop(0, 'rgba(255, 243, 196, 0.7)');
  glow.addColorStop(1, 'rgba(255, 243, 196, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(790, 0, 490, 456);
  const sea = ctx.createLinearGradient(0, 96, 0, H);
  sea.addColorStop(0, PALETTE.waterTop);
  sea.addColorStop(0.3, PALETTE.waterMid);
  sea.addColorStop(1, PALETTE.waterDeep);
  ctx.fillStyle = sea;
  ctx.fillRect(0, 96, W, H - 96);
  ctx.fillStyle = 'rgba(255, 233, 168, 0.75)';
  ctx.beginPath();
  ctx.arc(1150, 96, 22, Math.PI, Math.PI * 2);
  ctx.fill();
  // Light shafts: wide, faint wedges leaning from the surface into the dark.
  for (let i = 0; i < 4; i += 1) {
    const x = 200 + i * 290 + Math.sin(t * 0.3 + i) * 14;
    const shaft = ctx.createLinearGradient(x, 96, x + 100, 600);
    shaft.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
    shaft.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(x, 96);
    ctx.lineTo(x + 54, 96);
    ctx.lineTo(x + 160, 600);
    ctx.lineTo(x + 40, 600);
    ctx.closePath();
    ctx.fill();
  }
  // Swell lines near the surface get fainter with depth.
  for (let i = 0; i < 7; i += 1) {
    const y = 130 + i * 82;
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0.03, 0.12 - i * 0.014)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const wy = y + Math.sin(x * 0.012 + t * 1.2 + i) * 6;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  for (let i = 0; i < 5; i += 1) {
    const x = ((i * 263 + t * 14) % (W + 200)) - 100;
    ctx.beginPath();
    ctx.ellipse(x, 250 + i * 90, 60, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawBubbles(ctx, t, W, H);
  drawKelp(ctx, 120, 700, 150, t, 'rgba(126, 217, 87, 0.35)');
  drawKelp(ctx, 560, 712, 120, t + 1, 'rgba(126, 217, 87, 0.25)');
  drawKelp(ctx, 380, 716, 90, t + 2, 'rgba(126, 217, 87, 0.18)');
  drawWreck(ctx, 1210, 712, t, 'rgba(201, 106, 61, 0.3)');
}

/** The round's weather on the water: rain streaks, fog banks, a wind-blown swell or a hard sun. */
function weatherFX(ctx, t, weather) {
  if (!weather) return;
  if (weather.id === 'rain') {
    ctx.strokeStyle = 'rgba(191, 239, 255, 0.35)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 60; i += 1) {
      const x = ((i * 173 + t * 260) % (W + 120)) - 60;
      const y = 100 + ((i * 97 + t * 620) % 560);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 20);
      ctx.stroke();
    }
  } else if (weather.id === 'fog') {
    for (let i = 0; i < 4; i += 1) {
      const y = 160 + i * 130 + Math.sin(t * 0.2 + i) * 10;
      const fog = ctx.createLinearGradient(0, y - 50, 0, y + 50);
      fog.addColorStop(0, 'rgba(253, 246, 223, 0)');
      fog.addColorStop(0.5, 'rgba(253, 246, 223, 0.13)');
      fog.addColorStop(1, 'rgba(253, 246, 223, 0)');
      ctx.fillStyle = fog;
      ctx.fillRect(0, y - 50, W, 100);
    }
  } else if (weather.id === 'crosswind' || weather.id === 'swell') {
    const amp = weather.id === 'swell' ? 14 : 8;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      const y = 140 + i * 120;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 16) {
        const wy = y + Math.sin(x * 0.01 + t * (2.2 + i) + i) * amp;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
  } else {
    const glow = ctx.createRadialGradient(1150, 96, 10, 1150, 96, 420);
    glow.addColorStop(0, 'rgba(255, 243, 196, 0.3)');
    glow.addColorStop(1, 'rgba(255, 243, 196, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(760, 0, 520, 516);
  }
}

function header(ctx, run) {
  ctx.fillStyle = 'rgba(7, 36, 46, 0.92)';
  ctx.fillRect(0, 0, W, 96);
  ctx.fillStyle = PALETTE.cream;
  font(ctx, 26, '800');
  ctx.fillText('HOOK', 20, 34);
  const hw = ctx.measureText('HOOK').width;
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText('&', 20 + hw + 8, 34);
  const aw = ctx.measureText('&').width;
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('SCALE', 20 + hw + aw + 16, 34);
  font(ctx, 11, '700');
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`A FISHING DAY IN ${ROUNDS} ROUNDS`, 20, 52);
  const bracket = bracketFor(run.hook, run.scale);
  const nextBand = [...BRACKET.tiers].reverse().find((band) => band.min > bracket.score);
  font(ctx, 13, '700');
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText(`ROUND ${run.round + 1}/${ROUNDS}`, 250, 32);
  ctx.fillText(`CAST ${Math.min(run.cast + (run.phase === 'aim' ? 1 : 0), CASTS_PER_ROUND)}/${CASTS_PER_ROUND}`, 250, 52);
  ctx.fillStyle = PALETTE.gold;
  const nextText = nextBand ? `  NEXT ${nextBand.tier} AT ${nextBand.min} (+${nextBand.min - bracket.score})` : '  TOP TIER';
  ctx.fillText(`BRACKET ${bracket.tier}  ${bracket.score} = HOOK ${run.hook} + SCALE ${run.scale}${nextText}`, 250, 74);
  ctx.textAlign = 'right';
  font(ctx, 20, '800');
  ctx.fillStyle = PALETTE.lime;
  ctx.fillText(`BANK ${fmtMoney(run.bank)}`, W - 20, 32);
  font(ctx, 13, '700');
  ctx.fillStyle = run.delta >= 0 ? PALETTE.green : PALETTE.coral;
  ctx.fillText(`GHOST ${fmtMoney(run.ghostBank)}  DELTA ${fmtSigned(run.delta)}`, W - 20, 52);
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`SEED ${run.seed}   GEAR ${GEAR_ZONES.reduce((s, z) => s + run.gear[z] + 1, 0)}/16   DAY ${(run.profile?.days ?? 0) + 1}`, W - 20, 72);
  ctx.textAlign = 'left';
}

function specStrip(ctx, run) {
  const counts = specCounts(run.speciesSeen, ROUNDS, CASTS_PER_ROUND);
  let x = 20;
  const y = 104;
  x += chip(ctx, x, y, `SPECIES ${counts.species}`, PALETTE.cyan);
  x += chip(ctx, x, y, `SPOTS ${counts.spots}`, PALETTE.cyan);
  x += chip(ctx, x, y, `GEAR ${counts.gear}`, PALETTE.cyan);
  x += chip(ctx, x, y, `ROUNDS ${counts.rounds}`, PALETTE.cyan);
  x += chip(ctx, x, y, `CASTS ${counts.casts}`, PALETTE.cyan);
  x += chip(ctx, x, y, `TIDE ${counts.tide}`, PALETTE.cyan);
  x += chip(ctx, x, y, `WEATHER ${run.weather.name}`, PALETTE.coral);
  x += chip(ctx, x, y, `CODEX ${counts.codex}`, PALETTE.gold);
  x += chip(ctx, x, y, `LINE ${LINE_STRENGTH[run.gear.line]} N`, PALETTE.coral);
  const proof = run.proof;
  chip(ctx, x, y, `PROOF ${proof ? (proof.pass ? 'PASS' : 'FAIL') : 'PENDING'}`, proof ? (proof.pass ? PALETTE.green : PALETTE.red) : PALETTE.muted);
}

function hero(ctx, run, t) {
  const x = 16;
  const y = 134;
  const w = 620;
  const h = 406;
  panel(ctx, x, y, w, h, 'LIVE CAST   SPACE: CAST / LOCK / HOOK / REEL (HOLD)');
  const spot = SPOTS.find((s) => s.id === run.spot);
  font(ctx, 14, '800');
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText(spot.name, x + 12, y + 42);
  font(ctx, 11, '700');
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`DEPTH ${Math.round(spot.depth * 100)}%   RISK ${spot.risk}`, x + 12, y + 58);

  // Spot heat: the cast's power against the spot's sweet spot, with the exact share.
  bar(ctx, x + 12, y + 82, 220, 8, run.spotHeat, PALETTE.lime, 'SPOT HEAT', `${Math.round(run.spotHeat * 100)}%`);
  // The graded strike streak beside it: the grade, the exact multiplier, the bands.
  font(ctx, 12, '800');
  ctx.fillStyle = run.streak >= 10 ? PALETTE.gold : run.streak >= 6 ? PALETTE.coral : run.streak >= 3 ? PALETTE.lime : PALETTE.muted;
  ctx.fillText(`STRIKE ${run.streak} ${strikeGrade(run.streak)} x${strikeMultiplier(run.streak).toFixed(2)}`, x + 250, y + 90);
  font(ctx, 9, '700');
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(STRIKE.grades.filter((g) => g.min > 0).reverse().map((g) => `${g.min} ${g.name}`).join('  '), x + 250, y + 104);

  // The rod and the line: one line from the rod tip to the fish. It sags with slack, pulls
  // straight with tension, and turns gold then red as it leaves its band and nears the snap.
  const lineMax = LINE_STRENGTH[run.gear.line];
  const tense = Math.min(1, run.tension / lineMax);
  const slackShare = Math.min(1, run.slack / FIGHT.slackLimit);
  const rodX = x + 16;
  const rodY = y + 330;
  const tipX = x + 88;
  const tipY = y + 266;
  const rodLen = Math.hypot(tipX - rodX, tipY - rodY);
  const ux = (tipX - rodX) / rodLen;
  const uy = (tipY - rodY) / rodLen;
  const nx = -uy;
  const ny = ux;
  // The pole tapers from the grip to the tip; the guides sit along it and the reel at the grip.
  ctx.fillStyle = PALETTE.rust;
  ctx.beginPath();
  ctx.moveTo(rodX + nx * 5, rodY + ny * 5);
  ctx.lineTo(tipX + nx * 1.2, tipY + ny * 1.2);
  ctx.lineTo(tipX - nx * 1.2, tipY - ny * 1.2);
  ctx.lineTo(rodX - nx * 5, rodY - ny * 5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(253, 246, 223, 0.75)';
  ctx.lineWidth = 1.4;
  for (let i = 1; i <= 3; i += 1) {
    const gx = rodX + ux * rodLen * (i / 4);
    const gy = rodY + uy * rodLen * (i / 4);
    ctx.beginPath();
    ctx.arc(gx, gy, 4.2 - i * 0.7, 0, Math.PI * 2);
    ctx.stroke();
  }
  const reelX = rodX + ux * 18 - nx * 9;
  const reelY = rodY + uy * 18 - ny * 9;
  ctx.fillStyle = PALETTE.panel2;
  ctx.beginPath();
  ctx.arc(reelX, reelY, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(reelX, reelY, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(reelX + 2, reelY + 7);
  ctx.lineTo(reelX + 9, reelY + 13);
  ctx.stroke();
  const sag = 26 + 78 * slackShare - 22 * tense;
  ctx.strokeStyle = tense > 0.9 ? PALETTE.red : tense > FIGHT.bandHigh ? PALETTE.gold : PALETTE.cream;
  ctx.lineWidth = 2 + tense * 2;
  // The fish faces the rod, so the line meets its mouth, not its flank.
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.quadraticCurveTo((tipX + x + 274) / 2, (tipY + y + 156) / 2 + sag, x + 274, y + 156);
  ctx.stroke();

  const cx = x + 150;
  const cy = y + 240;

  // The power ring: a sweeping arc around the ring, the marker at the spot's depth. In aim
  // only the depth marker shows; the ring itself appears once the cast starts.
  if (run.phase === 'power' || run.phase === 'aim') {
    if (run.phase === 'power') {
      ctx.strokeStyle = 'rgba(253, 246, 223, 0.25)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(cx, cy, 104, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.cyan;
      ctx.beginPath();
      ctx.arc(cx, cy, 104, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * run.power) / 100);
      ctx.stroke();
    }
    const target = -Math.PI / 2 + Math.PI * 2 * spot.depth;
    ctx.strokeStyle = PALETTE.lime;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(target) * 92, cy + Math.sin(target) * 92);
    ctx.lineTo(cx + Math.cos(target) * 116, cy + Math.sin(target) * 116);
    ctx.stroke();
  }

  // The hook ring: shrinks from the outside in; the band is the hookset window.
  if (run.phase === 'hook') {
    const ideal = CAST.hookShrink * (1 - CAST.perfectShare);
    const band = HOOK_WINDOW[run.gear.hook] / 2;
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.5)';
    ctx.lineWidth = Math.max(3, band * 2);
    ctx.beginPath();
    ctx.arc(cx, cy, ideal, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.cream;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(1, run.hookRing), 0, Math.PI * 2);
    ctx.stroke();
    font(ctx, 12, '800');
    ctx.fillStyle = PALETTE.gold;
    ctx.textAlign = 'center';
    ctx.fillText('SPACE: SET THE HOOK', cx, cy + 130);
    ctx.textAlign = 'left';
  }

  // The bite reads at the bait: rings spread from it while the bite is coming and on the hookset.
  if (run.phase === 'wait' || run.phase === 'hook') {
    const speed = run.phase === 'hook' ? 2.6 : 1.4;
    for (let i = 0; i < 2; i += 1) {
      const pulse = (t * speed + i * 0.5) % 1;
      ctx.strokeStyle = `rgba(253, 246, 223, ${0.45 * (1 - pulse)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + 300, y + 150, 26 + pulse * 54, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // The fish on the line: the hooked species, or a shadow in the water while waiting.
  if (run.fish) {
    drawFish(ctx, run.fish.species, x + 300, y + 150, 96, t, true);
    // A landed fish carries its weight and worth in a tag over it, for the cast's last breath.
    const last = run.log[run.log.length - 1];
    if (run.phase === 'land' && last) {
      // The splash: a ring spreading from the water line and droplets thrown up, both phased by t.
      const p = (t * 1.2) % 1;
      ctx.strokeStyle = `rgba(253, 246, 223, ${0.55 * (1 - p)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x + 300, y + 150 + 34, 18 + p * 58, 7 + p * 20, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 7; i += 1) {
        const a = -Math.PI / 2 + (i - 3) * 0.34;
        const d = 26 + p * 64;
        ctx.fillStyle = `rgba(92, 225, 230, ${0.75 * (1 - p)})`;
        ctx.beginPath();
        ctx.arc(x + 300 + Math.cos(a) * d, y + 150 + 30 + Math.sin(a) * d * 0.7 - p * 12, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      font(ctx, 13, '800');
      const tag = `${last.grams} g  ${fmtMoney(last.value)}`;
      const tw = ctx.measureText(tag).width + 20;
      ctx.fillStyle = 'rgba(7, 36, 46, 0.85)';
      ctx.strokeStyle = PALETTE.lime;
      ctx.lineWidth = 1;
      // The tag sits high in the panel's sky, clear of a serpent's swaying body.
      ctx.beginPath();
      ctx.roundRect(x + 300 - tw / 2, y + 44, tw, 24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.lime;
      ctx.textAlign = 'center';
      ctx.fillText(tag, x + 300, y + 61);
      ctx.textAlign = 'left';
    }
  } else {
    const shadow = SPECIES.find((s) => s.spot === run.spot) ?? SPECIES[0];
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.filter = 'grayscale(1) brightness(0.4)';
    drawFish(ctx, { ...shadow, body: '#07242e', fin: '#0b2f3c' }, x + 300, y + 150, 88, t + 1, true);
    ctx.restore();
  }

  // The fight: tension against the line, stamina against the fish, slack against the hook.
  const bx = x + 330;
  const bw = 270;
  let by = y + 240;
  bar(ctx, bx, by, bw, 10, run.tension / LINE_STRENGTH[run.gear.line], PALETTE.red, `TENSION N  BAND ${(FIGHT.bandLow * LINE_STRENGTH[run.gear.line]).toFixed(1)}-${(FIGHT.bandHigh * LINE_STRENGTH[run.gear.line]).toFixed(1)}`, `${run.tension.toFixed(1)} / ${LINE_STRENGTH[run.gear.line]}`, [FIGHT.bandLow, FIGHT.bandHigh]);
  by += 38;
  bar(ctx, bx, by, bw, 10, run.staminaLeft / (run.fish ? run.fish.species.stamina : 100), PALETTE.cyan, 'STAMINA', `${run.staminaLeft.toFixed(0)} / ${run.fish ? run.fish.species.stamina : 100}`);
  by += 38;
  bar(ctx, bx, by, bw, 10, run.slack / FIGHT.slackLimit, PALETTE.gold, 'SLACK S', `${run.slack.toFixed(1)} / ${FIGHT.slackLimit.toFixed(1)}`);
  by += 30;
  font(ctx, 12, '700');
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText(`FISH PULL ${run.pull.toFixed(1)} N   QUALITY ${run.quality}   PAY ${fmtMoney(Math.round(run.fightPay))}`, bx, by);
  font(ctx, 11, '700');
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('HOLD SPACE: REEL   RELEASE: GIVE LINE', bx, by + 20);

  // Prompts and the toast.
  font(ctx, 16, '800');
  ctx.fillStyle = PALETTE.gold;
  let prompt = '';
  if (run.phase === 'aim') prompt = 'PRESS SPACE: CAST';
  else if (run.phase === 'power') prompt = `SPACE: LOCK POWER  ${Math.round(run.power)}%`;
  else if (run.phase === 'wait') prompt = 'WAITING FOR A BITE...';
  else if (run.phase === 'land') prompt = run.roundDone ? 'SPACE: NEXT ROUND' : run.result ? `${run.result}  SPACE: CAST` : '';
  if (prompt) ctx.fillText(prompt, x + 12, y + h - 48);
  font(ctx, 12, '700');
  ctx.fillStyle = PALETTE.cream;
  if (run.toast) ctx.fillText(run.toast, x + 12, y + h - 24);

  // The round summary sits in the hero when a round ends, never as a modal.
  if (run.roundDone && !run.over) {
    const s = run.roundSummary;
    ctx.fillStyle = 'rgba(7, 36, 46, 0.92)';
    ctx.beginPath();
    ctx.roundRect(x + 330, y + 96, 276, 130, 8);
    ctx.fill();
    font(ctx, 14, '800');
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(`ROUND ${s.round + 1} CLOSED`, x + 344, y + 120);
    font(ctx, 12, '700');
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(`ROUND BANK ${fmtMoney(s.bank)}`, x + 344, y + 142);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(`BRACKET ${s.bracket} (${s.score}) PAID +${fmtMoney(s.payout)}`, x + 344, y + 162);
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(`GHOST GAIN ${fmtMoney(s.ghostGain)}`, x + 344, y + 182);
    ctx.fillStyle = s.delta >= 0 ? PALETTE.green : PALETTE.coral;
    ctx.fillText(`RACE DELTA ${fmtSigned(s.delta)}`, x + 344, y + 202);
  }
}

function fork(ctx, run) {
  const x = 648;
  const y = 134;
  const w = 616;
  const h = 132;
  panel(ctx, x, y, w, h, 'PRICED FORK   EXACT EV A CAST   [1] / [2] CHOOSE');
  const chosen = run.chosen;
  const { prices, best } = forkPrices(run.round);
  SPOTS.forEach((spot, i) => {
    const price = prices[i];
    const ry = y + 28 + i * 38;
    const isChosen = chosen === spot.id;
    ctx.fillStyle = isChosen ? 'rgba(200, 245, 90, 0.12)' : 'rgba(255, 93, 93, 0.08)';
    ctx.beginPath();
    ctx.roundRect(x + 10, ry, w - 20, 32, 6);
    ctx.fill();
    font(ctx, 13, '800');
    ctx.fillStyle = isChosen ? PALETTE.lime : PALETTE.muted;
    ctx.fillText(`${i + 1}. ${spot.name}`, x + 20, ry + 21);
    font(ctx, 12, '700');
    ctx.textAlign = 'right';
    ctx.fillStyle = isChosen ? PALETTE.cream : PALETTE.muted;
    const gap = price.margin === 0 ? 'BEST' : `${fmtSigned(price.margin)}`;
    ctx.fillText(`EV ${fmtMoney(price.ev)} / CAST  ${gap}`, x + w - 20, ry + 21);
    ctx.textAlign = 'left';
    if (isChosen) {
      font(ctx, 11, '800');
      ctx.fillStyle = PALETTE.lime;
      ctx.fillText('CASTING', x + 210, ry + 21);
    } else {
      ctx.strokeStyle = 'rgba(255, 93, 93, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 172, ry + 16);
      ctx.lineTo(x + 316, ry + 16);
      ctx.stroke();
      font(ctx, 10, '800');
      ctx.fillStyle = PALETTE.red;
      ctx.fillText('PASSED (STUB)', x + 326, ry + 20);
    }
  });
  font(ctx, 10, '700');
  ctx.fillStyle = PALETTE.muted;
  const bestSpot = SPOTS.find((s) => s.id === best);
  const castSpot = SPOTS.find((s) => s.id === chosen) ?? bestSpot;
  const castMargin = prices[SPOTS.indexOf(castSpot)]?.margin ?? 0;
  ctx.fillText(`BEST: ${bestSpot.name} EV ${fmtMoney(evPerCast(best, run.round))}   CAST: ${castSpot.name} ${castMargin === 0 ? 'OPTIMAL' : fmtSigned(castMargin)}   THE PASSED ROW IS A STUB: NO PAY`, x + 16, y + h - 8);
  const bands = bracketBands();
  const bandText = bands.map((band) => `${band.tier}>=${band.min} (+${fmtMoney(band.ghost)})`).join('  ');
  font(ctx, 10, '700');
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`BRACKET = HOOK + SCALE   ${bandText}`, x + 16, y + h - 22);
}

function oddsTable(ctx, run) {
  const x = 648;
  const y = 266;
  const w = 616;
  const h = 164;
  panel(ctx, x, y, w, h, 'ODDS TABLE   EXACT MATH   WEIGHT / SHARE');
  SPOTS.forEach((spot, col) => {
    const cx = x + 16 + col * 300;
    const rows = oddsFor(spot.id, run.round);
    font(ctx, 10, '800');
    ctx.fillStyle = col === 0 ? PALETTE.kelp : PALETTE.coral;
    ctx.fillText(spot.name, cx, y + 36);
    font(ctx, 8, '700');
    ctx.fillStyle = PALETTE.muted;
    ctx.textAlign = 'right';
    ctx.fillText('W', cx + 160, y + 36);
    ctx.fillText('SHARE', cx + 212, y + 36);
    ctx.fillText('%', cx + 268, y + 36);
    ctx.textAlign = 'left';
    rows.forEach((row, i) => {
      const ry = y + 50 + i * 13;
      font(ctx, 9, '700');
      ctx.fillStyle = spot.id === run.spot ? PALETTE.cream : PALETTE.muted;
      ctx.fillText(row.species.name, cx, ry);
      ctx.textAlign = 'right';
      ctx.fillStyle = PALETTE.cream;
      ctx.fillText(String(row.weight), cx + 160, ry);
      ctx.fillText(row.share.toFixed(3), cx + 212, ry);
      ctx.fillText(row.percent.toFixed(1), cx + 268, ry);
      ctx.textAlign = 'left';
    });
    // The EV is shown as what it is: the odds-weighted mean fish value x the spot's land rate.
    font(ctx, 9, '700');
    ctx.fillStyle = col === 0 ? PALETTE.kelp : PALETTE.coral;
    ctx.fillText(`EV ${fmtMoney(evPerCast(spot.id, run.round))} = ${fmtMoney(meanFishValue(spot.id, run.round))} x ${LAND_RATE[spot.id].toFixed(2)}`, cx, y + h - 20);
  });
  font(ctx, 8, '400');
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`SHARE = WEIGHT / SPOT TOTAL    % = 100 x SHARE    TIDE MOVES EACH ROUND    ${run.weather.name}: BITE x${run.weather.wait} PULL x${run.weather.pull} HEAT x${run.weather.heat} HOOK x${run.weather.hook}`, x + 16, y + h - 7);
}

function ghost(ctx, run) {
  const x = 648;
  const y = 438;
  const w = 616;
  const h = 100;
  panel(ctx, x, y, w, h, 'GHOST CREEL RACE   EXACT DELTA');
  font(ctx, 12, '800');
  ctx.fillStyle = PALETTE.lime;
  ctx.fillText(`YOU    ${fmtMoney(run.bank)}`, x + 16, y + 42);
  ctx.fillStyle = PALETTE.coral;
  ctx.fillText(`GHOST  ${fmtMoney(run.ghostBank)}`, x + 16, y + 60);
  font(ctx, 16, '800');
  ctx.fillStyle = run.delta >= 0 ? PALETTE.green : PALETTE.red;
  ctx.fillText(`DELTA  ${fmtSigned(run.delta)}`, x + 16, y + 84);
  const raceW = 300;
  const max = Math.max(run.bank, run.ghostBank, 1);
  bar(ctx, x + 290, y + 34, raceW, 10, run.bank / max, PALETTE.lime, 'YOU', fmtMoney(run.bank));
  bar(ctx, x + 290, y + 66, raceW, 10, run.ghostBank / max, PALETTE.coral, 'GHOST', fmtMoney(run.ghostBank));
  // The ghost's next gain, as its formula: the round's base plus the tier's scale.
  if (!run.over) {
    const tier = bracketFor(run.hook, run.scale).tier;
    const nextGain = ghostGain(run.round + 1, tier);
    font(ctx, 10, '700');
    ctx.fillStyle = PALETTE.muted;
    ctx.textAlign = 'right';
    ctx.fillText(`NEXT GHOST +${fmtMoney(nextGain)} = BASE ${fmtMoney(GHOST_BASE[(run.round + 1) % GHOST_BASE.length])} + ${tier} ${fmtMoney(TIER_SCALE[tier])}`, x + w - 16, y + 92);
    ctx.textAlign = 'left';
  }
}

function creel(ctx, run) {
  const x = 16;
  const y = 546;
  const w = 288;
  const h = 166;
  panel(ctx, x, y, w, h, 'CREEL   LANDED / LOST');
  font(ctx, 12, '700');
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText(`${run.landed} LANDED   ${run.lost} LOST   ${run.kills} KEPT`, x + 12, y + 40);
  const recent = run.log.slice(-4);
  recent.forEach((entry, i) => {
    const species = SPECIES.find((s) => s.id === entry.species);
    const ry = y + 62 + i * 24;
    if (species) drawFish(ctx, species, x + 22, ry - 4, 26, i, false);
    font(ctx, 11, '700');
    ctx.fillStyle = species && species.rarity === 'RARE' ? PALETTE.gold : PALETTE.cream;
    ctx.fillText(species ? species.name : entry.species, x + 44, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.lime;
    ctx.fillText(`${entry.grams} g  ${fmtMoney(entry.value)}`, x + w - 12, ry);
    ctx.textAlign = 'left';
  });
  if (recent.length === 0) {
    font(ctx, 11, '400');
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('NO FISH IN THE CREEL YET', x + 12, y + 66);
  }
}

function gearShop(ctx, run) {
  const x = 316;
  const y = 546;
  const w = 340;
  const h = 166;
  panel(ctx, x, y, w, h, 'GEAR ZONES   [Q] [W] [E] [R]');
  GEAR_ZONES.forEach((zone, i) => {
    const ry = y + 42 + i * 28;
    const tier = run.gear[zone];
    const item = GEAR[zone][tier];
    const next = GEAR[zone][tier + 1];
    font(ctx, 12, '800');
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(zone.toUpperCase(), x + 12, ry);
    font(ctx, 11, '700');
    ctx.fillStyle = PALETTE.cyan;
    ctx.fillText(item.name, x + 84, ry);
    ctx.textAlign = 'right';
    if (next) {
      ctx.fillStyle = run.bank >= next.cost ? PALETTE.lime : PALETTE.muted;
      ctx.fillText(`NEXT ${next.name} ${fmtMoney(next.cost)}`, x + w - 12, ry);
    } else {
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText('MAX TIER', x + w - 12, ry);
    }
    ctx.textAlign = 'left';
  });
}

function codex(ctx, run) {
  const x = 668;
  const y = 546;
  const w = 288;
  const h = 166;
  panel(ctx, x, y, w, h, 'CODEX   SPECIES SEEN');
  SPECIES.forEach((species, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const ex = x + 10 + col * 138;
    const ey = y + 36 + row * 21;
    const known = run.codex[species.id];
    if (known) drawFish(ctx, species, ex + 8, ey - 4, 16, i, false);
    font(ctx, 9, '800');
    ctx.fillStyle = known ? (species.rarity === 'RARE' ? PALETTE.gold : PALETTE.cream) : PALETTE.muted;
    ctx.fillText(known ? species.name : '??? ???', ex + 20, ey);
    font(ctx, 8, '700');
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(known ? `x${known.count} BEST ${known.best}g` : species.spot.toUpperCase(), ex + 20, ey + 9);
  });
}

function journal(ctx, run) {
  const x = 968;
  const y = 546;
  const w = 296;
  const h = 166;
  panel(ctx, x, y, w, h, 'JOURNAL   ROUND BY ROUND');
  font(ctx, 9, '700');
  if (run.journal.length === 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('NO ENTRIES YET: ONE A ROUND', x + 10, y + 36);
  }
  run.journal.forEach((entry, i) => {
    const ly = y + 36 + i * 12;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`R${entry.round + 1}`, x + 10, ly);
    ctx.fillStyle = PALETTE.cyan;
    ctx.fillText(entry.weather.slice(0, 5), x + 28, ly);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(fmtMoney(entry.bank), x + 176, ly);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(entry.bracket, x + 190, ly);
    ctx.fillStyle = entry.delta >= 0 ? PALETTE.green : PALETTE.coral;
    ctx.fillText(fmtSigned(entry.delta), x + w - 8, ly);
    ctx.textAlign = 'left';
  });
  if (run.journal.length > 0) {
    const best = run.journal.reduce((a, b) => (b.streak > a.streak ? b : a));
    font(ctx, 8, '700');
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`BEST STREAK x${best.streak}   PAYOUTS ${fmtMoney(run.payoutTotal)}`, x + 10, y + h - 7);
  }
}

/** The career profile: the bests, and the tier poll as one bar with each tier's exact share. */
function profilePoll(ctx, profile, x, y, w) {
  const poll = tierPoll(profile);
  font(ctx, 11, '800');
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText(`CAREER PROFILE   TIER POLL   ${poll.total} DAYS`, x, y + 10);
  font(ctx, 9, '700');
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`BEST BANK ${fmtMoney(profile.bestBank)}   LANDED ${profile.landed}   CODEX ${profile.species.length}/${SPECIES.length}   BEST STREAK x${profile.bestStreak}`, x, y + 26);
  const colors = { S: PALETTE.lime, A: PALETTE.gold, B: PALETTE.cyan, C: PALETTE.coral };
  const by = y + 34;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, by, w, 10);
  let px = x;
  for (const row of poll.rows) {
    const sw = row.share * w;
    if (sw <= 0) continue;
    ctx.fillStyle = colors[row.tier];
    ctx.fillRect(px, by, Math.max(1, sw - 1), 10);
    px += sw;
  }
  font(ctx, 9, '800');
  let lx = x;
  for (const row of poll.rows) {
    ctx.fillStyle = colors[row.tier];
    const label = `${row.tier} ${row.count}  ${Math.round(row.share * 100)}%`;
    ctx.fillText(label, lx, by + 24);
    lx += ctx.measureText(label).width + 14;
  }
  if (profile.last.length) {
    font(ctx, 8, '700');
    ctx.fillStyle = PALETTE.muted;
    ctx.textAlign = 'right';
    ctx.fillText(`LAST ${profile.last.join(' ')}`, x + w, by + 24);
    ctx.textAlign = 'left';
  }
}

function endCard(ctx, run) {
  const x = 16;
  const y = 134;
  const w = 620;
  const h = 406;
  panel(ctx, x, y, w, h, 'DAY CLOSED   END PROOF');
  font(ctx, 22, '800');
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('HOOK & SCALE', x + 16, y + 48);
  font(ctx, 16, '800');
  ctx.fillStyle = PALETTE.lime;
  ctx.fillText(`BANK ${fmtMoney(run.bank)}   BRACKET ${run.bracket}`, x + 16, y + 74);
  ctx.fillStyle = run.delta >= 0 ? PALETTE.green : PALETTE.coral;
  ctx.fillText(`GHOST ${fmtMoney(run.ghostBank)}   DELTA ${fmtSigned(run.delta)}`, x + 16, y + 96);
  const proof = run.proof;
  if (proof) {
    font(ctx, 10, '800');
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('RECOMPUTED FROM THE LANDING LOG: EXPECT vs FOUND', x + 16, y + 116);
    // Two columns, so every line fits above the PASS line as the proof grows.
    font(ctx, 10, '700');
    const half = Math.ceil(proof.lines.length / 2);
    proof.lines.forEach((line, i) => {
      const col = i < half ? 0 : 1;
      const ly = y + 136 + (i % half) * 17;
      ctx.fillStyle = line.ok ? PALETTE.green : PALETTE.red;
      const tag = line.ok ? 'OK ' : line.full ? 'BAD' : '---';
      ctx.fillText(`${tag} ${line.name.padEnd(7)} EXPECT ${String(line.expected).padStart(7)}  FOUND ${String(line.found).padStart(7)}`, x + 16 + col * 300, ly);
    });
    if (run.profile) profilePoll(ctx, run.profile, x + 16, y + 252, w - 32);
    font(ctx, 26, '800');
    ctx.fillStyle = proof.pass ? PALETTE.green : PALETTE.red;
    ctx.fillText(proof.pass ? 'PROOF: PASS' : 'PROOF: FAIL', x + 16, y + h - 44);
  }
  font(ctx, 12, '700');
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('SPACE: NEW DAY', x + 16, y + h - 18);
}

export function drawFrame(ctx, run, t, screen) {
  ctx.clearRect(0, 0, W, H);
  water(ctx, t);
  header(ctx, run);
  specStrip(ctx, run);
  if (run.over) {
    endCard(ctx, run);
    fork(ctx, run);
    oddsTable(ctx, run);
    ghost(ctx, run);
  } else {
    hero(ctx, run, t);
    fork(ctx, run);
    oddsTable(ctx, run);
    ghost(ctx, run);
  }
  creel(ctx, run);
  gearShop(ctx, run);
  codex(ctx, run);
  journal(ctx, run);
  if (screen === 'title') {
    // The title gets a panel of its own over the play field, so its text never sits on other panels' text.
    ctx.fillStyle = 'rgba(7, 36, 46, 0.6)';
    ctx.fillRect(0, 0, W, H);
    const tx = 300;
    const ty = 150;
    const tw = 680;
    const th = 380;
    ctx.fillStyle = 'rgba(7, 36, 46, 0.92)';
    ctx.beginPath();
    ctx.roundRect(tx, ty, tw, th, 8);
    ctx.fill();
    panel(ctx, tx, ty, tw, th, 'CAST OFF');
    ctx.textAlign = 'center';
    font(ctx, 56, '800');
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText('HOOK & SCALE', W / 2, ty + 86);
    font(ctx, 15, '700');
    ctx.fillStyle = PALETTE.cyan;
    ctx.fillText(`A FISHING DAY IN ${ROUNDS} ROUNDS: ${ROUNDS * CASTS_PER_ROUND} CASTS, 90 TO 120 MINUTES`, W / 2, ty + 118);
    font(ctx, 22, '800');
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText('PRESS SPACE TO SAIL', W / 2, ty + 174);
    font(ctx, 12, '700');
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText('SPACE: CAST / LOCK / HOOK   HOLD SPACE: REEL   1 / 2: FORK   Q W E R: GEAR', W / 2, ty + 204);
    if (run.profile) {
      const poll = tierPoll(run.profile);
      const colors = { S: PALETTE.lime, A: PALETTE.gold, B: PALETTE.cyan, C: PALETTE.coral };
      font(ctx, 12, '800');
      ctx.fillStyle = PALETTE.cream;
      ctx.fillText(`CAREER   ${run.profile.days} DAYS SAILED   BEST BANK ${fmtMoney(run.profile.bestBank)}   BEST STREAK x${run.profile.bestStreak}`, W / 2, ty + 244);
      if (poll.total) {
        // The poll as one bar, each tier's share exact from the counts, then the same shares as text.
        const bw = tw - 120;
        const bx = W / 2 - bw / 2;
        let px = bx;
        for (const row of poll.rows) {
          const sw = row.share * bw;
          if (sw <= 0) continue;
          ctx.fillStyle = colors[row.tier];
          ctx.fillRect(px, ty + 262, Math.max(1, sw - 1), 10);
          px += sw;
        }
        font(ctx, 11, '800');
        ctx.fillStyle = PALETTE.muted;
        ctx.fillText(`TIER POLL ${poll.rows.map((r) => `${r.tier} ${r.count} ${Math.round(r.share * 100)}%`).join('   ')}`, W / 2, ty + 294);
      } else {
        font(ctx, 11, '800');
        ctx.fillStyle = PALETTE.muted;
        ctx.fillText('TIER POLL: NO DAYS YET, THIS IS DAY 1', W / 2, ty + 272);
      }
    }
    font(ctx, 12, '700');
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('EVERY NUMBER ON SCREEN RECOMPUTES FROM THE LANDING LOG: IF THE PROOF FAILS, THE DAY FAILS.', W / 2, ty + th - 22);
    ctx.textAlign = 'left';
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  // The 1280x720 field keeps its aspect on any window: it is centered, and the rest is deep water.
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    view.scale = Math.min(canvas.width / W, canvas.height / H);
    view.x = (canvas.width - W * view.scale) / 2;
    view.y = (canvas.height - H * view.scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();
  return {
    draw(run, t, screen) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = PALETTE.waterDeep;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
      drawFrame(ctx, run, t, screen);
    },
  };
}
