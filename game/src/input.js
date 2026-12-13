// Keyboard and mouse, turned into the few actions the game wants: one Space press (start a
// cast, lock the power, set the hook, leave a screen), holding Space (reel), the two fork picks,
// the shop keys and the mouse. Presses are latched so a quick tap never falls between frames.
export const ACTION_SPACE = 1;

export function createInput(canvas) {
  let pressed = 0;
  let held = false;
  const keys = new Set();
  const picks = [];
  const clicks = [];

  function onKeyDown(event) {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    keys.add(key);
    if (key === ' ') {
      pressed |= ACTION_SPACE;
      held = true;
      event.preventDefault();
    } else if (key === '1' || key === '2') {
      picks.push(key === '1' ? 'kelp' : 'wreck');
    } else if (key === 'q' || key === 'w' || key === 'e' || key === 'r') {
      picks.push({ buy: { q: 'rod', w: 'line', e: 'hook', r: 'reel' }[key] });
    } else if (key === 'c') {
      picks.push({ codex: true });
    }
  }

  function onKeyUp(event) {
    const key = event.key.toLowerCase();
    keys.delete(key);
    if (key === ' ') held = false;
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    clicks.push({
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    });
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** The latched Space press, consumed once. */
    takePress() {
      const got = (pressed & ACTION_SPACE) !== 0;
      pressed &= ~ACTION_SPACE;
      return got;
    },
    reeling() {
      return held && keys.has(' ');
    },
    takePicks() {
      return picks.splice(0, picks.length);
    },
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
  };
}
