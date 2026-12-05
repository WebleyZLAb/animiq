// Sva pitanja kviza (balkan/pitanja.md): automatsko poređenje, Poredaj, Tačno/Netačno,
// Dopuni i Gdje živi. Ručna pitanja dolaze iz data/balkan-pitanja.json i ulaze u igru samo
// ako nisu označena za provjeru.

import type { CardMap, StatKey } from './cards.ts';
import { type Rng, shuffled } from './rng.ts';
import { generateCompareQuiz, type CompareQuestion } from './quiz.ts';

export type Zone = 'rijeka' | 'planina' | 'suma';
export const ZONES: Zone[] = ['rijeka', 'planina', 'suma'];

export type BankItem = {
  id: string;
  zivotinja: string;
  tip: 'tn' | 'dop';
  bs: string;
  odgovor: boolean | string;
  opcije?: string[];
  zasto: string;
  provjeriti?: boolean;
};

export type TrickItem = {
  id: string;
  zivotinja: string;
  bs: string;
  istina: boolean;
  odgovor: string;
  govori?: string;
  provjeriti?: boolean;
};

export type TnQuestion = { kind: 'tn'; id: string; animal: string; text: string; answer: boolean; why: string };
export type DopQuestion = { kind: 'dop'; id: string; animal: string; text: string; options: string[]; correct: string; why: string };
export type WhereQuestion = { kind: 'gdje'; animal: string; options: Zone[]; correct: Zone };
export type OrderQuestion = { kind: 'poredaj'; stat: StatKey; options: string[]; correct: string[] };
export type Question = CompareQuestion | TnQuestion | DopQuestion | WhereQuestion | OrderQuestion;

export type QuizSlot =
  | { kind: 'compare'; count: number; stats: StatKey[] }
  | { kind: 'tn' | 'dop'; count: number; animals?: string[]; zone?: Zone }
  | { kind: 'gdje'; count: number; animals?: string[] }
  | { kind: 'poredaj'; stat: StatKey };

export type QuizContext = {
  owned: readonly string[];
  cards: CardMap;
  bank: readonly BankItem[];
  zones: Readonly<Record<string, Zone | null | undefined>>;
  rng: Rng;
};

export function usable<T extends { provjeriti?: boolean }>(items: readonly T[]): T[] {
  return items.filter((x) => !x.provjeriti);
}

export function fromBank(b: BankItem): TnQuestion | DopQuestion {
  if (b.tip === 'tn') return { kind: 'tn', id: b.id, animal: b.zivotinja, text: b.bs, answer: b.odgovor === true, why: b.zasto };
  return { kind: 'dop', id: b.id, animal: b.zivotinja, text: b.bs, options: [...(b.opcije ?? [])], correct: String(b.odgovor), why: b.zasto };
}

/** Tri životinje sa jasnom razlikom (bar 30% između susjednih), poredane od najmanjeg. */
export function orderQuestion(owned: readonly string[], stat: StatKey, cards: CardMap, rng: Rng): OrderQuestion | null {
  for (let tries = 0; tries < 300; tries++) {
    const three = shuffled(owned, rng).slice(0, 3);
    if (three.length < 3) return null;
    const sorted = [...three].sort((a, b) => cards[a].stats[stat] - cards[b].stats[stat]);
    const ok = sorted.every((id, i) => i === 0 || cards[id].stats[stat] >= cards[sorted[i - 1]].stats[stat] * 1.3);
    if (ok) return { kind: 'poredaj', stat, options: three, correct: sorted };
  }
  return null;
}

/**
 * Sastavi kviz po slotovima. Ručna pitanja su samo o životinjama koje igrač ima; ako ih nema
 * dovoljno, mjesto popuni automatsko poređenje. Redoslijed se miješa, Poredaj ide prvi.
 */
export function buildQuiz(slots: readonly QuizSlot[], ctx: QuizContext): Question[] {
  const { owned, cards, bank, zones, rng } = ctx;
  const out: Question[] = [];
  const usedBank = new Set<string>();
  let missing = 0;

  for (const slot of slots) {
    if (slot.kind === 'compare') {
      out.push(...generateCompareQuiz(owned, slot.stats, slot.count, cards, rng));
      continue;
    }
    if (slot.kind === 'poredaj') {
      const q = orderQuestion(owned, slot.stat, cards, rng);
      if (q) out.push(q);
      else missing++;
      continue;
    }
    const allowed = owned.filter(
      (id) => (!slot.animals || slot.animals.includes(id)) && (slot.kind === 'gdje' || !('zone' in slot) || !slot.zone || zones[id] === slot.zone),
    );
    if (slot.kind === 'gdje') {
      const withZone = shuffled(allowed.filter((id) => zones[id]), rng).slice(0, slot.count);
      for (const id of withZone) out.push({ kind: 'gdje', animal: id, options: [...ZONES], correct: zones[id] as Zone });
      missing += slot.count - withZone.length;
      continue;
    }
    const pool = shuffled(
      usable(bank).filter((b) => b.tip === slot.kind && allowed.includes(b.zivotinja) && !usedBank.has(b.id)),
      rng,
    );
    // prvo po jedno pitanje po životinji, pa tek onda ponavljanje
    const picked: BankItem[] = [];
    for (const b of pool) if (picked.length < slot.count && !picked.some((p) => p.zivotinja === b.zivotinja)) picked.push(b);
    for (const b of pool) if (picked.length < slot.count && !picked.includes(b)) picked.push(b);
    picked.forEach((b) => usedBank.add(b.id));
    out.push(...picked.map(fromBank));
    missing += slot.count - picked.length;
  }

  if (missing > 0) {
    const have = new Set(out.filter((q): q is CompareQuestion => q.kind === 'compare').map((q) => [...q.options].sort().join('|')));
    const extra = generateCompareQuiz(owned, ['brzina', 'tezina', 'duzina', 'zivot'], missing + have.size, cards, rng)
      .filter((q) => !have.has([...q.options].sort().join('|')))
      .slice(0, missing);
    out.push(...extra);
  }

  const order = out.filter((q) => q.kind === 'poredaj');
  return [...order, ...shuffled(out.filter((q) => q.kind !== 'poredaj'), rng)];
}

export function shuffleOptions(q: Question, rng: Rng): Question {
  if (q.kind === 'dop') return { ...q, options: shuffled(q.options, rng) };
  return q;
}

export type Answer = string | boolean | string[];

/** O kojim životinjama je pitanje (za status znanja karte). */
export function questionAnimals(q: Question): string[] {
  return q.kind === 'compare' || q.kind === 'poredaj' ? [...q.options] : [q.animal];
}

export function isCorrect(q: Question, a: Answer): boolean {
  switch (q.kind) {
    case 'compare':
    case 'dop':
    case 'gdje':
      return a === q.correct;
    case 'tn':
      return a === q.answer;
    case 'poredaj':
      return Array.isArray(a) && a.length === q.correct.length && a.every((id, i) => id === q.correct[i]);
  }
}

/** Pipov savjet: ukloni jedan netačan odgovor (samo pitanja sa 3+ ponuđena odgovora). */
export function pipRemovable(q: Question, removed: readonly string[], rng: Rng): string | null {
  if (q.kind !== 'dop' && q.kind !== 'gdje') return null;
  const wrong = (q.options as string[]).filter((o) => o !== q.correct && !removed.includes(o));
  if (wrong.length <= 1 && removed.length >= 1) return null; // ostaju bar 2 odgovora
  return wrong.length ? shuffled(wrong, rng)[0] : null;
}
