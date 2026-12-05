// Stanje igrača: valute, ribice, XP, karte, napredak, stanište i šef. Čuva se na uređaju.

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FISH_MAX, regenFish, spendFish, levelReward, levelUpReward, KNOWLEDGE_XP, type Energy } from '../engine/economy';
import { STARTER_IDS, BALKAN_IDS, HIDDEN_IDS } from '../game/display';
import { buyElement, type HabitatPhase } from '../engine/habitat';
import type { BossProgress } from '../engine/boss';
import { BOSS_CHEST_ID, STARRED_LEVELS } from '../engine/levels';
import { sample, shuffled, makeRng } from '../engine/rng';
import { learnOne, dayKey, type Knowledge, type KnowLevel } from '../engine/knowledge';
import { dailyFor, canClaim, dailyPrize, type Daily, type DailyStep, type DailyPrize } from '../engine/daily';
import { playDayFor, playReward, type PlayDay, type PlayGame } from '../engine/playroom';
import { BOSS_XP } from '../engine/boss';

type Stars = 0 | 1 | 2 | 3;

export type CardStatus = 'vidjena' | 'imam';
export type LevelUp = { level: number; shells: number; pearls: number } | null;

export const GOLDEN_PAGE_ID = 'balkan-zlatna';
export const GOLDEN_PAGE_PEARLS = 10;

export type GameState = {
  nickname: string;
  energy: Energy;
  xp: number;
  shells: number;
  pearls: number;
  cards: Record<string, { status: CardStatus; count: number }>;
  /** najbolji broj zvjezdica po nivou; Upoznaj se čuva kao 0 */
  levels: Record<string, Stars>;
  chestsOpened: string[];
  /** postavljeni elementi staništa (id-evi) */
  habitat: string[];
  /** Pipovi savjeti (dobijaju se na kraju Epizode 2) */
  pipHints: number;
  /** šef u toku (izgubljena faza se nastavlja); null kad nije započet ili je pobijeđen */
  boss: BossProgress | null;
  /** tačni odgovori po životinji → Poznata / Savladana (engine/knowledge.ts) */
  knowledge: Record<string, Knowledge>;
  /** dnevna staza nagrada */
  daily: Daily | null;
  /** Igraonica: koliko je puta danas igrana svaka mini igra */
  play: PlayDay | null;
  /** uvodi (razgovori likova) koje je igrač već vidio — prikazuju se samo prvi put */
  seenComics: string[];
  /** stranica igrača: izabrani avatar (id karte) i okvir oko njega (game/profile.ts) */
  avatar: string;
  frame: string;

  tick: () => void;
  startLevel: (fish: number) => boolean;
  finishLevel: (id: string, stars: Stars, counts: boolean) => { xp: number; shells: number; levelUp: LevelUp };
  seeCards: (ids: string[]) => number;
  gainCard: (id: string) => boolean;
  openEpisodeChest: (
    episodeId: string,
    cardId: string,
    gift: number,
    pipHints: number,
  ) => { shells: number; gift: number; isNew: boolean } | null;
  openBossChest: () => { cards: string[]; newCard: string | null; shells: number; pearls: number } | null;
  claimGoldenPage: () => boolean;
  buyHabitat: (phase: HabitatPhase, elementId: string) => boolean;
  usePipHint: () => boolean;
  spendPearls: (n: number) => boolean;
  setBoss: (p: BossProgress | null) => void;
  /** tačan odgovor o životinjama; vraća XP i karte koje su upravo postale poznate/savladane */
  learn: (animals: readonly string[]) => { xp: number; ups: { id: string; level: KnowLevel }[] };
  claimDaily: (step: DailyStep) => DailyPrize | null;
  finishPlay: (game: PlayGame, stars: Stars) => { shells: number; xp: number; levelUp: LevelUp };
  setNickname: (name: string) => void;
  markComicSeen: (id: string) => void;
  setAvatar: (id: string) => void;
  setFrame: (id: string) => void;
  reset: () => void;
};

const fresh = () => ({
  nickname: '',
  energy: { fish: FISH_MAX, since: Date.now() },
  xp: 0,
  shells: 0,
  pearls: 0,
  cards: Object.fromEntries(STARTER_IDS.map((id) => [id, { status: 'imam' as const, count: 1 }])),
  levels: {} as Record<string, Stars>,
  chestsOpened: [] as string[],
  habitat: [] as string[],
  pipHints: 0,
  boss: null as BossProgress | null,
  knowledge: {} as Record<string, Knowledge>,
  daily: null as Daily | null,
  play: null as PlayDay | null,
  seenComics: [] as string[],
  avatar: 'vidra',
  frame: 'drvo',
});

/** +1 odigrana igra na dnevnoj stazi. */
const countGame = (s: GameState) => {
  const d = dailyFor(s.daily, dayKey(Date.now()));
  return { ...d, games: d.games + 1 };
};

/** XP + nagrada za novi nivo igrača (gdd.md: puna energija, +50 🐚, svaki 5. nivo biseri). */
function withXp(s: GameState, add: number) {
  const xp = s.xp + add;
  const up = levelUpReward(s.xp, xp);
  if (!up) return { patch: { xp } as Partial<GameState>, levelUp: null as LevelUp };
  return {
    patch: {
      xp,
      shells: s.shells + up.shells,
      pearls: s.pearls + up.pearls,
      energy: { fish: Math.max(FISH_MAX, s.energy.fish), since: Date.now() },
    } as Partial<GameState>,
    levelUp: up as LevelUp,
  };
}

// Polja koja se čuvaju (na uređaju i u nalogu) — sve osim funkcija.
const SAVE_KEYS = [
  'nickname', 'energy', 'xp', 'shells', 'pearls', 'cards', 'levels', 'chestsOpened', 'habitat', 'pipHints', 'boss', 'knowledge', 'daily', 'play', 'seenComics', 'avatar', 'frame',
] as const;
export type SaveData = Pick<GameState, (typeof SAVE_KEYS)[number]>;

export function saveData(s: GameState): SaveData {
  return Object.fromEntries(SAVE_KEYS.map((k) => [k, s[k]])) as SaveData;
}

/** Učitaj napredak iz naloga preko trenutnog (samo poznata polja). */
export function importSave(data: Record<string, unknown>) {
  const patch: Record<string, unknown> = {};
  for (const k of SAVE_KEYS) if (k in data) patch[k] = data[k];
  useGame.setState(patch as Partial<GameState>);
}

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      ...fresh(),

      tick: () => set((s) => ({ energy: regenFish(s.energy, Date.now()) })),

      startLevel: (fish) => {
        if (fish === 0) return true;
        const e = spendFish(get().energy, fish, Date.now());
        if (!e) return false;
        set({ energy: e });
        return true;
      },

      finishLevel: (id, stars, counts) => {
        const s = get();
        const prev = id in s.levels ? s.levels[id] : null;
        const reward = counts ? levelReward(stars, prev) : { xp: 0, shells: 0 };
        // prva pobjeda nad šefom regije donosi poseban XP (gdd.md 7a.2: šef je velika prekretnica)
        if (id === 'sef' && stars > 0 && !prev) reward.xp += BOSS_XP;
        const { patch, levelUp } = withXp(s, reward.xp);
        set({
          ...patch,
          daily: counts ? countGame(s) : s.daily,
          shells: (patch.shells ?? s.shells) + reward.shells,
          levels: stars > 0 || !counts ? { ...s.levels, [id]: Math.max(stars, prev ?? 0) as Stars } : s.levels,
        });
        return { ...reward, levelUp };
      },

      // karte koje se pojave u duelu, a igrač ih nema, postaju "viđene" (silueta u Albumu)
      seeCards: (ids) => {
        const s = get();
        const cards = { ...s.cards };
        let n = 0;
        for (const id of ids) {
          if (!cards[id]) {
            cards[id] = { status: 'vidjena', count: 0 };
            n++;
          }
        }
        if (n) set({ cards, ...withXp(s, n * KNOWLEDGE_XP.newCard).patch });
        return n;
      },

      gainCard: (id) => {
        const s = get();
        const c = s.cards[id];
        const isNew = !c || c.status !== 'imam';
        set({
          cards: { ...s.cards, [id]: { status: 'imam', count: (c?.count ?? 0) + 1 } },
          ...withXp(s, c ? 0 : KNOWLEDGE_XP.newCard).patch,
        });
        return isNew;
      },

      openEpisodeChest: (episodeId, cardId, gift, pipHints) => {
        if (get().chestsOpened.includes(episodeId)) return null;
        const shells = 40 + Math.floor(Math.random() * 21); // srebrna: 40-60 🐚
        const isNew = get().gainCard(cardId);
        set((s) => ({
          shells: s.shells + shells + gift,
          pipHints: s.pipHints + pipHints,
          chestsOpened: [...s.chestsOpened, episodeId],
        }));
        return { shells, gift, isNew };
      },

      // zlatna škrinja šefa: 3 karte Balkana (1 sigurno nova ako postoji), 100-150 🐚, 5 ⚪ prvi put
      openBossChest: () => {
        const s = get();
        if (s.chestsOpened.includes(BOSS_CHEST_ID)) return null;
        const rng = makeRng(Date.now() & 0xffffffff);
        const missing = BALKAN_IDS.filter((id) => s.cards[id]?.status !== 'imam');
        const newCard = missing.length ? shuffled(missing, rng)[0] : null;
        const others = sample(BALKAN_IDS.filter((id) => id !== newCard), newCard ? 2 : 3, rng);
        const cards = newCard ? [newCard, ...others] : others;
        for (const id of cards) get().gainCard(id);
        const shells = 100 + Math.floor(rng() * 51);
        const pearls = 5;
        set((st) => ({ shells: st.shells + shells, pearls: st.pearls + pearls, chestsOpened: [...st.chestsOpened, BOSS_CHEST_ID] }));
        return { cards, newCard, shells, pearls };
      },

      // Zlatna stranica Balkana: sve 3★ na 14 nivoa sa zvjezdicama → 10 ⚪ (kostim kad bude nacrtan)
      claimGoldenPage: () => {
        const s = get();
        if (s.chestsOpened.includes(GOLDEN_PAGE_ID)) return false;
        if (!STARRED_LEVELS.every((id) => s.levels[id] === 3)) return false;
        set({ pearls: s.pearls + GOLDEN_PAGE_PEARLS, chestsOpened: [...s.chestsOpened, GOLDEN_PAGE_ID] });
        return true;
      },

      buyHabitat: (phase, elementId) => {
        const r = buyElement(phase, elementId, get().shells, get().habitat);
        if (!r.ok) return false;
        set({ shells: r.shells, habitat: r.placed });
        return true;
      },

      usePipHint: () => {
        if (get().pipHints <= 0) return false;
        set((s) => ({ pipHints: s.pipHints - 1 }));
        return true;
      },

      spendPearls: (n) => {
        if (get().pearls < n) return false;
        set((s) => ({ pearls: s.pearls - n }));
        return true;
      },

      setBoss: (p) => set({ boss: p }),

      learn: (animals) => {
        const s = get();
        const today = dayKey(Date.now());
        const knowledge = { ...s.knowledge };
        let xp = 0;
        const ups: { id: string; level: KnowLevel }[] = [];
        for (const id of new Set(animals)) {
          const r = learnOne(knowledge[id], today);
          knowledge[id] = r.next;
          xp += r.xp;
          if (r.up) ups.push({ id, level: r.up });
        }
        set({ knowledge, ...withXp(s, xp).patch });
        return { xp, ups };
      },

      claimDaily: (step) => {
        const s = get();
        const d = dailyFor(s.daily, dayKey(Date.now()));
        if (!canClaim(d, step)) return null;
        // karte priče stižu samo kroz priču; škrinja daje skrivene karte Balkana ili duplikat onoga što igrač ima
        const pool = BALKAN_IDS.filter((id) => s.cards[id]?.status === 'imam' || HIDDEN_IDS.includes(id));
        const prize = dailyPrize(step, makeRng(Date.now() & 0xffffffff), pool);
        if (prize.card) get().gainCard(prize.card);
        set((st) => ({
          shells: st.shells + prize.shells,
          pearls: st.pearls + prize.pearls,
          energy: prize.fish ? { ...st.energy, fish: st.energy.fish + prize.fish } : st.energy,
          daily: { ...d, claimed: [...d.claimed, step] },
        }));
        return prize;
      },

      finishPlay: (game, stars) => {
        const s = get();
        const r = playReward(playDayFor(s.play, dayKey(Date.now())), game, stars);
        const { patch, levelUp } = withXp(s, r.xp);
        set({ ...patch, shells: (patch.shells ?? s.shells) + r.shells, play: r.next, daily: countGame(s) });
        return { shells: r.shells, xp: r.xp, levelUp };
      },

      markComicSeen: (id) => {
        const seen = get().seenComics ?? [];
        if (!seen.includes(id)) set({ seenComics: [...seen, id] });
      },
      setNickname: (name) => set({ nickname: name.trim().slice(0, 16) }),
      setAvatar: (id) => {
        if (id === 'vidra' || get().cards[id]?.status === 'imam') set({ avatar: id }); // vidra (kao Vaske) je uvijek dostupna
      },
      setFrame: (id) => set({ frame: id }),

      reset: () => set(fresh()),
    }),
    {
      name: 'animiq-igrac-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: saveData,
    },
  ),
);
