// Dnevna staza nagrada (vrste-igara.md 8c, koraci 1-3): malecka škrinja na ulasku, dnevna škrinja
// za prvu odigranu igru i bonus za treću. Staza ima kraj — ne tjera na beskonačno igranje.
// Koraci 4 (dnevni cilj + niz) i 5 (7 dana zaredom) dolaze kasnije.

import { type Rng, sample } from './rng.ts';

export type Daily = { day: string; games: number; claimed: DailyStep[] };
export type DailyStep = 'ulaz' | 'skrinja' | 'bonus';

export const DAILY_STEPS: { id: DailyStep; games: number; label: string; prize: string }[] = [
  { id: 'ulaz', games: 0, label: 'Malecka škrinja', prize: '10-20 🐚' },
  { id: 'skrinja', games: 1, label: 'Dnevna škrinja', prize: '30-80 🐚 + karta' },
  { id: 'bonus', games: 3, label: 'Bonus za 3 igre', prize: '20-30 🐚' },
];

/** Novi dan → nova staza; isti dan → ista. */
export function dailyFor(d: Daily | null | undefined, today: string): Daily {
  return d && d.day === today ? d : { day: today, games: 0, claimed: [] };
}

export function canClaim(d: Daily, step: DailyStep): boolean {
  const s = DAILY_STEPS.find((x) => x.id === step)!;
  return !d.claimed.includes(step) && d.games >= s.games;
}

export type DailyPrize = { shells: number; fish: number; pearls: number; card: string | null };

const between = (rng: Rng, a: number, b: number) => a + Math.floor(rng() * (b - a + 1));

/** Nagrada koraka. `cardPool` = karte otključanih regija (za dnevnu škrinju). */
export function dailyPrize(step: DailyStep, rng: Rng, cardPool: readonly string[]): DailyPrize {
  if (step === 'ulaz') return { shells: between(rng, 10, 20), fish: rng() < 0.25 ? 1 : 0, pearls: 0, card: null };
  if (step === 'bonus') return { shells: between(rng, 20, 30), fish: 0, pearls: 0, card: null };
  return {
    shells: between(rng, 30, 80),
    fish: 0,
    pearls: rng() < 0.2 ? between(rng, 1, 2) : 0,
    card: cardPool.length ? sample(cardPool, 1, rng)[0] : null,
  };
}
