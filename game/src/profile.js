// The career profile: what a player carries between days. Days sailed, the bests, the codex and
// the tier poll (how every day's bracket landed), saved in localStorage in the browser and kept
// in memory anywhere else (the playtest, the staged shots). No network, no browser in the rules.
const KEY = 'hook-scale.profile.v1';

const EMPTY = () => ({
  days: 0,
  bestBank: 0,
  bestDelta: 0,
  landed: 0,
  species: [],
  bestStreak: 0,
  tiers: { S: 0, A: 0, B: 0, C: 0 },
  last: [],
});

function storage() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

let memory = EMPTY();

export function loadProfile() {
  const store = storage();
  if (!store) return { ...memory, species: [...memory.species], tiers: { ...memory.tiers }, last: [...memory.last] };
  try {
    const raw = JSON.parse(store.getItem(KEY) ?? 'null');
    if (!raw) return EMPTY();
    const base = EMPTY();
    return {
      ...base,
      ...raw,
      tiers: { ...base.tiers, ...(raw.tiers ?? {}) },
      species: Array.isArray(raw.species) ? raw.species : [],
      last: Array.isArray(raw.last) ? raw.last.slice(0, 8) : [],
    };
  } catch {
    return EMPTY();
  }
}

export function saveProfile(profile) {
  const copy = { ...profile, species: [...profile.species], last: [...profile.last], tiers: { ...profile.tiers } };
  if (!storage()) {
    memory = copy;
    return;
  }
  try {
    storage().setItem(KEY, JSON.stringify(copy));
  } catch {
    // A full or blocked store keeps the day unsaved; the poll on screen is still exact.
  }
}

/** Fold one finished day into the profile: days, bests, the codex, the streak and the tier poll. */
export function recordDay(profile, run) {
  const next = {
    ...profile,
    days: profile.days + 1,
    bestBank: Math.max(profile.bestBank, run.bank),
    bestDelta: Math.max(profile.bestDelta, run.delta),
    landed: profile.landed + (run.landed ?? 0),
    bestStreak: Math.max(profile.bestStreak, run.bestStreak ?? 0),
    species: [...profile.species],
    tiers: { ...profile.tiers },
    last: [...profile.last],
  };
  for (const id of Object.keys(run.codex ?? {})) if (!next.species.includes(id)) next.species.push(id);
  next.tiers[run.bracket] = (next.tiers[run.bracket] ?? 0) + 1;
  next.last = [run.bracket, ...next.last].slice(0, 8);
  return next;
}

/** The tier poll: each tier's share of every day sailed, exact from the counts. */
export function tierPoll(profile) {
  const total = Object.values(profile.tiers).reduce((a, b) => a + b, 0);
  const order = ['S', 'A', 'B', 'C'];
  return {
    total,
    rows: order.map((tier) => ({
      tier,
      count: profile.tiers[tier] ?? 0,
      share: total ? (profile.tiers[tier] ?? 0) / total : 0,
    })),
  };
}

/** A profile as it looked after a few days, for the staged scenes. */
export function stageProfile(days, tiers, extra = {}) {
  const profile = {
    ...EMPTY(),
    days,
    tiers: { S: 0, A: 0, B: 0, C: 0, ...tiers },
    last: [...(extra.last ?? [])],
    ...extra,
  };
  return profile;
}
