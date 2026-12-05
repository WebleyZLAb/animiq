// Logo igre: slika "Animiq" sa praznom drvenom trakom, a podnaslov je tekst preko trake,
// pa prati izabrano pismo (latinica/ćirilica). "Animiq" je ime i ostaje latinicom.
// Traka je izvijena u luk, pa se i podnaslov slaže po luku: slova se prvo izmjere (nevidljivo),
// a onda se svako postavi na kružnicu i nagne koliko i traka na tom mjestu.

import React, { useState } from 'react';
import { View, Image, Text as RNText, StyleSheet } from 'react-native';
import { UI } from './ui';
import { fonts } from '../theme';
import { useSettings } from '../state/settings';
import { inPismo } from '../engine/pismo';

const RATIO = 359 / 720;
const RIBBON_Y = 0.75; // sredina trake (udio visine slike)
const ARC_R = 1.05; // poluprečnik luka trake (udio širine logoa)
const SUBTITLE = 'Vasketove avanture';

export function Logo({ width }: { width: number }) {
  const pismo = useSettings((s) => s.pismo);
  const height = width * RATIO;
  const size = Math.round(width * 0.058);
  const chars = [...inPismo(SUBTITLE, pismo)];
  const font = pismo === 'cyr' ? 'Nunito_800ExtraBold' : fonts.displayBold; // Fredoka nema ćirilicu
  const key = `${pismo}-${size}`;
  const [measured, setMeasured] = useState<{ key: string; w: number[] }>({ key: '', w: [] });
  const widths = measured.key === key ? measured.w : [];
  const ready = widths.length === chars.length && widths.every((w) => w > 0);

  const textStyle = [styles.text, { fontFamily: font, fontSize: size, lineHeight: size * 1.3 }];
  const cy = height * RIBBON_Y;
  const R = width * ARC_R;

  let arc: React.ReactNode = null;
  if (ready) {
    const total = widths.reduce((a, b) => a + b, 0);
    let s = -total / 2;
    arc = chars.map((ch, i) => {
      const mid = s + widths[i] / 2;
      s += widths[i];
      const phi = mid / R;
      const x = width / 2 + R * Math.sin(phi) - widths[i] / 2;
      const y = cy + R * (1 - Math.cos(phi)) - size * 0.65;
      return (
        <RNText key={i} style={[textStyle, styles.abs, { left: x, top: y, width: widths[i], transform: [{ rotate: `${phi}rad` }] }]}>
          {ch}
        </RNText>
      );
    });
  }

  return (
    <View style={{ width, height }}>
      <Image source={UI.logo} style={{ width, height }} resizeMode="contain" />
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {arc}
        {!ready && (
          // nevidljivo mjerenje širine svakog slova
          <View style={[styles.measure, { top: cy }]}>
            {chars.map((ch, i) => (
              <RNText
                key={`${key}-${i}`}
                style={textStyle}
                onLayout={(e) => {
                  const w = e.nativeEvent.layout.width;
                  setMeasured((m) => {
                    const arr = m.key === key ? [...m.w] : new Array(chars.length).fill(0);
                    arr[i] = w;
                    return { key, w: arr };
                  });
                }}
              >
                {ch === ' ' ? ' ' : ch}
              </RNText>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute', textAlign: 'center' },
  measure: { position: 'absolute', left: 0, flexDirection: 'row', opacity: 0 },
  text: {
    color: '#FFF1D6',
    textShadowColor: '#5A2E0C',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 2,
  },
});
