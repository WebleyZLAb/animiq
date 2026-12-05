// Šef Balkana "Brana-matik 3000" (balkan/nivoi.md): tri faze, traka brane od 100 poena.
// Faza 1 duel (svaka osvojena runda −8) · faza 2 brza runda (svaki tačan −6, prolaz 4/6) ·
// faza 3 finalni duel protiv Rikijevih najjačih karata (pobjeda ruši ostatak).
// Izgubljena faza se ponavlja sama: "Nastavi" za 5 ⚪ (jednom) ili ponovo kasnije za 2 🐟.

import type { Rng } from './rng.ts';
import { sample } from './rng.ts';

export const DAM_MAX = 100;
export const DAM_PER_ROUND = 8;
export const DAM_PER_ANSWER = 6;
export const QUICK_PASS = 4;
export const CONTINUE_PEARLS = 5;
export const BOSS_FISH = 2;
/** XP za prvu pobjedu nad šefom (pored običnih XP za zvjezdice). */
export const BOSS_XP = 150;

export type BossPhase = 1 | 2 | 3;

export type BossProgress = {
  phase: BossPhase;
  dam: number; // koliko je brane ostalo
  damAtPhaseStart: number;
  lostPhase: boolean;
  usedContinue: boolean;
};

export function newBoss(): BossProgress {
  return { phase: 1, dam: DAM_MAX, damAtPhaseStart: DAM_MAX, lostPhase: false, usedContinue: false };
}

/** Faza 1 je duel: brana gubi 8 za svaku osvojenu rundu; prolaz samo pobjedom. */
export function afterDuelPhase(p: BossProgress, won: boolean, roundsWon: number): BossProgress {
  if (p.phase === 3) {
    return won ? { ...p, dam: 0 } : lose(p);
  }
  if (!won) return lose(p);
  const dam = Math.max(1, p.dam - roundsWon * DAM_PER_ROUND);
  return { ...p, phase: 2, dam, damAtPhaseStart: dam };
}

/** Faza 2 je brza runda: −6 za svaki tačan, prolaz sa bar 4 tačna. */
export function afterQuickPhase(p: BossProgress, correct: number): BossProgress {
  if (correct < QUICK_PASS) return lose(p);
  const dam = Math.max(1, p.dam - correct * DAM_PER_ANSWER);
  return { ...p, phase: 3, dam, damAtPhaseStart: dam };
}

function lose(p: BossProgress): BossProgress {
  return { ...p, dam: p.damAtPhaseStart, lostPhase: true };
}

export function withContinue(p: BossProgress): BossProgress {
  return { ...p, usedContinue: true };
}

export function bossWon(p: BossProgress): boolean {
  return p.dam === 0;
}

/** ★ pobjeda · ★★ bez "Nastavi" · ★★★ nijedna faza izgubljena. */
export function bossStars(p: BossProgress): 0 | 1 | 2 | 3 {
  if (!bossWon(p)) return 0;
  return p.usedContinue ? 1 : p.lostPhase ? 2 : 3;
}

/**
 * Finale: Riki "Teško" (pamti karte) sa 2 aduta iz najjačih balkanskih karata + 6 nasumičnih.
 * Prijedlog iz balans-duela.md nalaz 6: sa svih 5 najjačih dijete pobjeđuje samo ~13%,
 * sa 2 aduta ~32% (cilj za šefa ~30-40%).
 */
export const BOSS_FINAL_RIKI = ['medvjed', 'orao', 'vuk', 'divokoza', 'ris'];
export const BOSS_FINAL_TRUMPS = 2;

export function finalDecks(balkan: readonly string[], rng: Rng, size = 8) {
  const trumps = sample(BOSS_FINAL_RIKI, BOSS_FINAL_TRUMPS, rng);
  const rest = sample(balkan.filter((id) => !trumps.includes(id)), size * 2 - trumps.length, rng);
  const riki = sample([...trumps, ...rest.slice(0, size - trumps.length)], size, rng);
  return { player: rest.slice(size - trumps.length), riki, trumps };
}
