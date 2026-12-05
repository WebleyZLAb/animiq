// Igraonica (vrste-igara.md 8b): mini igre bez ribica. Prve 3 igre svake mini igre dnevno su
// "nagradne" (20-40 🐚 + XP po zvjezdicama), poslije toga se igra za zabavu.

export type PlayGame = 'memorija' | 'kviz' | 'ime' | 'razvrstaj';
export type PlayDay = { day: string; counts: Partial<Record<PlayGame, number>> };

export const REWARDED_PER_DAY = 3;

const PRIZE = { 1: { shells: 20, xp: 10 }, 2: { shells: 30, xp: 15 }, 3: { shells: 40, xp: 20 } } as const;

export function playDayFor(p: PlayDay | null | undefined, today: string): PlayDay {
  return p && p.day === today ? p : { day: today, counts: {} };
}

export function rewardedLeft(p: PlayDay, game: PlayGame): number {
  return Math.max(0, REWARDED_PER_DAY - (p.counts[game] ?? 0));
}

/** Rezultat jedne mini igre: nagrada (0 ako je potrošena dnevna kvota ili 0★) i novi dnevni brojač. */
export function playReward(p: PlayDay, game: PlayGame, stars: 0 | 1 | 2 | 3): { shells: number; xp: number; next: PlayDay } {
  const left = rewardedLeft(p, game);
  const next: PlayDay = { day: p.day, counts: { ...p.counts, [game]: (p.counts[game] ?? 0) + 1 } };
  if (!left || stars === 0) return { shells: 0, xp: 0, next };
  return { ...PRIZE[stars], next };
}
