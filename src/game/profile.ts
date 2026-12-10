// Stranica igrača: okviri oko avatara koji se otključavaju nivoom igrača.
// Hijerarhija ide od prostog prstena (drvo, bronza, srebro, zlato, platina) do ukrašenih
// (šapa, lovor, zvijezda, dragulji, kruna, dijamant sa krilima). Razmak između okvira raste
// kako rastu nivoi (i XP po nivou), pa ih ima 12 za cijelu igru, a ne po jedan na svakom nivou.

export type Frame = { id: string; name: string; level: number };

export const FRAMES: Frame[] = [
  { id: 'drvo', name: 'Drvo', level: 1 },
  { id: 'bronza', name: 'Bronza', level: 2 },
  { id: 'srebro', name: 'Srebro', level: 4 },
  { id: 'zlato', name: 'Zlato', level: 6 },
  { id: 'platina', name: 'Platina', level: 8 },
  { id: 'srebro-sapa', name: 'Srebrna šapa', level: 10 },
  { id: 'zlato-sapa', name: 'Zlatna šapa', level: 13 },
  { id: 'zlato-lovor', name: 'Lovor', level: 16 },
  { id: 'platina-zvijezda', name: 'Zvijezda', level: 20 },
  { id: 'smaragd', name: 'Smaragd', level: 25 },
  { id: 'kruna', name: 'Kruna', level: 30 },
  { id: 'dijamant', name: 'Dijamant', level: 40 },
];

/** Poluprečnik rupe u slici okvira, kao dio njene veličine (tools/cut-avatar-frames.py, HOLE). */
export const FRAME_HOLE = 0.27;

export const FRAME_IMG: Record<string, number> = {
  drvo: require('../../assets/ui/okviri/drvo.webp'),
  bronza: require('../../assets/ui/okviri/bronza.webp'),
  srebro: require('../../assets/ui/okviri/srebro.webp'),
  zlato: require('../../assets/ui/okviri/zlato.webp'),
  platina: require('../../assets/ui/okviri/platina.webp'),
  'srebro-sapa': require('../../assets/ui/okviri/srebro-sapa.webp'),
  'zlato-sapa': require('../../assets/ui/okviri/zlato-sapa.webp'),
  'zlato-lovor': require('../../assets/ui/okviri/zlato-lovor.webp'),
  'platina-zvijezda': require('../../assets/ui/okviri/platina-zvijezda.webp'),
  smaragd: require('../../assets/ui/okviri/smaragd.webp'),
  kruna: require('../../assets/ui/okviri/kruna.webp'),
  dijamant: require('../../assets/ui/okviri/dijamant.webp'),
};

// stari okviri (prije 2026-12-10) prelaze na najbliži novi
const LEGACY: Record<string, string> = { suma: 'bronza', biser: 'platina' };

export const frameOf = (id: string) => FRAMES.find((f) => f.id === (LEGACY[id] ?? id)) ?? FRAMES[0];
