// Ribice (energija), XP i nivo igrača, nagrade za nivoe — gdd.md sekcija 7a.

export const FISH_MAX = 5;
export const FISH_REGEN_MS = 30 * 60 * 1000; // 1 ribica na 30 minuta

export type Energy = { fish: number; /** kad je počela obnova sljedeće ribice */ since: number };

/** Obračuna obnovu ribica do trenutka `now`. Iznad maksimuma (npr. iz nagrade) se ne obnavlja. */
export function regenFish(e: Energy, now: number): Energy {
  if (e.fish >= FISH_MAX) return { fish: e.fish, since: now };
  const gained = Math.floor((now - e.since) / FISH_REGEN_MS);
  if (gained <= 0) return e;
  const fish = Math.min(FISH_MAX, e.fish + gained);
  return { fish, since: fish >= FISH_MAX ? now : e.since + gained * FISH_REGEN_MS };
}

/** Koliko ms do sljedeće ribice (0 ako je puno). */
export function msToNextFish(e: Energy, now: number): number {
  const r = regenFish(e, now);
  if (r.fish >= FISH_MAX) return 0;
  return FISH_REGEN_MS - (now - r.since);
}

export function spendFish(e: Energy, cost: number, now: number): Energy | null {
  const r = regenFish(e, now);
  if (r.fish < cost) return null;
  // ako je bilo puno, obnova kreće od sad
  return { fish: r.fish - cost, since: r.fish >= FISH_MAX ? now : r.since };
}

/** XP potreban za prelaz sa nivoa n na n+1. */
export function xpForNext(level: number): number {
  return 300 + 40 * level;
}

/** Ukupni XP → nivo (počinje od 1) i napredak unutar nivoa. */
export function levelFromXp(totalXp: number): { level: number; into: number; need: number } {
  let level = 1;
  let rest = totalXp;
  while (rest >= xpForNext(level)) {
    rest -= xpForNext(level);
    level++;
  }
  return { level, into: rest, need: xpForNext(level) };
}

const STAR_REWARD = { 1: { xp: 20, shells: 10 }, 2: { xp: 35, shells: 20 }, 3: { xp: 50, shells: 30 } } as const;

/**
 * Nagrada za nivo avanture. Prvi prelaz: puna nagrada. Ponavljanje: pola, osim ako je
 * podignut broj zvjezdica — tada puna nagrada za novi broj zvjezdica.
 */
export function levelReward(stars: 0 | 1 | 2 | 3, previousBest: 0 | 1 | 2 | 3 | null): { xp: number; shells: number } {
  if (stars === 0) return { xp: 0, shells: 0 }; // XP za znanje (nove karte) ide posebno
  const full = STAR_REWARD[stars];
  if (previousBest === null || stars > previousBest) return { ...full };
  return { xp: Math.round(full.xp / 2), shells: Math.round(full.shells / 2) };
}

export const KNOWLEDGE_XP = { newCard: 15, known: 25, mastered: 60 } as const;

/**
 * Prelaz na novi nivo igrača (gdd.md 7a.6): puna energija + 50 🐚, a svaki 5. nivo i 4 ⚪.
 * Vraća null ako nivo nije porastao.
 */
export function levelUpReward(xpBefore: number, xpAfter: number): { level: number; shells: number; pearls: number } | null {
  const a = levelFromXp(xpBefore).level;
  const b = levelFromXp(xpAfter).level;
  if (b <= a) return null;
  let shells = 0;
  let pearls = 0;
  for (let l = a + 1; l <= b; l++) {
    shells += 50;
    if (l % 5 === 0) pearls += 4;
  }
  return { level: b, shells, pearls };
}
