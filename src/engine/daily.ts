// Dnevna staza nagrada (vrste-igara.md 8c, koraci 1-3): mala škrinja na ulasku, srebrna škrinja
// za prvu odigranu igru i zlatna (bonus) za treću. Staza ima kraj — ne tjera na beskonačno igranje.
// Koraci 4 (dnevni cilj + niz) i 5 (7 dana zaredom) dolaze kasnije.

import { type Rng, sample } from './rng.ts';

export type Daily = { day: string; games: number; claimed: DailyStep[] };
export type DailyStep = 'ulaz' | 'skrinja' | 'bonus';

// Šta može ispasti (za pregled u prozoru Dnevne nagrade); tačni iznosi su u dailyPrize.
export type PrizePreview = { shells: [number, number]; fish?: boolean; pearls?: boolean; card?: boolean };

// Zlatna (bonus za 3 igre) je najvrednija: djeca od zlatne škrinje očekuju najviše.
export const DAILY_STEPS: { id: DailyStep; games: number; label: string; preview: PrizePreview }[] = [
  { id: 'ulaz', games: 0, label: 'Mala škrinja', preview: { shells: [10, 20], fish: true } },
  { id: 'skrinja', games: 1, label: 'Srebrna škrinja', preview: { shells: [30, 80], pearls: true } },
  { id: 'bonus', games: 3, label: 'Zlatna škrinja', preview: { shells: [100, 150], card: true, pearls: true } },
];

/** Koliko je nagrada spremno za otvaranje (broj na crvenom bedžu). */
export function readyCount(d: Daily): number {
  return DAILY_STEPS.filter((s) => canClaim(d, s.id)).length;
}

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

/** Nagrada koraka. `cardPool` = karte otključanih regija (karta je u zlatnoj škrinji). */
export function dailyPrize(step: DailyStep, rng: Rng, cardPool: readonly string[]): DailyPrize {
  if (step === 'ulaz') return { shells: between(rng, 10, 20), fish: rng() < 0.25 ? 1 : 0, pearls: 0, card: null };
  if (step === 'skrinja') return { shells: between(rng, 30, 80), fish: 0, pearls: rng() < 0.2 ? between(rng, 1, 2) : 0, card: null };
  return {
    shells: between(rng, 100, 150),
    fish: 0,
    pearls: between(rng, 1, 2),
    card: cardPool.length ? sample(cardPool, 1, rng)[0] : null,
  };
}
