/// <reference types="node" />
// Testovi engine-a. Pokretanje: npm test (node --test, bez dodatnih paketa).
// Brojevi balansa se porede sa tools/rezultat_simulacije.md (tabela B).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cardsFromData, percentiles, bestStat, STAT_KEYS, type StatKey } from './cards.ts';
import { makeRng, pickOne, type Rng } from './rng.ts';
import { createDuel, dealDecks, playRound, rikiPick, isOver, duelOutcome, winStreakAt, streakOutcome, type DuelState, type RikiLevel } from './duel.ts';
import { buildQuiz, isCorrect, orderQuestion, pipRemovable, usable, type BankItem, type TrickItem, type Zone } from './questions.ts';
import { newBoss, afterDuelPhase, afterQuickPhase, withContinue, bossStars, bossWon, finalDecks, BOSS_FINAL_RIKI } from './boss.ts';
import { generateCompareQuiz, quizStars, trickStars } from './quiz.ts';
import { buyElement, residents, phaseAnimals, phaseComplete, phaseCost, elementFact, needsFromData, type HabitatPhase } from './habitat.ts';
import { EPISODE_1, EPISODES, STARRED_LEVELS, BOSS_QUICK } from './levels.ts';
import { levelUpReward } from './economy.ts';
import { regenFish, spendFish, msToNextFish, levelFromXp, levelReward, FISH_REGEN_MS } from './economy.ts';

const raw = JSON.parse(readFileSync(new URL('../data/animals.json', import.meta.url), 'utf8'));
const cards = cardsFromData(raw);
const SIM_POOL = Object.values(cards)
  .filter((c) => c.set === 'pocetni' || c.set === 'prica')
  .map((c) => c.id);

// ---------- karte ----------

test('baza: 28 životinja, 4 osobine sa brojevima', () => {
  assert.equal(Object.keys(cards).length, 28);
  for (const c of Object.values(cards)) {
    for (const k of STAT_KEYS) assert.ok(c.stats[k] > 0, `${c.id}.${k}`);
  }
});

test('nepotvrđene činjenice ne ulaze u igru', () => {
  const all = raw.zivotinje.flatMap((a: any) => a.cinjenice ?? []);
  const unconfirmed = all.filter((c: any) => c.provjeriti).length;
  const inGame = Object.values(cards).reduce((n, c) => n + c.cinjenice.length, 0);
  assert.equal(inGame, all.length - unconfirmed);
});

// ---------- duel: pravila ----------

const cfg = (riki: RikiLevel = 'lako', stats: StatKey[] = [...STAT_KEYS], lowerWins = false) => ({
  stats,
  riki,
  maxRounds: 12,
  lowerWins,
});

test('veći broj pobjeđuje, pobjednik uzima obje karte na dno', () => {
  const s = createDuel(cfg(), { player: ['gepard', 'vidra'], riki: ['nilski_konj', 'dabar'] }, SIM_POOL);
  const { state, result } = playRound(s, 'brzina', cards, makeRng(1));
  assert.equal(result.outcome, 'player');
  assert.deepEqual(state.player.slice(0, 1), ['vidra']);
  assert.equal(state.player.length, 3);
  assert.deepEqual(state.riki, ['dabar']);
  assert.equal(state.turn, 'player');
});

test('ko izgubi rundu, protivnik bira sljedeći put', () => {
  const s = createDuel(cfg(), { player: ['vidra', 'dabar'], riki: ['slon', 'lav'] }, SIM_POOL);
  const { state } = playRound(s, 'tezina', cards, makeRng(1));
  assert.equal(state.turn, 'riki');
});

test('neriješeno: karte idu u kasu, uzima ih sljedeći pobjednik', () => {
  const same = Object.values(cards).find((c) => c.id !== 'ris' && c.stats.tezina === cards.ris.stats.tezina);
  assert.ok(same, 'treba par sa istom težinom');
  let s = createDuel(cfg(), { player: ['ris', 'slon'], riki: [same!.id, 'vidra'] }, SIM_POOL);
  let r = playRound(s, 'tezina', cards, makeRng(2));
  assert.equal(r.result.outcome, 'draw');
  assert.equal(r.state.pot.length, 2);
  r = playRound(r.state, 'tezina', cards, makeRng(2));
  assert.equal(r.result.outcome, 'player');
  assert.equal(r.result.taken, 4);
  assert.equal(r.state.player.length, 4);
});

test('"Mali su jaki": manji broj pobjeđuje', () => {
  const s = createDuel(cfg('lako', [...STAT_KEYS], true), { player: ['vidra'], riki: ['slon'] }, SIM_POOL);
  assert.equal(playRound(s, 'tezina', cards, makeRng(1)).result.outcome, 'player');
});

test('nedozvoljena osobina se odbija', () => {
  const s = createDuel(cfg('lako', ['brzina', 'tezina']), { player: ['vidra'], riki: ['slon'] }, SIM_POOL);
  assert.throws(() => playRound(s, 'zivot', cards, makeRng(1)));
});

test('kraj poslije 12 rundi', () => {
  let s = createDuel(cfg(), dealDecks(SIM_POOL, 8, makeRng(3)), SIM_POOL);
  const rng = makeRng(3);
  while (!isOver(s)) s = playRound(s, pickOne(s.cfg.stats, rng), cards, rng).state;
  assert.ok(s.round <= 12);
});

test('namješten prolog: gepard protiv nilskog konja', () => {
  const d = dealDecks(SIM_POOL, 3, makeRng(4), { playerFirst: 'gepard', rikiFirst: 'nilski_konj' });
  assert.equal(d.player[0], 'gepard');
  assert.equal(d.riki[0], 'nilski_konj');
  assert.equal(new Set([...d.player, ...d.riki]).size, 6);
});

test('zvjezdice po udjelu osvojenih rundi', () => {
  const base = createDuel(cfg(), { player: [], riki: [] }, SIM_POOL);
  const mk = (won: number, rounds: number, p: number, r: number): DuelState => ({
    ...base,
    round: rounds,
    playerRoundsWon: won,
    player: Array(p).fill('vidra'),
    riki: Array(r).fill('slon'),
  });
  assert.equal(duelOutcome(mk(5, 5, 6, 0)).stars, 3);
  assert.equal(duelOutcome(mk(4, 6, 6, 0)).stars, 2);
  assert.equal(duelOutcome(mk(5, 10, 5, 3)).stars, 1);
  assert.equal(duelOutcome(mk(2, 10, 2, 6)).stars, 0);
});

// ---------- duel: balans (poređenje sa simulacijom) ----------

function learnerPick(s: DuelState, rng: Rng): StatKey {
  const pct = percentiles(s.pool, cards);
  return rng() < 0.7 ? bestStat(s.player[0], s.cfg.stats, pct) : pickOne(s.cfg.stats, rng);
}

function winRate(size: number, stats: StatKey[], riki: RikiLevel, n: number, seed: number) {
  const rng = makeRng(seed);
  let wins = 0;
  for (let i = 0; i < n; i++) {
    let s = createDuel(cfg(riki, stats), dealDecks(SIM_POOL, size, rng), SIM_POOL);
    while (!isOver(s)) {
      const stat = s.turn === 'player' ? learnerPick(s, rng) : rikiPick(s, cards, rng);
      s = playRound(s, stat, cards, rng).state;
    }
    if (duelOutcome(s).won) wins++;
  }
  return wins / n;
}

// dijete koje uči (70% najjača osobina), tabela B u rezultat_simulacije.md
const BALANCE: Array<[string, number, StatKey[], RikiLevel, number]> = [
  ['1-1', 3, ['brzina', 'tezina'], 'lako', 0.66],
  ['1-3', 4, ['brzina', 'tezina', 'duzina'], 'lako', 0.67],
  ['1-6', 4, [...STAT_KEYS], 'lako', 0.69],
  ['2-1', 6, [...STAT_KEYS], 'srednje', 0.51],
  ['šef', 8, [...STAT_KEYS], 'tesko', 0.38],
];

for (const [name, size, stats, riki, expected] of BALANCE) {
  test(`balans ${name}: dijete koje uči pobjeđuje ~${Math.round(expected * 100)}%`, () => {
    const p = winRate(size, stats, riki, 4000, 11);
    assert.ok(Math.abs(p - expected) < 0.05, `dobijeno ${(p * 100).toFixed(1)}%`);
  });
}

// ---------- kviz ----------

test('kviz: 5 pitanja, različiti parovi, tačan odgovor je veći broj', () => {
  const owned = SIM_POOL.filter((id) => cards[id].set === 'pocetni').concat('vidra');
  const qs = generateCompareQuiz(owned, ['brzina', 'tezina'], 5, cards, makeRng(5));
  assert.equal(qs.length, 5);
  const pairs = new Set(qs.map((q) => [...q.options].sort().join('|')));
  assert.equal(pairs.size, 5);
  for (const q of qs) {
    const [a, b] = q.options;
    const winner = cards[a].stats[q.stat] > cards[b].stats[q.stat] ? a : b;
    assert.equal(q.correct, winner);
  }
});

test('kviz i varka: zvjezdice', () => {
  assert.equal(quizStars(5, 5), 3);
  assert.equal(quizStars(4, 5), 2);
  assert.equal(quizStars(3, 5), 1);
  assert.equal(quizStars(2, 5), 0);
  assert.deepEqual([0, 1, 2, 3].map(trickStars), [3, 2, 1, 0]);
});

// ---------- stanište ----------

const igre = JSON.parse(readFileSync(new URL('../data/balkan-igre.json', import.meta.url), 'utf8'));
const phase1: HabitatPhase = igre.staniste.faze[0];
const needs = needsFromData(raw);

test('stanište faza 1: 5 elemenata, 450 školjki, sve činjenice provjerene', () => {
  assert.equal(phase1.elementi.length, 5);
  assert.equal(phaseCost(phase1), 450);
  for (const e of phase1.elementi) assert.ok(elementFact(e), e.id);
});

test('stanište: kupovina troši školjke, ne može dvaput ni bez dovoljno školjki', () => {
  const r = buyElement(phase1, 'trska', 100, []);
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.shells, 30);
    assert.deepEqual(buyElement(phase1, 'trska', 100, r.placed), { ok: false, reason: 'vec-postavljeno' });
  }
  assert.deepEqual(buyElement(phase1, 'dabrova_brana', 100, []), { ok: false, reason: 'nema-skoljki' });
});

test('stanište: useljava se životinja čije su sve potrebe postavljene i čiju kartu imaš', () => {
  assert.deepEqual(phaseAnimals(phase1, needs).sort(), ['caplja', 'dabar', 'vidra']);
  assert.deepEqual(residents(needs, ['trska'], ['caplja']), ['caplja']);
  assert.deepEqual(residents(needs, ['trska'], []), []); // nema kartu
  assert.deepEqual(residents(needs, ['vrbe'], ['dabar']), []); // fali brana
  assert.ok(!phaseComplete(phase1, ['trska']));
  assert.ok(phaseComplete(phase1, phase1.elementi.map((e) => e.id)));
});

test('Epizoda 1 sama plaća fazu 1 staništa, i sa samo 1★ na svakom nivou', () => {
  const starred = EPISODE_1.levels.filter((l) => l.type !== 'upoznaj').length;
  const minEarned = starred * levelReward(1, null).shells + 40 + EPISODE_1.habitatGift; // srebrna škrinja najmanje 40
  assert.ok(minEarned >= phaseCost(phase1), `zarada ${minEarned} < ${phaseCost(phase1)}`);
});

// ---------- izazov i šef ----------

const BALKAN = Object.values(cards).filter((c) => c.regija === 'balkan').map((c) => c.id);

test('izazov "3 zaredom": neriješeno prekida niz, zvjezdice', () => {
  const r = (round: number, outcome: 'player' | 'riki' | 'draw') => ({ round, outcome }) as any;
  assert.equal(winStreakAt([r(1, 'player'), r(2, 'draw'), r(3, 'player'), r(4, 'player'), r(5, 'player')]), 5);
  assert.equal(winStreakAt([r(1, 'player'), r(2, 'player'), r(3, 'riki')]), null);
  const base = createDuel(cfg(), { player: [], riki: [] }, SIM_POOL);
  const mk = (h: any[]) => ({ ...base, history: h, round: h.length });
  assert.equal(streakOutcome(mk([r(1, 'player'), r(2, 'player'), r(3, 'player')])).stars, 3);
  assert.equal(streakOutcome(mk([r(1, 'riki'), r(2, 'riki'), r(3, 'riki'), r(4, 'riki'), r(5, 'player'), r(6, 'player'), r(7, 'player')])).stars, 2);
  assert.equal(streakOutcome(mk([r(1, 'draw'), r(2, 'player'), r(3, 'player'), r(4, 'player')])).stars, 1);
});

function streakRate(n: number, seed: number) {
  const rng = makeRng(seed);
  let ok = 0;
  for (let i = 0; i < n; i++) {
    let s = createDuel(cfg('srednje'), dealDecks(BALKAN, 6, rng), BALKAN);
    while (!isOver(s) && winStreakAt(s.history) === null) {
      const stat = s.turn === 'player' ? learnerPick(s, rng) : rikiPick(s, cards, rng);
      s = playRound(s, stat, cards, rng).state;
    }
    if (streakOutcome(s).won) ok++;
  }
  return ok / n;
}

function finalRate(n: number, seed: number) {
  const rng = makeRng(seed);
  let ok = 0;
  for (let i = 0; i < n; i++) {
    let s = createDuel(cfg('tesko'), finalDecks(BALKAN, rng), BALKAN);
    while (!isOver(s)) {
      const stat = s.turn === 'player' ? learnerPick(s, rng) : rikiPick(s, cards, rng);
      s = playRound(s, stat, cards, rng).state;
    }
    if (duelOutcome(s).won) ok++;
  }
  return ok / n;
}

test('balans: izazov 3 zaredom i finale šefa nisu ni prelaki ni nemogući', () => {
  const streak = streakRate(3000, 21);
  const fin = finalRate(3000, 22);
  console.log(`  izazov 3 zaredom: ${(streak * 100).toFixed(0)}% · finale šefa: ${(fin * 100).toFixed(0)}%`);
  assert.ok(streak > 0.3 && streak < 0.9, `izazov ${streak}`);
  assert.ok(fin > 0.25 && fin < 0.45, `finale ${fin}`);
});

test('šef: faze, brana i zvjezdice', () => {
  let p = newBoss();
  p = afterDuelPhase(p, true, 5);
  assert.deepEqual([p.phase, p.dam], [2, 60]);
  p = afterQuickPhase(p, 3); // pao fazu 2
  assert.deepEqual([p.phase, p.dam, p.lostPhase], [2, 60, true]);
  p = afterQuickPhase(p, 5);
  assert.deepEqual([p.phase, p.dam], [3, 30]);
  p = afterDuelPhase(p, true, 4);
  assert.ok(bossWon(p));
  assert.equal(bossStars(p), 2);
  assert.equal(bossStars(withContinue(p)), 1);
  const clean = afterDuelPhase(afterQuickPhase(afterDuelPhase(newBoss(), true, 6), 6), true, 3);
  assert.equal(bossStars(clean), 3);
  const d = finalDecks(BALKAN, makeRng(1));
  assert.equal(d.trumps.length, 2);
  assert.ok(d.trumps.every((id) => BOSS_FINAL_RIKI.includes(id) && d.riki.includes(id)));
  assert.equal(new Set([...d.player, ...d.riki]).size, 16);
});

// ---------- ručna pitanja ----------

const bankRaw = JSON.parse(readFileSync(new URL('../data/balkan-pitanja.json', import.meta.url), 'utf8'));
const bank: BankItem[] = bankRaw.pitanja;
const tricks: TrickItem[] = bankRaw.varke;
const zones: Record<string, Zone> = Object.fromEntries(raw.zivotinje.map((a: any) => [a.id, a.zona]));

test('banka pitanja: svako pitanje ima tačan odgovor među ponuđenim i vezu sa činjenicom', () => {
  for (const b of bank) {
    if (b.tip === 'dop') assert.ok(b.opcije!.includes(b.odgovor as string), b.id);
    assert.ok(cards[b.zivotinja], b.id);
    const ref = (b as any).cinjenica;
    assert.ok(cards[b.zivotinja].cinjenice[ref - 1], `${b.id} → činjenica ${ref}`);
  }
  assert.equal(usable(tricks).length, tricks.length - 1); // orao-noću čeka provjeru
});

test('kviz 2-4: 2 poređenja + 2 T/N + 1 Gdje, samo o kartama koje igrač ima', () => {
  const owned = [...SIM_POOL.filter((id) => cards[id].set === 'pocetni'), 'vidra', 'dabar', 'caplja', 'ris'];
  const qs = buildQuiz(
    [
      { kind: 'compare', count: 2, stats: ['brzina', 'tezina', 'duzina'] },
      { kind: 'tn', count: 2, animals: ['vidra', 'dabar', 'caplja', 'ris'] },
      { kind: 'gdje', count: 1, animals: ['vidra', 'ris'] },
    ],
    { owned, cards, bank, zones, rng: makeRng(7) },
  );
  assert.equal(qs.length, 5);
  assert.equal(qs.filter((q) => q.kind === 'tn').length, 2);
  const g = qs.find((q) => q.kind === 'gdje')!;
  assert.ok(g.kind === 'gdje' && (g.correct === 'rijeka' || g.correct === 'planina'));
  for (const q of qs) if (q.kind === 'tn') assert.ok(owned.includes(q.animal));
});

test('Poredaj: tačan redoslijed od najlakšeg, jasne razlike; Pip uklanja jedan netačan', () => {
  const q = orderQuestion(['vidra', 'ris', 'medvjed', 'dabar'], 'tezina', cards, makeRng(3))!;
  assert.ok(isCorrect(q, q.correct));
  assert.ok(!isCorrect(q, [...q.correct].reverse()));
  const dop = buildQuiz([{ kind: 'dop', count: 1 }], { owned: ['ris'], cards, bank, zones, rng: makeRng(4) })[0];
  const gone = pipRemovable(dop, [], makeRng(1))!;
  assert.ok(gone && dop.kind === 'dop' && gone !== dop.correct);
  assert.equal(pipRemovable(dop, [gone], makeRng(1)), null);
});

// ---------- nivoi Balkana ----------

test('nivoi: svako Upoznaj i varka postoje u banci, 14 nivoa sa zvjezdicama', () => {
  const ids = new Set(bank.map((b) => b.id));
  const trickIds = new Set(usable(tricks).map((t) => t.id));
  for (const ep of EPISODES) {
    assert.ok(ids.has(ep.rewardQuestion), ep.rewardQuestion);
    for (const l of ep.levels) {
      if (l.type === 'upoznaj') assert.ok(ids.has(l.question), l.question);
      if (l.type === 'varka') for (const t of l.statements) assert.ok(trickIds.has(t), t);
      if (l.type === 'varka') assert.ok(l.statements.some((t) => tricks.find((x) => x.id === t)!.istina), `${l.id} ima i istinu`);
    }
  }
  assert.equal(STARRED_LEVELS.length, 14);
  const newAnimals = EPISODES.flatMap((e) => [...e.levels.filter((l) => l.type === 'upoznaj').map((l: any) => l.animal), e.rewardAnimal]);
  assert.deepEqual(newAnimals.sort(), ['caplja', 'dabar', 'divokoza', 'medvjed', 'orao', 'ris', 'srna', 'vidra', 'vuk']);
});

test('brza runda šefa: 6 pitanja kad igrač ima svih 9 karata priče', () => {
  const owned = [...SIM_POOL];
  const qs = buildQuiz(BOSS_QUICK, { owned, cards, bank, zones, rng: makeRng(9) });
  assert.equal(qs.length, 6);
  assert.deepEqual(qs.filter((q) => q.kind === 'tn').map((q: any) => zones[q.animal]).sort(), ['planina', 'rijeka', 'suma']);
});

test('duel 2-5: karte sa jednakim brojevima su u igri, špilovi bez ponavljanja', () => {
  const mix = ['ris', 'dabar', 'srna', 'divokoza', 'medvjed', 'vuk'];
  const d = dealDecks(BALKAN, 6, makeRng(5), { mix });
  const all = [...d.player, ...d.riki];
  assert.equal(new Set(all).size, 12);
  assert.ok(mix.every((id) => all.includes(id)));
});

test('stanište faze 2-3: sve činjenice provjerene, potrebe životinja su u svojoj fazi', () => {
  const [, p2, p3] = igre.staniste.faze as HabitatPhase[];
  for (const e of [...p2.elementi, ...p3.elementi]) assert.ok(elementFact(e), e.id);
  assert.deepEqual(phaseAnimals(p2, needs).sort(), ['divokoza', 'orao', 'ris']);
  assert.deepEqual(phaseAnimals(p3, needs).sort(), ['medvjed', 'srna', 'vuk']);
});

test('novi nivo igrača: +50 🐚, svaki 5. nivo i biseri', () => {
  assert.equal(levelUpReward(0, 100), null);
  assert.deepEqual(levelUpReward(300, 360), { level: 2, shells: 50, pearls: 0 });
  assert.deepEqual(levelUpReward(0, 1600), { level: 5, shells: 200, pearls: 4 });
});

// ---------- ekonomija ----------

test('ribice: 1 na 30 minuta, najviše 5', () => {
  const t0 = 1_000_000;
  let e = spendFish({ fish: 5, since: t0 }, 1, t0)!;
  assert.equal(e.fish, 4);
  assert.equal(msToNextFish(e, t0 + 10 * 60_000), 20 * 60_000);
  assert.equal(regenFish(e, t0 + FISH_REGEN_MS).fish, 5);
  e = { fish: 0, since: t0 };
  assert.equal(regenFish(e, t0 + 2.5 * 3600_000).fish, 5);
  assert.equal(spendFish({ fish: 0, since: t0 }, 1, t0), null);
});

test('XP krivulja i nagrade za nivo', () => {
  assert.deepEqual(levelFromXp(0), { level: 1, into: 0, need: 340 });
  assert.equal(levelFromXp(340).level, 2);
  assert.deepEqual(levelReward(3, null), { xp: 50, shells: 30 });
  assert.deepEqual(levelReward(2, 2), { xp: 18, shells: 10 });
  assert.deepEqual(levelReward(3, 1), { xp: 50, shells: 30 });
});

// ---------- znanje, dnevna staza, Igraonica ----------
import { learnOne, knowLevel, dayKey } from './knowledge.ts';
import { dailyFor, canClaim, dailyPrize, readyCount } from './daily.ts';
import { playDayFor, playReward, rewardedLeft } from './playroom.ts';

test('znanje: poznata na 3 tačna, savladana tek na 5 tačnih u 2 dana', () => {
  let k = undefined as any;
  const xps: number[] = [];
  for (let i = 0; i < 6; i++) {
    const r = learnOne(k, '2026-12-04');
    k = r.next;
    xps.push(r.xp);
  }
  assert.deepEqual(xps, [0, 0, 25, 0, 0, 0]);
  assert.equal(knowLevel(k), 'poznata'); // 6 tačnih, ali samo jedan dan
  const r = learnOne(k, '2026-12-05');
  assert.equal(r.xp, 60);
  assert.equal(knowLevel(r.next), 'savladana');
  assert.equal(learnOne(r.next, '2026-12-06').xp, 0); // XP se daje samo jednom
  assert.match(dayKey(Date.now()), /^\d{4}-\d{2}-\d{2}$/);
});

test('dnevna staza: koraci po broju igara, novi dan briše stazu', () => {
  const d = dailyFor(null, '2026-12-04');
  assert.ok(canClaim(d, 'ulaz'));
  assert.ok(!canClaim(d, 'skrinja'));
  const d1 = { ...d, games: 1, claimed: ['ulaz' as const] };
  assert.ok(!canClaim(d1, 'ulaz'));
  assert.ok(canClaim(d1, 'skrinja'));
  assert.ok(!canClaim(d1, 'bonus'));
  assert.ok(canClaim({ ...d1, games: 3 }, 'bonus'));
  assert.equal(dailyFor(d1, '2026-12-05').games, 0);
  const rng = makeRng(7);
  for (let i = 0; i < 50; i++) {
    const p = dailyPrize('skrinja', rng, ['vidra', 'ris']);
    assert.ok(p.shells >= 30 && p.shells <= 80 && !p.card && p.pearls <= 2);
    const u = dailyPrize('ulaz', rng, []);
    assert.ok(u.shells >= 10 && u.shells <= 20 && u.fish <= 1);
    const g = dailyPrize('bonus', rng, ['vidra', 'ris']);
    assert.ok(g.shells >= 100 && g.shells <= 150 && g.card && g.pearls >= 1 && g.pearls <= 2);
  }
  assert.equal(readyCount(d), 1);
  assert.equal(readyCount({ ...d, games: 3 }), 3);
  assert.equal(readyCount({ ...d1, games: 3 }), 2);
});

test('Igraonica: 3 nagradne igre po igri dnevno, pa za zabavu', () => {
  let p = playDayFor(null, '2026-12-04');
  const got: number[] = [];
  for (let i = 0; i < 4; i++) {
    const r = playReward(p, 'memorija', 3);
    got.push(r.shells);
    p = r.next;
  }
  assert.deepEqual(got, [40, 40, 40, 0]);
  assert.equal(rewardedLeft(p, 'memorija'), 0);
  assert.equal(rewardedLeft(p, 'ime'), 3);
  assert.equal(playReward(p, 'ime', 1).shells, 20);
  assert.equal(rewardedLeft(playDayFor(p, '2026-12-05'), 'memorija'), 3);
});

test('pismo: latinica u ćirilicu (dvoslovi, velika slova, strane riječi)', async () => {
  const { toCyr, inPismo } = await import('./pismo.ts');
  assert.equal(toCyr('Ljiljan i konj u džungli'), 'Љиљан и коњ у џунгли');
  assert.equal(toCyr('LJUBAV NJEGA DŽEP'), 'ЉУБАВ ЊЕГА ЏЕП');
  assert.equal(toCyr('Šef, Đurđica, Ćup, Žaba, Čaplja'), 'Шеф, Ђурђица, Ћуп, Жаба, Чапља');
  assert.equal(toCyr('nadživjeti podžupan'), 'надживјети поджупан');
  assert.equal(toCyr('Animiq daje XP · 110 km/h'), 'Animiq даје XP · 110 км/х');
  assert.equal(inPismo('Vaske', 'lat'), 'Vaske');
  assert.equal(toCyr('GOOGLE - USKORO, Apple'), 'GOOGLE - УСКОРО, Apple');
});
