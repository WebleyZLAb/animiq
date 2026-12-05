// Karte iz baze životinja (data/animals.json). Engine ne zna ništa o ekranu.

export const STAT_KEYS = ['brzina', 'tezina', 'duzina', 'zivot'] as const;
export type StatKey = (typeof STAT_KEYS)[number];

export type Rarity = 'obicna' | 'rijetka' | 'epska' | 'legendarna';
export type Lang = 'bs' | 'en';
export type Text = Record<Lang, string>;

export type Card = {
  id: string;
  ime: Text;
  set: 'prica' | 'skriveni' | 'pocetni';
  regija: string | null;
  epizoda: number | null;
  rijetkost: Rarity;
  stats: Record<StatKey, number>;
  procjena: Partial<Record<StatKey, boolean>>;
  cinjenice: Text[];
};

export type CardMap = Record<string, Card>;

type RawAnimal = {
  id: string;
  ime: Text;
  set: Card['set'];
  regija?: string | null;
  epizoda?: number | null;
  rijetkost: Rarity;
  statovi: Record<StatKey, { v: number; procjena?: boolean }>;
  cinjenice?: Array<Text & { provjeriti?: boolean }>;
};

export function cardsFromData(raw: { zivotinje: RawAnimal[] }): CardMap {
  const out: CardMap = {};
  for (const a of raw.zivotinje) {
    const stats = {} as Record<StatKey, number>;
    const procjena: Card['procjena'] = {};
    for (const k of STAT_KEYS) {
      stats[k] = a.statovi[k].v;
      if (a.statovi[k].procjena) procjena[k] = true;
    }
    out[a.id] = {
      id: a.id,
      ime: a.ime,
      set: a.set,
      regija: a.regija ?? null,
      epizoda: a.epizoda ?? null,
      rijetkost: a.rijetkost,
      stats,
      procjena,
      // činjenice koje još čekaju provjeru ne ulaze u igru
      cinjenice: (a.cinjenice ?? []).filter((c) => !c.provjeriti).map((c) => ({ bs: c.bs, en: c.en })),
    };
  }
  return out;
}

/** Za svaku osobinu: koliko je karta jaka u odnosu na skup (0 = najslabija, 1 = najjača). */
export type Percentiles = Record<StatKey, Record<string, number>>;

export function percentiles(ids: readonly string[], cards: CardMap): Percentiles {
  const pct = {} as Percentiles;
  for (const k of STAT_KEYS) {
    const vals = ids.map((id) => cards[id].stats[k]).sort((a, b) => a - b);
    pct[k] = {};
    for (const id of ids) {
      pct[k][id] = ids.length > 1 ? vals.indexOf(cards[id].stats[k]) / (ids.length - 1) : 1;
    }
  }
  return pct;
}

export function bestStat(id: string, stats: readonly StatKey[], pct: Percentiles): StatKey {
  return stats.reduce((best, k) => (pct[k][id] > pct[best][id] ? k : best), stats[0]);
}
