// Valute u tekstu: znakovi 🐚 🐟 ⚪ ⭐ u stringu se prikazuju kao naše slike (školjka, ribica,
// biser, zvjezdica), da poruke i nagrade ne zavise od emojija sistema.

import React from 'react';
import { Image, type ImageSourcePropType } from 'react-native';
import { ICON, ICON_EXTRA } from './ui';

const MAP: Record<string, ImageSourcePropType> = {
  '🐚': ICON.skoljka,
  '🐟': ICON.ribica,
  '⚪': ICON.biser,
  '⭐': ICON_EXTRA.zvijezda,
};
const SPLIT = /(🐚|🐟|⚪|⭐)/u;

/** Dijelovi teksta za <Text>: obični tekst ostaje, a znak valute postaje mala slika u redu. */
export function withIcons(s: string, size = 16): React.ReactNode[] {
  return s
    .split(SPLIT)
    .filter(Boolean)
    .map((part, i) =>
      MAP[part] ? <Image key={i} source={MAP[part]} style={{ width: size, height: size, resizeMode: 'contain' }} /> : part,
    );
}
