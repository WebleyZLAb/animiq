// Sovin kviz — automatska pitanja "Ko je brži/teži/duži?" iz karata koje igrač ima
// (Epizoda 1, nivo 1-4). Ručna pitanja iz balkan/pitanja.md dolaze kasnije.

import type { CardMap, StatKey, Text } from './cards.ts';
import { type Rng, shuffled } from './rng.ts';

export const COMPARE_QUESTION: Record<StatKey, Text> = {
  brzina: { bs: 'Ko je brži?', en: 'Who is faster?' },
  tezina: { bs: 'Ko je teži?', en: 'Who is heavier?' },
  duzina: { bs: 'Ko je duži?', en: 'Who is longer?' },
  zivot: { bs: 'Ko živi duže?', en: 'Who lives longer?' },
};

export type CompareQuestion = {
  kind: 'compare';
  stat: StatKey;
  options: [string, string]; // id-jevi karata, redoslijed prikaza
  correct: string;
};

/**
 * Pravi `count` pitanja poređenja. Parovi su različiti, vrijednosti nikad jednake, a razlika
 * je bar 20% da dijete ne pogađa zbog sitnice. Ako nema dovoljno parova, vraća koliko ima.
 */
export function generateCompareQuiz(
  owned: readonly string[],
  stats: readonly StatKey[],
  count: number,
  cards: CardMap,
  rng: Rng,
): CompareQuestion[] {
  const candidates: CompareQuestion[] = [];
  for (let i = 0; i < owned.length; i++) {
    for (let j = i + 1; j < owned.length; j++) {
      for (const stat of stats) {
        const a = owned[i];
        const b = owned[j];
        const av = cards[a].stats[stat];
        const bv = cards[b].stats[stat];
        if (av === bv || Math.max(av, bv) < Math.min(av, bv) * 1.2) continue;
        const options = (rng() < 0.5 ? [a, b] : [b, a]) as [string, string];
        candidates.push({ kind: 'compare', stat, options, correct: av > bv ? a : b });
      }
    }
  }
  // osobine što ravnomjernije, bez ponavljanja istog para
  const picked: CompareQuestion[] = [];
  const usedPairs = new Set<string>();
  const statCount: Partial<Record<StatKey, number>> = {};
  for (const q of shuffled(candidates, rng)) {
    if (picked.length >= count) break;
    const pair = [...q.options].sort().join('|');
    if (usedPairs.has(pair)) continue;
    const limit = Math.ceil(count / stats.length);
    if ((statCount[q.stat] ?? 0) >= limit) continue;
    usedPairs.add(pair);
    statCount[q.stat] = (statCount[q.stat] ?? 0) + 1;
    picked.push(q);
  }
  return picked;
}

/** Kviz: 1★ bar 50% tačnih · 2★ bar 70% · 3★ bar 90%. */
export function quizStars(correct: number, total: number): 0 | 1 | 2 | 3 {
  if (!total) return 0;
  const p = correct / total;
  return p >= 0.9 ? 3 : p >= 0.7 ? 2 : p >= 0.5 ? 1 : 0;
}

/** Rikijeva varka: 3★ bez greške · 2★ jedna · 1★ dvije · više = ponovi. */
export function trickStars(mistakes: number): 0 | 1 | 2 | 3 {
  return mistakes <= 0 ? 3 : mistakes === 1 ? 2 : mistakes === 2 ? 1 : 0;
}
