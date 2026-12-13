// The fish and the water's living things drawn from code: each species' silhouette, its
// pattern, its eye and its fins, plus swaying kelp and the wreck's ribs. Everything is paths on
// the 2D context, so the art is the game's own and scales with the frame.
export function drawFish(ctx, species, x, y, size, t, flip) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  const wiggle = Math.sin(t * 4 + x * 0.03) * 0.08;
  ctx.rotate(wiggle);
  const L = size;
  const H = size * 0.55;
  ctx.fillStyle = species.body;
  ctx.strokeStyle = species.fin;
  ctx.lineWidth = 2;
  ctx.beginPath();
  switch (species.pattern) {
    case 'serpent':
    case 'eel': {
      ctx.moveTo(-L / 2, 0);
      for (let i = 0; i <= 12; i += 1) {
        const px = -L / 2 + (L * i) / 12;
        const py = Math.sin(i * 0.9 + t * 3) * H * 0.35;
        ctx.lineTo(px, py);
      }
      ctx.lineWidth = H * 0.6;
      ctx.lineCap = 'round';
      ctx.strokeStyle = species.body;
      ctx.stroke();
      ctx.fillStyle = species.fin;
      ctx.beginPath();
      ctx.arc(L / 2 - H * 0.2, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'shark': {
      ctx.moveTo(-L / 2, 0);
      ctx.quadraticCurveTo(-L * 0.1, -H * 0.7, L / 2, -H * 0.1);
      ctx.quadraticCurveTo(L * 0.2, H * 0.3, -L / 2, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-L * 0.05, -H * 0.5);
      ctx.lineTo(L * 0.08, -H * 1.1);
      ctx.lineTo(L * 0.22, -H * 0.45);
      ctx.fillStyle = species.fin;
      ctx.fill();
      break;
    }
    case 'grouper':
    case 'snapper':
    case 'wrasse': {
      ctx.ellipse(0, 0, L / 2, H / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-L / 2 + 2, 0);
      ctx.lineTo(-L / 2 - H * 0.5, -H * 0.45);
      ctx.lineTo(-L / 2 - H * 0.5, H * 0.45);
      ctx.closePath();
      ctx.fillStyle = species.fin;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-L * 0.15, -H / 2 + 1);
      ctx.quadraticCurveTo(0, -H * 0.9, L * 0.15, -H / 2 + 1);
      ctx.fillStyle = species.fin;
      ctx.fill();
      break;
    }
    case 'jack':
    case 'darter': {
      ctx.moveTo(-L / 2, 0);
      ctx.quadraticCurveTo(0, -H * 0.8, L / 2, 0);
      ctx.quadraticCurveTo(0, H * 0.8, -L / 2, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-L / 2 + 3, 0);
      ctx.lineTo(-L / 2 - H * 0.4, -H * 0.35);
      ctx.lineTo(-L / 2 - H * 0.4, H * 0.35);
      ctx.closePath();
      ctx.fillStyle = species.fin;
      ctx.fill();
      break;
    }
    default: {
      ctx.ellipse(0, 0, L / 2, H / 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The eye: every fish has one, so a silhouette reads as a fish at a glance.
  ctx.fillStyle = '#07242e';
  ctx.beginPath();
  ctx.arc(L * 0.32, -H * 0.08, Math.max(2, size * 0.03), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(L * 0.33, -H * 0.1, Math.max(1, size * 0.012), 0, Math.PI * 2);
  ctx.fill();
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
