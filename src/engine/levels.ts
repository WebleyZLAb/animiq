// Postavka nivoa Balkana — prepisano iz balkan/nivoi.md (Epizode 1-3 i šef).

import type { StatKey } from './cards.ts';
import type { RikiLevel } from './duel.ts';
import type { QuizSlot } from './questions.ts';

const ALL: StatKey[] = ['brzina', 'tezina', 'duzina', 'zivot'];

type DuelBase = {
  id: string;
  fish: number;
  cards: number;
  stats: StatKey[];
  riki: RikiLevel;
  lowerWins?: boolean;
  rig?: { playerFirst?: string; rikiFirst?: string; mix?: string[] };
};

export type LevelDef =
  | (DuelBase & { type: 'duel' })
  | (DuelBase & { type: 'izazov'; goal: '3-zaredom' | 'mali-su-jaki' })
  | { id: string; type: 'upoznaj'; fish: 0; animal: string; question: string }
  | { id: string; type: 'kviz'; fish: number; slots: QuizSlot[] }
  | { id: string; type: 'varka'; fish: number; statements: string[]; pipHint?: string }
  | { id: string; type: 'sef'; fish: number };

export type LevelType = LevelDef['type'];

export type EpisodeDef = {
  id: string;
  number: number;
  title: { bs: string; en: string };
  levels: LevelDef[];
  /** kratak upoznaj + karta na kraju epizode */
  rewardAnimal: string;
  rewardQuestion: string;
  chest: 'srebrna';
  /** "Katin poklon za stanište" — samo epizode 1-2 (staniste.md, sekcija 3) */
  habitatGift: number;
  /** Pipovi savjeti na kraju epizode (Epizoda 2) */
  pipHints: number;
};

export const PROLOG_DUEL: LevelDef = {
  id: 'prolog',
  type: 'duel',
  fish: 0,
  cards: 3,
  stats: ['brzina', 'tezina'],
  riki: 'lako',
  rig: { playerFirst: 'gepard', rikiFirst: 'nilski_konj' },
};

export const EPISODE_1: EpisodeDef = {
  id: 'balkan-1',
  number: 1,
  title: { bs: 'Mutna rijeka', en: 'The Muddy River' },
  rewardAnimal: 'caplja',
  rewardQuestion: 'caplja-tn1',
  chest: 'srebrna',
  habitatGift: 380,
  pipHints: 0,
  levels: [
    { id: '1-1', type: 'duel', fish: 1, cards: 3, stats: ['brzina', 'tezina'], riki: 'lako' },
    { id: '1-2', type: 'upoznaj', fish: 0, animal: 'vidra', question: 'vidra-tn1' },
    { id: '1-3', type: 'duel', fish: 1, cards: 4, stats: ['brzina', 'tezina', 'duzina'], riki: 'lako' },
    { id: '1-4', type: 'kviz', fish: 1, slots: [{ kind: 'compare', count: 5, stats: ['brzina', 'tezina'] }] },
    { id: '1-5', type: 'upoznaj', fish: 0, animal: 'dabar', question: 'dabar-tn1' },
    { id: '1-6', type: 'duel', fish: 1, cards: 4, stats: ALL, riki: 'lako' },
  ],
};

export const EPISODE_2: EpisodeDef = {
  id: 'balkan-2',
  number: 2,
  title: { bs: 'Vrh planine', en: 'The Mountain Top' },
  rewardAnimal: 'divokoza',
  rewardQuestion: 'divokoza-tn1',
  chest: 'srebrna',
  habitatGift: 520,
  pipHints: 3,
  levels: [
    { id: '2-1', type: 'duel', fish: 1, cards: 6, stats: ALL, riki: 'srednje' },
    { id: '2-2', type: 'upoznaj', fish: 0, animal: 'ris', question: 'ris-dop2' },
    {
      id: '2-3',
      type: 'varka',
      fish: 1,
      statements: ['varka-dabar-riba', 'varka-vidra-dan', 'varka-ris-rep', 'istina-dabar-zubi'],
      pipHint: 'istina-dabar-zubi',
    },
    {
      id: '2-4',
      type: 'kviz',
      fish: 1,
      slots: [
        { kind: 'compare', count: 2, stats: ['brzina', 'tezina', 'duzina'] },
        { kind: 'tn', count: 2, animals: ['vidra', 'dabar', 'caplja', 'ris'] },
        { kind: 'gdje', count: 1, animals: ['vidra', 'ris'] },
      ],
    },
    {
      id: '2-5',
      type: 'duel',
      fish: 1,
      cards: 6,
      stats: ALL,
      riki: 'srednje',
      // karte sa jednakim brojevima (30 kg, 50 km/h, 60 km/h) da se kasa desi prirodno
      rig: { mix: ['ris', 'dabar', 'srna', 'divokoza', 'medvjed', 'vuk'] },
    },
    { id: '2-6', type: 'upoznaj', fish: 0, animal: 'orao', question: 'orao-tn1' },
  ],
};

export const EPISODE_3: EpisodeDef = {
  id: 'balkan-3',
  number: 3,
  title: { bs: 'Šuma zamki', en: 'The Forest of Traps' },
  rewardAnimal: 'srna',
  rewardQuestion: 'srna-tn1',
  chest: 'srebrna',
  habitatGift: 0,
  pipHints: 0,
  levels: [
    { id: '3-1', type: 'duel', fish: 1, cards: 8, stats: ALL, riki: 'srednje' },
    { id: '3-2', type: 'izazov', goal: '3-zaredom', fish: 1, cards: 6, stats: ALL, riki: 'srednje' },
    { id: '3-3', type: 'upoznaj', fish: 0, animal: 'medvjed', question: 'medvjed-tn1' },
    {
      id: '3-4',
      type: 'kviz',
      fish: 1,
      slots: [
        { kind: 'poredaj', stat: 'tezina' },
        { kind: 'compare', count: 2, stats: ALL },
        { kind: 'tn', count: 2 },
        { kind: 'dop', count: 1 },
      ],
    },
    { id: '3-5', type: 'upoznaj', fish: 0, animal: 'vuk', question: 'vuk-dop2' },
    {
      id: '3-6',
      type: 'varka',
      fish: 1,
      statements: ['varka-vuk-mjesec', 'varka-medvjed-meso', 'varka-srna-podne', 'istina-psi-vukovi', 'istina-divokoza-skok'],
    },
    { id: '3-7', type: 'izazov', goal: 'mali-su-jaki', fish: 1, cards: 6, stats: ALL, riki: 'srednje', lowerWins: true },
  ],
};

export const EPISODES: EpisodeDef[] = [EPISODE_1, EPISODE_2, EPISODE_3];

export const BOSS: LevelDef = { id: 'sef', type: 'sef', fish: 2 };
export const BOSS_CHEST_ID = 'balkan-sef';

/** Brza runda šefa (pitanja.md sekcija 4); POG čeka slike, zato umjesto njega Gdje živi. */
export const BOSS_QUICK: QuizSlot[] = [
  { kind: 'tn', count: 1, zone: 'rijeka' },
  { kind: 'tn', count: 1, zone: 'planina' },
  { kind: 'tn', count: 1, zone: 'suma' },
  { kind: 'compare', count: 1, stats: ['tezina'] },
  { kind: 'dop', count: 1 },
  { kind: 'gdje', count: 1 },
];

/** Nivoi sa zvjezdicama za Zlatnu stranicu (duel, kviz, varka, izazov, šef). */
export const STARRED_LEVELS: string[] = [
  ...EPISODES.flatMap((e) => e.levels.filter((l) => l.type !== 'upoznaj').map((l) => l.id)),
  BOSS.id,
];

/** Nivo je otključan kad je prethodni pređen (Upoznaj se računa kao pređen bez zvjezdica). */
export function isUnlocked(ep: EpisodeDef, index: number, done: Record<string, unknown>): boolean {
  return index === 0 || ep.levels[index - 1].id in done;
}

/** Epizoda je otvorena kad je otvorena škrinja prethodne. */
export function episodeOpen(index: number, chests: readonly string[]): boolean {
  return index === 0 || chests.includes(EPISODES[index - 1].id);
}

export function bossOpen(chests: readonly string[]): boolean {
  return chests.includes(EPISODES[EPISODES.length - 1].id);
}

/** Kapija sljedeće regije (nivoi.md): šef + nivo igrača 5 + stanište faze 1-3. */
export const GATE_LEVEL = 5;
