// Status znanja karte (gdd.md 7a.2 i sekcija o Albumu): Viđena → Poznata (3 tačna) → Savladana
// (5 tačnih, u bar 2 različita dana). XP za znanje se daje jednom, pri prelazu statusa.

import { KNOWLEDGE_XP } from './economy.ts';

export type Knowledge = { ok: number; days: string[] };
export type KnowLevel = 'nova' | 'poznata' | 'savladana';

export const KNOWN_AT = 3;
export const MASTERED_AT = 5;
export const MASTERED_DAYS = 2;

export function knowLevel(k: Knowledge | undefined): KnowLevel {
  if (!k) return 'nova';
  if (k.ok >= MASTERED_AT && k.days.length >= MASTERED_DAYS) return 'savladana';
  if (k.ok >= KNOWN_AT) return 'poznata';
  return 'nova';
}

/** Jedan tačan odgovor o životinji. Vraća novi zapis, XP za eventualni prelaz statusa i novi status. */
export function learnOne(k: Knowledge | undefined, today: string): { next: Knowledge; xp: number; up: KnowLevel | null } {
  const before = knowLevel(k);
  const days = k?.days ?? [];
  const next: Knowledge = { ok: (k?.ok ?? 0) + 1, days: days.includes(today) ? days : [...days, today].slice(-5) };
  const after = knowLevel(next);
  if (after === before) return { next, xp: 0, up: null };
  return { next, xp: after === 'savladana' ? KNOWLEDGE_XP.mastered : KNOWLEDGE_XP.known, up: after };
}

/** Lokalni datum kao 'YYYY-MM-DD' (dan za dnevnu stazu i za savladane karte). */
export function dayKey(now: number): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
