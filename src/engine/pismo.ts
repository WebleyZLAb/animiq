// Pismo: latinica → ćirilica (srpski/bosanski, ijekavica). Sav tekst u igri je pisan latinicom,
// a prikaz ga po izboru igrača preslovljava u ćirilicu.
// Riječi sa q, w, x ili y (Animiq, XP) i imena sa spiska FOREIGN su strane i ostaju latinicom.

export type Pismo = 'lat' | 'cyr';

const SINGLE: Record<string, string> = {
  a: 'а', b: 'б', c: 'ц', č: 'ч', ć: 'ћ', d: 'д', đ: 'ђ', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и',
  j: 'ј', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', r: 'р', s: 'с', š: 'ш', t: 'т', u: 'у',
  v: 'в', z: 'з', ž: 'ж',
};
const DOUBLE: Record<string, string> = { lj: 'љ', nj: 'њ', dž: 'џ' };

// "dž" koje nije jedno slovo: prefiks nad-/pod- ispred ž (nadživjeti, podžupan).
const DZ_SPLIT = /^(nad|pod)ž/i;

// strana imena (brendovi, servisi) bez q/w/x/y, pisana malim slovima
const FOREIGN = new Set(['google', 'apple', 'android', 'ios', 'supabase', 'expo']);

const upper = (s: string) => s.toLocaleUpperCase('sr');

function wordToCyr(w: string): string {
  if (/[qwxy]/i.test(w) || FOREIGN.has(w.toLowerCase())) return w;
  const split = DZ_SPLIT.exec(w)?.[1].length ?? -1;
  let out = '';
  for (let i = 0; i < w.length; i++) {
    const ch = w[i];
    const pair = w.slice(i, i + 2);
    const lowPair = pair.toLowerCase();
    if (DOUBLE[lowPair] && !(lowPair === 'dž' && i + 1 === split)) {
      const isUp = ch !== ch.toLowerCase();
      out += isUp ? upper(DOUBLE[lowPair]) : DOUBLE[lowPair];
      i++;
      continue;
    }
    const low = ch.toLowerCase();
    const c = SINGLE[low];
    out += c ? (ch !== low ? upper(c) : c) : ch;
  }
  return out;
}

/** Latinični tekst preslovljen u ćirilicu (sve što nije slovo ostaje kako jeste). */
export function toCyr(s: string): string {
  return s.replace(/[A-Za-zČĆĐŠŽčćđšž]+/g, wordToCyr);
}

/** Tekst za prikaz u izabranom pismu. */
export function inPismo(s: string, pismo: Pismo): string {
  return pismo === 'cyr' ? toCyr(s) : s;
}
