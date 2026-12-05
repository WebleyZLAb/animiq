// Prikaz karata na ekranu: emoji (privremeno, dok ne stignu ilustracije), osobine, objašnjenja.

import data from '../data/animals.json';
import { cardsFromData, percentiles, type Card, type StatKey } from '../engine/cards';
import bankData from '../data/balkan-pitanja.json';
import type { BankItem, TrickItem, Zone } from '../engine/questions';
import igreData from '../data/balkan-igre.json';
import type { HabitatPhase } from '../engine/habitat';

export const CARDS = cardsFromData(data as any);
export const ALL_IDS = Object.keys(CARDS);
export const STARTER_IDS = ALL_IDS.filter((id) => CARDS[id].set === 'pocetni');
/** Skup za duele Epizode 1: početne + karte priče Balkana (balkan/nivoi.md). */
export const EP1_POOL = ALL_IDS.filter((id) => CARDS[id].set === 'pocetni' || CARDS[id].set === 'prica');

export const EMOJI: Record<string, string> = {
  vidra: '🦦', dabar: '🦫', caplja: '🪿', ris: '🐈', divokoza: '🐐', orao: '🦅', medvjed: '🐻',
  vuk: '🐺', srna: '🦌', lisica: '🦊', jez: '🦔', divlja_svinja: '🐗', puh: '🐭', jelen: '🦌',
  kornjaca: '🐢', buljina: '🦉', poskok: '🐍', sup: '🦅', gepard: '🐆', slon: '🐘', lav: '🦁',
  zirafa: '🦒', nilski_konj: '🦛', krokodil: '🐊', tigar: '🐅', grbavi_kit: '🐋',
  polarni_medvjed: '🐻‍❄️', klokan: '🦘',
};

// icon = ime Ionicons ikone (vektorska, ne emoji)
export const STAT_INFO: Record<StatKey, { icon: 'flash' | 'barbell' | 'resize' | 'hourglass'; label: string; unit: string }> = {
  brzina: { icon: 'flash', label: 'Brzina', unit: 'km/h' },
  tezina: { icon: 'barbell', label: 'Težina', unit: 'kg' },
  duzina: { icon: 'resize', label: 'Dužina', unit: 'm' },
  zivot: { icon: 'hourglass', label: 'Životni vijek', unit: 'god' },
};

export const RARITY_LABEL: Record<Card['rijetkost'], string> = {
  obicna: 'OBIČNA',
  rijetka: 'RIJETKA',
  epska: 'EPSKA',
  legendarna: 'LEGENDARNA',
};

// Boje rijetkosti prate poleđine karata (assets/ui/karta-ledja-*): bronza, smaragd, ametist, zlato.
export const RARITY_COLOR: Record<Card['rijetkost'], string> = {
  obicna: '#B8763A',
  rijetka: '#2F9E5C',
  epska: '#9050C8',
  legendarna: '#E8A317',
};

export function fmt(v: number): string {
  if (Number.isInteger(v)) return v >= 10000 ? v.toLocaleString('de-DE') : String(v);
  return String(Math.round(v * 10) / 10).replace('.', ',');
}

export function regionLabel(c: Card): string {
  if (c.regija === 'balkan') return 'Balkan';
  return 'Početna karta';
}

const SUPERLATIVE: Record<StatKey, { top: string; mid: string }> = {
  brzina: { top: 'jedna od najbržih u igri', mid: 'ovaj put dovoljno brza' },
  tezina: { top: 'jedna od najtežih u igri', mid: 'ovaj put dovoljno teška' },
  duzina: { top: 'jedna od najdužih u igri', mid: 'ovaj put dovoljno duga' },
  zivot: { top: 'jedna od najdugovječnijih u igri', mid: 'ovaj put živi dovoljno dugo' },
};

const PCT = percentiles(EP1_POOL, CARDS);

export function explainWin(winnerId: string, stat: StatKey, lowerWins = false): string {
  const c = CARDS[winnerId];
  if (lowerWins) return `${c.ime.bs} pobjeđuje jer je manji broj jači — mali su jaki!`;
  const p = PCT[stat][winnerId] ?? 0.5;
  return `${c.ime.bs} pobjeđuje (${STAT_INFO[stat].label.toLowerCase()}) — ${p >= 0.65 ? SUPERLATIVE[stat].top : SUPERLATIVE[stat].mid}.`;
}

export function randomFact(id: string): string {
  const f = CARDS[id].cinjenice;
  return f.length ? f[Math.floor(Math.random() * f.length)].bs : '';
}

const RAW_BY_ID: Record<string, any> = Object.fromEntries((data as any).zivotinje.map((a: any) => [a.id, a]));

/** Bedž "Ugrožena vrsta": samo kad je status potvrđen izvorom. */
export function endangeredNote(id: string): string | null {
  const z = RAW_BY_ID[id]?.zastita;
  return z?.ugrozena && z.izvor ? z.napomena?.bs ?? 'Ugrožena vrsta.' : null;
}

export const SET_LABEL: Record<Card['set'], string> = { prica: 'Priča', skriveni: 'Skriveni', pocetni: 'Početne' };


export const BANK: BankItem[] = (bankData as any).pitanja;
export const TRICKS: Record<string, TrickItem> = Object.fromEntries(((bankData as any).varke as TrickItem[]).filter((t) => !t.provjeriti).map((t) => [t.id, t]));
export const ZONE_OF: Record<string, Zone | null> = Object.fromEntries((data as any).zivotinje.map((a: any) => [a.id, a.zona ?? null]));
export const ZONE_LABEL: Record<Zone, { bs: string }> = {
  rijeka: { bs: 'Rijeka' },
  planina: { bs: 'Planina' },
  suma: { bs: 'Šuma' },
};

export const BALKAN_IDS = ALL_IDS.filter((id) => CARDS[id].regija === 'balkan');
export const HIDDEN_IDS = ALL_IDS.filter((id) => CARDS[id].set === 'skriveni');

/**
 * Skup za duel (nivoi.md, opšta pravila): dok igrač ima manje od 6 balkanskih karata —
 * početne + karte priče; poslije toga — svih 18 karata Balkana.
 */
export function duelPool(owned: readonly string[]): string[] {
  const balkanOwned = owned.filter((id) => CARDS[id]?.regija === 'balkan').length;
  return balkanOwned < 6 ? EP1_POOL : BALKAN_IDS;
}


/** Faze staništa Balkana; faza n se otvara škrinjom epizode n (staniste.md). */
export const HABITAT_PHASES: HabitatPhase[] = (igreData as any).staniste.faze;
export const habitatPhaseOpen = (faza: number, chests: readonly string[]) => chests.includes(`balkan-${faza}`);
