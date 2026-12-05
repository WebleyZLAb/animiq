// Text za cijelu igru: isti kao Text iz react-native, ali tekst prikazuje u pismu koje je igrač
// izabrao u Podešavanjima (latinica/ćirilica). Fredoka nema ćirilična slova, pa se u ćirilici
// naslovi crtaju Nunitom (zaobljen, ima ćirilicu).

import React from 'react';
import { Text as RNText, StyleSheet } from 'react-native';
import { useSettings } from '../state/settings';
import { toCyr } from '../engine/pismo';

const CYR_FONT: Record<string, string> = {
  Fredoka_500Medium: 'Nunito_800ExtraBold',
  Fredoka_600SemiBold: 'Nunito_800ExtraBold',
  Fredoka_700Bold: 'Nunito_800ExtraBold',
};

function convert(node: React.ReactNode): React.ReactNode {
  if (typeof node === 'string') return toCyr(node);
  if (Array.isArray(node)) return node.map(convert);
  return node; // ugniježđeni <Text> se preslovljava sam, slike i ikone ostaju
}

export function Text({ children, style, ...rest }: React.ComponentProps<typeof RNText>) {
  const pismo = useSettings((s) => s.pismo);
  if (pismo !== 'cyr') {
    return (
      <RNText style={style} {...rest}>
        {children}
      </RNText>
    );
  }
  const family = StyleSheet.flatten(style)?.fontFamily;
  const swap = family && CYR_FONT[family];
  return (
    <RNText style={swap ? [style, { fontFamily: swap }] : style} {...rest}>
      {convert(children)}
    </RNText>
  );
}
