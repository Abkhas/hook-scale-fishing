// A small seeded random number generator (mulberry32): the same seed gives the same game,
// which is what makes the playtests and the screenshot scenes repeatable.
export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one row by weight from [{ ..., weight }] with a 0..1 roll. */
export function pickWeighted(rows, roll) {
  const total = rows.reduce((sum, r) => sum + r.weight, 0);
  let target = roll * total;
  for (const row of rows) {
    target -= row.weight;
    if (target < 0) return row;
  }
  return rows[rows.length - 1];
}
