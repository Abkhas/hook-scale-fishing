// The fish and the water's living things drawn from code: each species' silhouette, its
// pattern, its eye and its fins, plus swaying kelp, the wreck's ribs and rising bubbles.
// Everything is paths on the 2D context, so the art is the game's own and scales with the frame.

/** How each round-bodied species fills the shared fish body: bulk, head length, tail shape. */
const SHAPE = {
  darter: { bulk: 0.58, head: 0.92, tail: 'fork' },
  snapper: { bulk: 0.95, head: 0.95, tail: 'fan' },
  wrasse: { bulk: 0.72, head: 0.86, tail: 'round' },
  grouper: { bulk: 1.0, head: 1.02, tail: 'square' },
  jack: { bulk: 0.66, head: 0.95, tail: 'fork' },
  goby: { bulk: 0.74, head: 1.05, tail: 'round' },
  mullet: { bulk: 0.62, head: 0.9, tail: 'fork' },
  bass: { bulk: 0.86, head: 0.97, tail: 'fan' },
};

function eye(ctx, x, y, r) {
  ctx.fillStyle = '#07242e';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.arc(x + r * 0.3, y - r * 0.3, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
}

function tail(ctx, kind, L, h, color) {
  const x = -L / 2 + 2;
  ctx.fillStyle = color;
  ctx.beginPath();
  switch (kind) {
    case 'fork':
      ctx.moveTo(x, -h * 0.14);
      ctx.quadraticCurveTo(x - h * 0.35, -h * 0.5, x - h * 0.62, -h * 0.68);
      ctx.quadraticCurveTo(x - h * 0.3, -h * 0.05, x - h * 0.28, 0);
      ctx.quadraticCurveTo(x - h * 0.3, h * 0.05, x - h * 0.62, h * 0.68);
      ctx.quadraticCurveTo(x - h * 0.35, h * 0.5, x, h * 0.14);
      break;
    case 'fan':
      ctx.moveTo(x, -h * 0.16);
      ctx.quadraticCurveTo(x - h * 0.55, -h * 0.62, x - h * 0.62, 0);
      ctx.quadraticCurveTo(x - h * 0.55, h * 0.62, x, h * 0.16);
      break;
    case 'round':
      ctx.moveTo(x, -h * 0.12);
      ctx.quadraticCurveTo(x - h * 0.5, -h * 0.42, x - h * 0.46, 0);
      ctx.quadraticCurveTo(x - h * 0.5, h * 0.42, x, h * 0.12);
      break;
    default: // square: a grouper's blunt tail
      ctx.moveTo(x, -h * 0.2);
      ctx.lineTo(x - h * 0.5, -h * 0.32);
      ctx.quadraticCurveTo(x - h * 0.64, 0, x - h * 0.5, h * 0.32);
      ctx.lineTo(x, h * 0.2);
  }
  ctx.fill();
}

/** The body outline: pointed head at L/2, tall back, rounded belly, tail at -L/2. */
function body(ctx, L, h, head) {
  ctx.beginPath();
  ctx.moveTo(-L / 2, 0);
  ctx.bezierCurveTo(-L * 0.3, -h * 0.72, L * 0.1, -h * 0.84, (L / 2) * head, 0);
  ctx.bezierCurveTo(L * 0.1, h * 0.8, -L * 0.3, h * 0.68, -L / 2, 0);
  ctx.closePath();
}

function fins(ctx, L, h, color) {
  ctx.fillStyle = color;
  // Dorsal fin along the back.
  ctx.beginPath();
  ctx.moveTo(-L * 0.2, -h * 0.7);
  ctx.quadraticCurveTo(-L * 0.02, -h * 1.16, L * 0.15, -h * 0.78);
  ctx.closePath();
  ctx.fill();
  // Pectoral fin at the shoulder.
  ctx.beginPath();
  ctx.moveTo(L * 0.08, h * 0.16);
  ctx.quadraticCurveTo(L * 0.02, h * 0.78, -L * 0.14, h * 0.48);
  ctx.closePath();
  ctx.fill();
}

/** The species' marks, clipped to the body: bars, spots, bands or a lateral line. */
function marks(ctx, pattern, L, h, color, bodyHead) {
  ctx.save();
  body(ctx, L, h, bodyHead);
  ctx.clip();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.32;
  switch (pattern) {
    case 'grouper':
      for (let i = 0; i < 5; i += 1) {
        ctx.fillRect(-L * 0.36 + i * L * 0.15, -h, L * 0.05, h * 2);
      }
      break;
    case 'snapper':
      for (let row = -1; row <= 1; row += 1) {
        for (let i = 0; i < 6; i += 1) {
          ctx.beginPath();
          ctx.arc(-L * 0.3 + i * L * 0.11, row * h * 0.34, h * 0.07, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    case 'wrasse':
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(-L * 0.3 + i * L * 0.16, -h);
        ctx.lineTo(-L * 0.22 + i * L * 0.16, -h);
        ctx.lineTo(-L * 0.34 + i * L * 0.16, h);
        ctx.lineTo(-L * 0.42 + i * L * 0.16, h);
        ctx.fill();
      }
      break;
    case 'jack':
      ctx.globalAlpha = 0.4;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-L * 0.4, h * 0.1);
      ctx.quadraticCurveTo(0, -h * 0.1, L * 0.42, -h * 0.02);
      ctx.stroke();
      break;
    case 'goby':
      // A big-headed bottom fish: blotched saddles and a dark cheek bar.
      ctx.globalAlpha = 0.45;
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.ellipse(-L * 0.32 + i * L * 0.16, -h * 0.1, h * 0.16, h * 0.28, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 0.55;
      ctx.fillRect(L * 0.18, -h, L * 0.06, h * 2);
      break;
    case 'mullet':
      // A pale shoaler: a bright lateral line over faint vertical bars.
      ctx.globalAlpha = 0.3;
      for (let i = 0; i < 6; i += 1) {
        ctx.fillRect(-L * 0.38 + i * L * 0.13, -h, L * 0.03, h * 2);
      }
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-L * 0.4, -h * 0.02);
      ctx.lineTo(L * 0.4, -h * 0.08);
      ctx.stroke();
      break;
    case 'bass':
      // A bronzy bass: a strong lateral line and dark vertical bars.
      ctx.globalAlpha = 0.4;
      for (let i = 0; i < 5; i += 1) {
        ctx.fillRect(-L * 0.34 + i * L * 0.14, -h, L * 0.04, h * 2);
      }
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-L * 0.42, 0);
      ctx.quadraticCurveTo(0, -h * 0.06, L * 0.4, -h * 0.04);
      ctx.stroke();
      break;
    default: // darter: three bars and a scatter of speckles
      for (let i = 0; i < 3; i += 1) {
        ctx.fillRect(-L * 0.3 + i * L * 0.2, -h, L * 0.05, h * 2);
      }
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.arc(-L * 0.28 + i * L * 0.14, h * 0.2 - (i % 2) * h * 0.3, h * 0.05, 0, Math.PI * 2);
        ctx.fill();
      }
  }
  ctx.restore();
}

function roundFish(ctx, species, L, H, t) {
  const shape = SHAPE[species.pattern];
  const h = H * shape.bulk;
  const sway = Math.sin(t * 3 + L) * 0.04;
  ctx.save();
  ctx.rotate(sway);
  tail(ctx, shape.tail, L, h, species.fin);
  fins(ctx, L, h, species.fin);
  body(ctx, L, h, shape.head);
  ctx.fillStyle = species.body;
  ctx.fill();
  // A belly that catches the light, and the gill line behind the head.
  ctx.save();
  body(ctx, L, h, shape.head);
  ctx.clip();
  const belly = ctx.createLinearGradient(0, -h * 0.8, 0, h * 0.9);
  belly.addColorStop(0, 'rgba(255,255,255,0.18)');
  belly.addColorStop(0.55, 'rgba(255,255,255,0)');
  belly.addColorStop(1, 'rgba(7,36,46,0.18)');
  ctx.fillStyle = belly;
  ctx.fillRect(-L / 2, -h, L, h * 2);
  ctx.restore();
  marks(ctx, species.pattern, L, h, species.fin, shape.head);
  ctx.strokeStyle = 'rgba(7, 36, 46, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, h * 0.42, -Math.PI * 0.42, Math.PI * 0.42);
  ctx.stroke();
  // Mouth.
  ctx.strokeStyle = 'rgba(7, 36, 46, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo((L / 2) * shape.head - 1, h * 0.08);
  ctx.lineTo((L / 2) * shape.head - h * 0.14, h * 0.14);
  ctx.stroke();
  eye(ctx, L * 0.36, -h * 0.12, Math.max(2, L * 0.028));
  ctx.restore();
}

function shark(ctx, species, L, H, t) {
  const h = H * 0.72;
  ctx.save();
  ctx.rotate(Math.sin(t * 2 + L) * 0.03);
  // The crescent tail.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L / 2 + 4, 0);
  ctx.quadraticCurveTo(-L / 2 - h * 0.3, -h * 0.95, -L / 2 - h * 0.55, -h * 0.72);
  ctx.quadraticCurveTo(-L / 2 - h * 0.2, -h * 0.05, -L / 2 - h * 0.5, h * 0.62);
  ctx.quadraticCurveTo(-L / 2 - h * 0.2, h * 0.42, -L / 2 + 4, 0);
  ctx.fill();
  // The body: a long gray wedge with the pointed snout at the right.
  ctx.fillStyle = species.body;
  ctx.beginPath();
  ctx.moveTo(-L / 2, 0);
  ctx.bezierCurveTo(-L * 0.28, -h * 0.52, L * 0.2, -h * 0.46, L / 2 + h * 0.1, -h * 0.02);
  ctx.quadraticCurveTo(L * 0.42, h * 0.3, L * 0.28, h * 0.34);
  ctx.quadraticCurveTo(L * 0.05, h * 0.42, -L / 2, 0);
  ctx.fill();
  // Pale underside, dorsal fin and gill slits.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-L / 2, 0);
  ctx.bezierCurveTo(-L * 0.28, -h * 0.52, L * 0.2, -h * 0.46, L / 2 + h * 0.1, -h * 0.02);
  ctx.quadraticCurveTo(L * 0.42, h * 0.3, L * 0.28, h * 0.34);
  ctx.quadraticCurveTo(L * 0.05, h * 0.42, -L / 2, 0);
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(-L / 2, h * 0.12, L, h * 0.5);
  ctx.restore();
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.08, -h * 0.42);
  ctx.lineTo(L * 0.04, -h * 1.08);
  ctx.lineTo(L * 0.2, -h * 0.38);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-L * 0.2, h * 0.2);
  ctx.lineTo(-L * 0.3, h * 0.6);
  ctx.lineTo(-L * 0.08, h * 0.28);
  ctx.fill();
  ctx.strokeStyle = 'rgba(93, 107, 122, 0.55)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(L * (0.22 - i * 0.05), -h * 0.2);
    ctx.lineTo(L * (0.2 - i * 0.05), h * 0.12);
    ctx.stroke();
  }
  eye(ctx, L * 0.36, -h * 0.16, Math.max(1.6, L * 0.02));
  // The mouth: a curved line under the snout with a row of teeth, the shark's own read.
  ctx.strokeStyle = 'rgba(30, 40, 50, 0.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(L * 0.5, h * 0.02);
  ctx.quadraticCurveTo(L * 0.36, h * 0.2, L * 0.24, h * 0.2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(253, 246, 223, 0.9)';
  for (let i = 0; i < 5; i += 1) {
    const u = i / 4;
    const px = L * (0.47 - 0.2 * u);
    const py = h * (0.06 + 0.12 * Math.sin(u * Math.PI));
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - L * 0.014, py + h * 0.07);
    ctx.lineTo(px + L * 0.014, py + h * 0.02);
    ctx.fill();
  }
  ctx.restore();
}

function ribbon(ctx, species, L, H, t) {
  const n = 20;
  const top = [];
  const bot = [];
  for (let i = 0; i <= n; i += 1) {
    const u = i / n;
    const px = -L / 2 + L * u;
    const py = Math.sin(u * 9.5 + t * 2.6) * H * 0.3 * u;
    const w = H * (0.05 + 0.2 * u) + 1.2;
    top.push([px, py - w]);
    bot.push([px, py + w]);
  }
  ctx.beginPath();
  top.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  for (let i = bot.length - 1; i >= 0; i -= 1) ctx.lineTo(bot[i][0], bot[i][1]);
  ctx.closePath();
  ctx.fillStyle = species.body;
  ctx.fill();
  // The dorsal fringe, a lighter line along the back.
  ctx.strokeStyle = species.fin;
  ctx.lineWidth = 2;
  ctx.beginPath();
  top.forEach(([px, py], i) => (i ? ctx.lineTo(px, py - H * 0.1) : ctx.moveTo(px, py - H * 0.1)));
  ctx.stroke();
  const [headX, headY] = top[n];
  if (species.pattern === 'eel') {
    // The lantern: a lure over the head that glows.
    ctx.fillStyle = 'rgba(122, 108, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(headX + H * 0.02, headY - H * 0.16, H * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = species.fin;
    ctx.beginPath();
    ctx.arc(headX + H * 0.02, headY - H * 0.16, H * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  eye(ctx, headX - H * 0.14, headY + H * 0.14, Math.max(1.5, L * 0.018));
}

/** The ray: a flat diamond disc with sweeping wings, two eyes on top and a whip tail. */
function ray(ctx, species, L, H, t) {
  const flap = Math.sin(t * 2.2 + L) * 0.14;
  const w = H * (0.8 + flap);
  ctx.save();
  ctx.rotate(Math.sin(t * 1.6 + L) * 0.04);
  // The whip tail, trailing behind the disc.
  ctx.strokeStyle = species.fin;
  ctx.lineWidth = Math.max(1.5, L * 0.022);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-L * 0.3, 0);
  ctx.quadraticCurveTo(-L * 0.42, Math.sin(t * 2) * H * 0.1, -L * 0.52, H * 0.12 + Math.sin(t * 2 + 1) * H * 0.06);
  ctx.stroke();
  // The disc: a pointed snout at the right, wings swept back to a notched tail.
  ctx.fillStyle = species.body;
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.quadraticCurveTo(L * 0.08, -w, -L * 0.32, -H * 0.16);
  ctx.quadraticCurveTo(-L * 0.18, 0, -L * 0.32, H * 0.16);
  ctx.quadraticCurveTo(L * 0.08, w, L * 0.5, 0);
  ctx.fill();
  // Spots over the back, clipped to the disc.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.quadraticCurveTo(L * 0.08, -w, -L * 0.32, -H * 0.16);
  ctx.quadraticCurveTo(-L * 0.18, 0, -L * 0.32, H * 0.16);
  ctx.quadraticCurveTo(L * 0.08, w, L * 0.5, 0);
  ctx.clip();
  ctx.fillStyle = species.fin;
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < 7; i += 1) {
    ctx.beginPath();
    ctx.arc(-L * 0.22 + (i % 4) * L * 0.14, -H * 0.24 + Math.floor(i / 4) * H * 0.3, H * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }
  // A lighter belly under the leading edge.
  ctx.globalAlpha = 1;
  const belly = ctx.createLinearGradient(0, -w, 0, w);
  belly.addColorStop(0, 'rgba(255,255,255,0.16)');
  belly.addColorStop(1, 'rgba(7,36,46,0.2)');
  ctx.fillStyle = belly;
  ctx.fillRect(-L * 0.4, -w, L, w * 2);
  ctx.restore();
  // Two eyes on top of the head, and the gill slits under the disc.
  eye(ctx, L * 0.3, -H * 0.1, Math.max(1.8, L * 0.026));
  eye(ctx, L * 0.3, H * 0.1, Math.max(1.8, L * 0.026));
  ctx.strokeStyle = 'rgba(7, 36, 46, 0.4)';
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(L * 0.22 - i * L * 0.05, H * 0.06);
    ctx.lineTo(L * 0.18 - i * L * 0.05, H * 0.16);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFish(ctx, species, x, y, size, t, flip) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.rotate(Math.sin(t * 4 + x * 0.03) * 0.06);
  ctx.lineJoin = 'round';
  const L = size;
  const H = size * 0.55;
  if (species.pattern === 'serpent' || species.pattern === 'eel') ribbon(ctx, species, L, H, t);
  else if (species.pattern === 'shark') shark(ctx, species, L, H, t);
  else if (species.pattern === 'ray') ray(ctx, species, L, H, t);
  else roundFish(ctx, species, L, H, t);
  ctx.restore();
}

export function drawKelp(ctx, x, baseY, height, t, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  for (let i = 1; i <= 6; i += 1) {
    const y = baseY - (height * i) / 6;
    const sway = Math.sin(t * 0.8 + i * 0.7 + x * 0.01) * 8 * (i / 6);
    ctx.lineTo(x + sway, y);
  }
  ctx.stroke();
  ctx.fillStyle = color;
  for (let i = 2; i <= 5; i += 1) {
    const y = baseY - (height * i) / 6;
    const sway = Math.sin(t * 0.8 + i * 0.7 + x * 0.01) * 8 * (i / 6);
    ctx.beginPath();
    ctx.ellipse(x + sway + (i % 2 ? 10 : -10), y, 11, 5, i % 2 ? 0.5 : -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawWreck(ctx, x, baseY, t, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.lineTo(x + Math.sin(t * 0.3) * 3, baseY - 260);
  ctx.stroke();
  ctx.lineWidth = 6;
  for (let i = 1; i <= 4; i += 1) {
    const y = baseY - i * 55;
    ctx.beginPath();
    ctx.moveTo(x - 34 + i * 4, y);
    ctx.quadraticCurveTo(x, y + 16, x + 34 - i * 4, y - 6);
    ctx.stroke();
  }
}

/** Bubbles rising through the water: each one loops from the floor to the surface. */
export function drawBubbles(ctx, t, W, H, count = 20) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  for (let i = 0; i < count; i += 1) {
    const speed = 12 + (i % 5) * 6;
    const x = ((i * 149) % W) + Math.sin(t * 0.8 + i) * 10;
    const y = H - ((t * speed + i * 97) % (H - 120)) - 20;
    const r = 1.5 + (i % 4);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}
