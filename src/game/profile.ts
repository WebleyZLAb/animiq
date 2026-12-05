// Stranica igrača: okviri oko avatara ("skinovi") koji se otključavaju nivoom igrača.
// Sve ostaje u stilu igre: okvir je drvena daska, a otključani okviri mijenjaju samo boju ruba.

import { colors } from '../theme';

export type Frame = { id: string; name: string; level: number; edge?: string };

export const FRAMES: Frame[] = [
  { id: 'drvo', name: 'Drvo', level: 1 },
  { id: 'suma', name: 'Šuma', level: 3, edge: colors.leafDark },
  { id: 'zlato', name: 'Zlato', level: 5, edge: colors.gold },
  { id: 'biser', name: 'Biser', level: 10, edge: '#EDE6F7' },
];

export const frameOf = (id: string) => FRAMES.find((f) => f.id === id) ?? FRAMES[0];
