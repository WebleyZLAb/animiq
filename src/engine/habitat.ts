// Stanište regije — staniste.md. Elementi se kupuju školjkama; životinja se useli kad su
// postavljeni svi elementi iz njene liste potreba (animals.json: potrebe_stanista).

export type HabitatElement = {
  id: string;
  bs: string;
  cijena: number;
  govori: string;
  cinjenica: { bs: string; izvor?: string; provjeriti?: boolean };
};

export type HabitatPhase = {
  faza: number;
  naziv: { bs: string; en: string };
  elementi: HabitatElement[];
};

export type Needs = Record<string, string[]>; // id životinje → potrebni elementi

export function needsFromData(raw: { zivotinje: Array<{ id: string; potrebe_stanista?: string[] }> }): Needs {
  const out: Needs = {};
  for (const a of raw.zivotinje) if (a.potrebe_stanista?.length) out[a.id] = a.potrebe_stanista;
  return out;
}

/** Činjenica elementa ide u igru samo ako je provjerena. */
export function elementFact(e: HabitatElement): string | null {
  return e.cinjenica.provjeriti ? null : e.cinjenica.bs;
}

export type BuyResult = { ok: true; shells: number; placed: string[] } | { ok: false; reason: 'nema-skoljki' | 'vec-postavljeno' | 'nepoznato' };

export function buyElement(phase: HabitatPhase, elementId: string, shells: number, placed: readonly string[]): BuyResult {
  const e = phase.elementi.find((x) => x.id === elementId);
  if (!e) return { ok: false, reason: 'nepoznato' };
  if (placed.includes(elementId)) return { ok: false, reason: 'vec-postavljeno' };
  if (shells < e.cijena) return { ok: false, reason: 'nema-skoljki' };
  return { ok: true, shells: shells - e.cijena, placed: [...placed, elementId] };
}

/** Životinje koje žive u staništu: sve potrebe postavljene i igrač ima njihovu kartu. */
export function residents(needs: Needs, placed: readonly string[], owned: readonly string[]): string[] {
  return Object.keys(needs).filter((id) => owned.includes(id) && needs[id].every((el) => placed.includes(el)));
}

/** Životinje čije su sve potrebe u ovoj fazi (za karticu "šta kome treba"). */
export function phaseAnimals(phase: HabitatPhase, needs: Needs): string[] {
  const ids = new Set(phase.elementi.map((e) => e.id));
  return Object.keys(needs).filter((a) => needs[a].every((el) => ids.has(el)));
}

export function phaseComplete(phase: HabitatPhase, placed: readonly string[]): boolean {
  return phase.elementi.every((e) => placed.includes(e.id));
}

export function phaseCost(phase: HabitatPhase): number {
  return phase.elementi.reduce((s, e) => s + e.cijena, 0);
}
