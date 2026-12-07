// Univerzalni bedževi (assets/ui/bedz, generisano u Higgsu): natpisi, vrijednosti i ishodi bez drvenih dasaka.
// Za duži natpis uzme se šira gotova varijanta slike, pa bedž prati dužinu teksta bez razvlačenja i spojeva.

import React, { useState } from 'react';
import { View, Image, StyleSheet, type StyleProp, type ViewStyle, type TextStyle } from 'react-native';
import { Text } from './AppText';
import { fonts } from '../theme';
import { plankText } from './Plank';

const IMG = {
  traka: require('../../assets/ui/bedz/traka.webp'),
  pilula: require('../../assets/ui/bedz/pilula.webp'),
  pobjeda: require('../../assets/ui/bedz/pobjeda.webp'),
  poraz: require('../../assets/ui/bedz/poraz.webp'),
  nerijeseno: require('../../assets/ui/bedz/nerijeseno.webp'),
  medaljon: require('../../assets/ui/bedz/medaljon.webp'),
} as const;

export type BadgeKind = keyof typeof IMG;

// šire varijante (napravljene unaprijed: pergament se ponavlja ogledalno, traka se glatko razvuče u sredini)
const WIDE: Partial<Record<BadgeKind, Record<number, number>>> = {
  traka: {
    125: require('../../assets/ui/bedz/traka-125.webp'),
    150: require('../../assets/ui/bedz/traka-150.webp'),
    180: require('../../assets/ui/bedz/traka-180.webp'),
    220: require('../../assets/ui/bedz/traka-220.webp'),
    270: require('../../assets/ui/bedz/traka-270.webp'),
  },
  pilula: {
    55: require('../../assets/ui/bedz/pilula-55.webp'),
    65: require('../../assets/ui/bedz/pilula-65.webp'),
    75: require('../../assets/ui/bedz/pilula-75.webp'),
    85: require('../../assets/ui/bedz/pilula-85.webp'),
    125: require('../../assets/ui/bedz/pilula-125.webp'),
    150: require('../../assets/ui/bedz/pilula-150.webp'),
    180: require('../../assets/ui/bedz/pilula-180.webp'),
    220: require('../../assets/ui/bedz/pilula-220.webp'),
    270: require('../../assets/ui/bedz/pilula-270.webp'),
  },
  pobjeda: {
    125: require('../../assets/ui/bedz/pobjeda-125.webp'),
    150: require('../../assets/ui/bedz/pobjeda-150.webp'),
    180: require('../../assets/ui/bedz/pobjeda-180.webp'),
    220: require('../../assets/ui/bedz/pobjeda-220.webp'),
    270: require('../../assets/ui/bedz/pobjeda-270.webp'),
  },
  poraz: {
    125: require('../../assets/ui/bedz/poraz-125.webp'),
    150: require('../../assets/ui/bedz/poraz-150.webp'),
    180: require('../../assets/ui/bedz/poraz-180.webp'),
    220: require('../../assets/ui/bedz/poraz-220.webp'),
    270: require('../../assets/ui/bedz/poraz-270.webp'),
  },
  nerijeseno: {
    125: require('../../assets/ui/bedz/nerijeseno-125.webp'),
    150: require('../../assets/ui/bedz/nerijeseno-150.webp'),
    180: require('../../assets/ui/bedz/nerijeseno-180.webp'),
    220: require('../../assets/ui/bedz/nerijeseno-220.webp'),
    270: require('../../assets/ui/bedz/nerijeseno-270.webp'),
  },
};
const FACTORS = [100, 125, 150, 180, 220, 270];


// prirodna širina/visina slike, koliki dio širine je kraj (ne razvlači se) i gdje stoji tekst po visini
const META: Record<BadgeKind, { ratio: number; cap: number; textTop: number; textBottom: number; light: boolean }> = {
  traka: { ratio: 500 / 168, cap: 0.2, textTop: 0.1, textBottom: 0.3, light: false },
  pilula: { ratio: 474 / 175, cap: 0.2, textTop: 0.12, textBottom: 0.12, light: false },
  pobjeda: { ratio: 488 / 213, cap: 0.24, textTop: 0.26, textBottom: 0.1, light: true },
  poraz: { ratio: 484 / 180, cap: 0.2, textTop: 0.12, textBottom: 0.12, light: true },
  nerijeseno: { ratio: 492 / 196, cap: 0.2, textTop: 0.12, textBottom: 0.12, light: true },
  medaljon: { ratio: 336 / 358, cap: 0.5, textTop: 0.18, textBottom: 0.08, light: false },
};

export function Badge({
  kind,
  children,
  height = 44,
  style,
  textStyle,
}: {
  kind: BadgeKind;
  children: React.ReactNode;
  height?: number;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}) {
  const m = META[kind];
  const natW = Math.round(height * m.ratio);
  const label = (
    <Text
      numberOfLines={1}
      style={[styles.text, { fontSize: Math.round(height * 0.38) }, m.light ? plankText : styles.dark, textStyle]}
    >
      {children}
    </Text>
  );

  // medaljon je okrugao: ne razvlači se, tekst u sredini
  if (kind === 'medaljon') {
    return (
      <View style={[{ width: natW, height }, style]}>
        <Image source={IMG[kind]} style={StyleSheet.absoluteFill} resizeMode="stretch" />
        <View style={[styles.center, { paddingTop: height * m.textTop, paddingBottom: height * m.textBottom }]}>{label}</View>
      </View>
    );
  }

  return <Sliced kind={kind} height={height} natW={natW} style={style} label={label} />;
}

// Bedž je uvijek jedna cijela slika (bez spojeva): uzme se najuža varijanta u koju natpis stane.
function Sliced({ kind, height, natW, style, label }: { kind: BadgeKind; height: number; natW: number; style?: StyleProp<ViewStyle>; label: React.ReactNode }) {
  const m = META[kind];
  const [textW, setTextW] = useState(0);
  const room = (f: number) => (natW * f) / 100 - natW * m.cap * 1.6; // mjesto za tekst između krajeva
  const f = FACTORS.find((x) => room(x) >= textW + 8) ?? FACTORS[FACTORS.length - 1];
  const src = f === 100 ? IMG[kind] : WIDE[kind]![f];
  const width = Math.round((natW * f) / 100);
  return (
    <View style={[{ width, height, alignSelf: 'center' }, style]}>
      <Image source={src} style={{ width, height }} resizeMode="stretch" />
      <View pointerEvents="none" style={[styles.overlay, { paddingTop: height * m.textTop, paddingBottom: height * m.textBottom }]}>
        {label}
      </View>
      {/* nevidljiva kopija teksta daje prirodnu širinu natpisa */}
      <View pointerEvents="none" style={styles.measure} onLayout={(e) => setTextW(e.nativeEvent.layout.width)}>
        {label}
      </View>
    </View>
  );
}

/**
 * Bedž kao podloga za proizvoljan sadržaj (npr. ikona + broj gore u traci): širinu daje raspored,
 * a uzme se varijanta slike najbliža toj širini, pa se jedva primjetno prilagodi.
 */
export function BadgeFrame({ kind = 'pilula', children, style }: { kind?: BadgeKind; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const m = META[kind];
  const options = [100, ...Object.keys(WIDE[kind] ?? {}).map(Number)];
  const want = box.h ? (box.w / (box.h * m.ratio)) * 100 : 100;
  const f = options.reduce((best, x) => (Math.abs(x - want) < Math.abs(best - want) ? x : best), 100);
  const src = f === 100 ? IMG[kind] : WIDE[kind]![f];
  return (
    <View style={style} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {box.w > 0 && <Image source={src} style={{ position: 'absolute', left: 0, top: 0, width: box.w, height: box.h }} resizeMode="stretch" />}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  measure: { position: 'absolute', left: 0, top: 0, opacity: 0, flexDirection: 'row' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: fonts.displayBold, textAlign: 'center' },
  dark: { color: '#4A2A10' },
});
