// Slike likova (art/likovi → assets/likovi, prozirna pozadina). Lik bez slike ostaje emoji.

import React from 'react';
import { Image, type ImageStyle, type StyleProp } from 'react-native';
import { Text } from './AppText';
import { SPEAKER, type Speaker, type Line } from '../game/script';

const IMG = {
  'vaske-mase': require('../../assets/likovi/vaske-mase.webp'),
  'vaske-sretan': require('../../assets/likovi/vaske-sretan.webp'),
  'vaske-ohrabruje': require('../../assets/likovi/vaske-ohrabruje.webp'),
  'vaske-razmislja': require('../../assets/likovi/vaske-razmislja.webp'),
  'vaske-slavi': require('../../assets/likovi/vaske-slavi.webp'),
  'vaske-iznenadjen': require('../../assets/likovi/vaske-iznenadjen.webp'),
  'vaske-tuzan': require('../../assets/likovi/vaske-tuzan.webp'),
  'vaske-atlas': require('../../assets/likovi/vaske-atlas.webp'),
  'vaske-pokazuje': require('../../assets/likovi/vaske-pokazuje.webp'),
  'vaske-heroj': require('../../assets/likovi/vaske-heroj.webp'),
  'riki-ruke': require('../../assets/likovi/riki-ruke.webp'),
  'riki-moje': require('../../assets/likovi/riki-moje.webp'),
  'riki-ljut': require('../../assets/likovi/riki-ljut.webp'),
  'riki-mokar': require('../../assets/likovi/riki-mokar.webp'),
  'riki-laze': require('../../assets/likovi/riki-laze.webp'),
  'riki-trci': require('../../assets/likovi/riki-trci.webp'),
  'riki-vraca': require('../../assets/likovi/riki-vraca.webp'),
  'sofija-objasnjava': require('../../assets/likovi/sofija-objasnjava.webp'),
  'pip-zijeva': require('../../assets/likovi/pip-zijeva.webp'),
  'kata-mase': require('../../assets/likovi/kata-mase.webp'),
  'misko-maline': require('../../assets/likovi/misko-maline.webp'),
} as const;

export type Pose = keyof typeof IMG;

const DEFAULT: Partial<Record<Speaker, Pose>> = {
  vaske: 'vaske-sretan',
  riki: 'riki-ruke',
  sofija: 'sofija-objasnjava',
  pip: 'pip-zijeva',
  kata: 'kata-mase',
  misko: 'misko-maline',
};

/** Poza koja odgovara replici (grubo, po tonu teksta). */
export function poseForLine(line: Line): Pose | null {
  const t = line.text;
  if (line.who === 'riki') {
    if (/moje/i.test(t)) return 'riki-moje';
    if (/sreća|tišina|nije fer/i.test(t)) return 'riki-ljut';
    if (/vraćam|evo ti|uzmi/i.test(t)) return 'riki-vraca';
    return 'riki-ruke';
  }
  if (line.who === 'vaske') {
    if (/\?!|šta se desilo/i.test(t)) return 'vaske-iznenadjen';
    if (/\.\.\.|sigurno|hm/i.test(t)) return 'vaske-razmislja';
    if (/uspjeli|bravo|pobijedili|hura/i.test(t)) return 'vaske-slavi';
    return 'vaske-ohrabruje';
  }
  return DEFAULT[line.who] ?? null;
}

export function Lik({
  who,
  pose,
  size = 120,
  style,
}: {
  who: Speaker;
  pose?: Pose | null;
  size?: number;
  style?: StyleProp<ImageStyle>;
}) {
  const p = pose ?? DEFAULT[who];
  if (!p) return <Text style={{ fontSize: size * 0.6 }}>{SPEAKER[who].emoji}</Text>;
  return <Image source={IMG[p]} style={[{ width: size, height: size }, style]} resizeMode="contain" accessibilityLabel={SPEAKER[who].name} />;
}
