// Duel sa Rikijem — pravila iz vrste-igara.md sekcija 1 i balkan/balans-duela.md.
// Čista logika: svaka funkcija vraća novo stanje, ništa se ne mijenja na mjestu.

import { type CardMap, type StatKey, type Percentiles, percentiles, bestStat } from './cards.ts';
import { type Rng, pickOne, shuffled, sample } from './rng.ts';

export type RikiLevel = 'lako' | 'srednje' | 'tesko';
export type Side = 'player' | 'riki';

export type DuelConfig = {
  stats: StatKey[];
  riki: RikiLevel;
  maxRounds: number;
  /** "Mali su jaki": manji broj pobjeđuje. */
  lowerWins?: boolean;
};

export type RoundResult = {
  round: number;
  stat: StatKey;
  chooser: Side;
  playerCard: string;
  rikiCard: string;
  playerValue: number;
  rikiValue: number;
  outcome: Side | 'draw';
  /** Koliko karata je pobjednik uzeo (2 + kasa). */
  taken: number;
};

export type DuelState = {
  cfg: DuelConfig;
  pool: string[]; // skup iz kojeg su podijeljene karte (za procjenu jačine)
  player: string[]; // [0] je gornja karta
  riki: string[];
  pot: string[];
  turn: Side; // ko bira osobinu
  round: number;
  playerRoundsWon: number;
  rikiSeen: string[]; // igračeve karte koje je Riki već vidio (Teško ih pamti)
  history: RoundResult[];
};

export const DEFAULT_MAX_ROUNDS = 12;

/**
 * Dijeli oba špila iz istog skupa, kao jedan promiješan špil. `rig.mix` su karte koje moraju
 * ući u igru (naizmjenično igraču i Rikiju) — npr. karte sa jednakim brojevima za prvu kasu.
 */
export function dealDecks(
  pool: readonly string[],
  size: number,
  rng: Rng,
  rig?: { playerFirst?: string; rikiFirst?: string; mix?: string[] },
): { player: string[]; riki: string[] } {
  const fixed = [rig?.playerFirst, rig?.rikiFirst].filter(Boolean) as string[];
  const mix = shuffled((rig?.mix ?? []).filter((id) => pool.includes(id) && !fixed.includes(id)), rng).slice(0, size * 2 - fixed.length);
  const rest = pool.filter((id) => !fixed.includes(id) && !mix.includes(id));
  const needed = size * 2 - fixed.length - mix.length;
  if (rest.length < needed) throw new Error(`Premalo karata u skupu: ${pool.length} za ${size}+${size}`);
  const drawn = sample(rest, needed, rng);
  const player = rig?.playerFirst ? [rig.playerFirst] : [];
  const riki = rig?.rikiFirst ? [rig.rikiFirst] : [];
  mix.forEach((id, i) => ((i % 2 === 0 ? player : riki).length < size ? (i % 2 === 0 ? player : riki) : i % 2 === 0 ? riki : player).push(id));
  while (player.length < size) player.push(drawn.shift()!);
  while (riki.length < size) riki.push(drawn.shift()!);
  if (!mix.length) return { player, riki };
  return { player: rig?.playerFirst ? player : shuffled(player, rng), riki: rig?.rikiFirst ? riki : shuffled(riki, rng) };
}

export function createDuel(
  cfg: DuelConfig,
  decks: { player: string[]; riki: string[] },
  pool: readonly string[],
  firstTurn: Side = 'player',
): DuelState {
  return {
    cfg,
    pool: [...pool],
    player: [...decks.player],
    riki: [...decks.riki],
    pot: [],
    turn: firstTurn,
    round: 0,
    playerRoundsWon: 0,
    rikiSeen: [],
    history: [],
  };
}

export function isOver(s: DuelState): boolean {
  return s.player.length === 0 || s.riki.length === 0 || s.round >= s.cfg.maxRounds;
}

/** Jačina osobine na karti, okrenuta ako manji broj pobjeđuje. */
function strength(pct: Percentiles, lowerWins: boolean | undefined) {
  if (!lowerWins) return pct;
  const flipped = {} as Percentiles;
  for (const k of Object.keys(pct) as StatKey[]) {
    flipped[k] = {};
    for (const id of Object.keys(pct[k])) flipped[k][id] = 1 - pct[k][id];
  }
  return flipped;
}

/** Riki bira osobinu za svoju gornju kartu, po svojoj težini. */
export function rikiPick(s: DuelState, cards: CardMap, rng: Rng): StatKey {
  const { stats, riki: level, lowerWins } = s.cfg;
  const card = s.riki[0];
  const pct = strength(percentiles(s.pool, cards), lowerWins);
  if (level === 'lako') return pickOne(stats, rng);
  if (level === 'srednje') return rng() < 0.6 ? bestStat(card, stats, pct) : pickOne(stats, rng);
  // Teško: bira osobinu sa najvećom šansom protiv karata koje igrač još može imati
  const candidates = s.pool.filter((id) => id !== card && !s.rikiSeen.includes(id));
  const opp = candidates.length ? candidates : s.pool.filter((id) => id !== card);
  const beats = (k: StatKey) =>
    opp.filter((o) =>
      lowerWins ? cards[card].stats[k] < cards[o].stats[k] : cards[card].stats[k] > cards[o].stats[k],
    ).length;
  return stats.reduce((best, k) => (beats(k) > beats(best) ? k : best), stats[0]);
}

/** Odigra jednu rundu sa izabranom osobinom. */
export function playRound(s: DuelState, stat: StatKey, cards: CardMap, rng: Rng): { state: DuelState; result: RoundResult } {
  if (isOver(s)) throw new Error('Duel je završen');
  if (!s.cfg.stats.includes(stat)) throw new Error(`Osobina ${stat} nije dozvoljena u ovom duelu`);

  const [a, ...player] = s.player;
  const [b, ...riki] = s.riki;
  const av = cards[a].stats[stat];
  const bv = cards[b].stats[stat];
  const taken = shuffled([a, b, ...s.pot], rng);

  let outcome: RoundResult['outcome'];
  if (av === bv) outcome = 'draw';
  else outcome = (av > bv) !== !!s.cfg.lowerWins ? 'player' : 'riki';

  const next: DuelState = {
    ...s,
    player,
    riki,
    pot: outcome === 'draw' ? taken : [],
    round: s.round + 1,
    rikiSeen: s.rikiSeen.includes(a) ? s.rikiSeen : [...s.rikiSeen, a],
    // ko izgubi rundu, protivnik bira sljedeći put; kod neriješenog bira isti
    turn: outcome === 'draw' ? s.turn : outcome,
    playerRoundsWon: s.playerRoundsWon + (outcome === 'player' ? 1 : 0),
  };
  if (outcome === 'player') next.player = [...player, ...taken];
  if (outcome === 'riki') next.riki = [...riki, ...taken];

  const result: RoundResult = {
    round: next.round,
    stat,
    chooser: s.turn,
    playerCard: a,
    rikiCard: b,
    playerValue: av,
    rikiValue: bv,
    outcome,
    taken: outcome === 'draw' ? 0 : taken.length,
  };
  next.history = [...s.history, result];
  return { state: next, result };
}

export type DuelOutcome = { won: boolean; stars: 0 | 1 | 2 | 3; rounds: number; roundShare: number };

/** Zvjezdice po udjelu osvojenih rundi: ★ pobjeda · ★★ bar 60% · ★★★ bar 80%. */
export function duelOutcome(s: DuelState): DuelOutcome {
  const won = s.player.length > s.riki.length;
  const roundShare = s.round ? s.playerRoundsWon / s.round : 0;
  let stars: DuelOutcome['stars'] = 0;
  if (won) stars = roundShare >= 0.8 ? 3 : roundShare >= 0.6 ? 2 : 1;
  return { won, stars, rounds: s.round, roundShare };
}

/** Runda u kojoj je igrač prvi put osvojio `n` rundi zaredom (neriješeno prekida niz). */
export function winStreakAt(history: readonly RoundResult[], n = 3): number | null {
  let run = 0;
  for (const r of history) {
    run = r.outcome === 'player' ? run + 1 : 0;
    if (run >= n) return r.round;
  }
  return null;
}

/**
 * Izazov "3 zaredom" (nivo 3-2): cilj je 3 osvojene runde zaredom, duel staje čim se to desi.
 * ★ cilj ispunjen · ★★ i bez neriješenog do tada · ★★★ i u prvih 6 rundi.
 */
export function streakOutcome(s: DuelState): DuelOutcome {
  const at = winStreakAt(s.history);
  const roundShare = s.round ? s.playerRoundsWon / s.round : 0;
  if (at === null) return { won: false, stars: 0, rounds: s.round, roundShare };
  const clean = !s.history.slice(0, at).some((r) => r.outcome === 'draw');
  const stars = !clean ? 1 : at <= 6 ? 3 : 2;
  return { won: true, stars, rounds: at, roundShare };
}
