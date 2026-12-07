// Logo igre: slika "Animiq" sa praznom drvenom trakom, a podnaslov je tekst preko trake,
// pa prati izabrano pismo (latinica/ćirilica). "Animiq" je ime i ostaje latinicom.
// Traka je izvijena u luk, pa se i podnaslov slaže po luku: slova se prvo izmjere (nevidljivo),
// a onda se svako postavi na sredinu trake i nagne koliko i traka na tom mjestu.
// Traka nije kružnica (krajevi se savijaju jače), pa je njena sredina izmjerena iz slike
// logo-prazan.webp i opisana krivom: y/visina = Y0 + K2·u² + K4·u⁴, gdje je u = (x − pola širine) / širina.

import React, { useState } from 'react';
import { View, Image, Text as RNText, StyleSheet } from 'react-native';
import { UI } from './ui';
import { fonts } from '../theme';
import { useSettings } from '../state/settings';
import { inPismo } from '../engine/pismo';

const RATIO = 359 / 720;
const Y0 = 0.7312; // sredina trake u sredini logoa (udio visine)
const K2 = 0.5033;
const K4 = 1.6161;
const MAX_TEXT = 0.6; // najviše ovoliko širine logoa smije zauzeti podnaslov (ostatak su krajevi trake)

const ribbonY = (u: number) => Y0 + K2 * u * u + K4 * u ** 4;
const ribbonSlope = (u: number) => RATIO * (2 * K2 * u + 4 * K4 * u ** 3); // dy/dx u pikselima

// u (od sredine) za zadatu dužinu po luku s (u pikselima, od sredine), za logo širine width
function uAtArc(s: number, width: number) {
  const dir = Math.sign(s);
  let left = Math.abs(s);
  let u = 0;
  const du = 0.002;
  while (left > 0 && u < 0.5) {
    const step = width * du * Math.sqrt(1 + ribbonSlope(u) ** 2);
    if (step >= left) {
      u += (du * left) / step;
      left = 0;
    } else {
      u += du;
      left -= step;
    }
  }
  return dir * u;
}
const SUBTITLE = 'Vasketove avanture';

export function Logo({ width }: { width: number }) {
  const pismo = useSettings((s) => s.pismo);
  const height = width * RATIO;
  const size = Math.round(width * 0.066);
  const chars = [...inPismo(SUBTITLE, pismo)];
  const font = pismo === 'cyr' ? 'Nunito_800ExtraBold' : fonts.displayBold; // Fredoka nema ćirilicu
  const key = `${pismo}-${size}`;
  const [measured, setMeasured] = useState<{ key: string; w: number[] }>({ key: '', w: [] });
  const widths = measured.key === key ? measured.w : [];
  const ready = widths.length === chars.length && widths.every((w) => w > 0);

  const textStyle = [styles.text, { fontFamily: font, fontSize: size, lineHeight: size * 1.3 }];
  const cy = height * Y0;

  let arc: React.ReactNode = null;
  if (ready) {
    // duži natpis (ćirilica, drugi jezik) se smanji da ostane na ravnom dijelu trake
    const raw = widths.reduce((a, b) => a + b, 0);
    const k = Math.min(1, (width * MAX_TEXT) / raw);
    const fs = size * k;
    const ws = widths.map((w) => w * k);
    const total = raw * k;
    const placed = [styles.text, { fontFamily: font, fontSize: fs, lineHeight: fs * 1.3 }];
    let s = -total / 2;
    arc = chars.map((ch, i) => {
      const mid = s + ws[i] / 2;
      s += ws[i];
      const u = uAtArc(mid, width);
      const x = width / 2 + u * width - ws[i] / 2;
      const y = height * ribbonY(u) - fs * 0.65;
      const phi = Math.atan(ribbonSlope(u));
      return (
        <RNText key={i} style={[placed, styles.abs, { left: x, top: y, width: ws[i], transform: [{ rotate: `${phi}rad` }] }]}>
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
