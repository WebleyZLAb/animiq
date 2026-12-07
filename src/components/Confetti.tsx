// Slavlje: umjesto obojenih pravougaonika padaju nacrtani listići, zvjezdice, školjkice i šapice
// (assets/ui/konfete, generisano u stilu igre). Svaki komad pada, njiše se lijevo-desno i okreće.

import React, { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, Image, type ImageSourcePropType } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withDelay, Easing } from 'react-native-reanimated';

const SPRITES: ImageSourcePropType[] = [
  require('../../assets/ui/konfete/k00.webp'),
  require('../../assets/ui/konfete/k01.webp'),
  require('../../assets/ui/konfete/k02.webp'),
  require('../../assets/ui/konfete/k03.webp'),
  require('../../assets/ui/konfete/k04.webp'),
  require('../../assets/ui/konfete/k05.webp'),
  require('../../assets/ui/konfete/k06.webp'),
  require('../../assets/ui/konfete/k07.webp'),
  require('../../assets/ui/konfete/k08.webp'),
  require('../../assets/ui/konfete/k09.webp'),
  require('../../assets/ui/konfete/k10.webp'),
  require('../../assets/ui/konfete/k11.webp'),
  require('../../assets/ui/konfete/k12.webp'),
  require('../../assets/ui/konfete/k13.webp'),
  require('../../assets/ui/konfete/k14.webp'),
  require('../../assets/ui/konfete/k15.webp'),
];

type PieceDef = { id: string; left: number; delay: number; sprite: number; size: number; top: number; spin: number; rot0: number; sway: number; dur: number };

function Piece({ p, height }: { p: PieceDef; height: number }) {
  const fall = useSharedValue(0);

  useEffect(() => {
    fall.value = withDelay(p.delay, withTiming(1, { duration: p.dur, easing: Easing.in(Easing.quad) }));
  }, [fall, p.delay, p.dur]);

  const style = useAnimatedStyle(() => ({
    opacity: fall.value < 0.8 ? 1 : (1 - fall.value) * 5,
    transform: [
      { translateY: fall.value * (height + 120) },
      { translateX: Math.sin(fall.value * Math.PI * 3) * p.sway },
      { rotate: `${p.rot0 + fall.value * p.spin}deg` },
    ],
  }));

  return (
    <Animated.View style={[styles.piece, style, { left: p.left, top: p.top, width: p.size, height: p.size }]}>
      <Image source={SPRITES[p.sprite]} style={styles.img} />
    </Animated.View>
  );
}

// nasumični raspored komada za jedan prasak (van rendera, da render ostane čist)
function makePieces(burstKey: number, count: number, width: number): PieceDef[] {
  const r = Math.random;
  return Array.from({ length: count }, (_, i) => ({
    id: `${burstKey}-${i}`,
    left: r() * (width - 20),
    delay: r() * 500,
    sprite: Math.floor(r() * SPRITES.length),
    size: 20 + r() * 14,
    top: -40 - r() * 80,
    spin: (r() < 0.5 ? -1 : 1) * (200 + r() * 360),
    rot0: r() * 360,
    sway: 10 + r() * 22,
    dur: 2200 + r() * 1400,
  }));
}

export function Confetti({ burstKey, count = 30 }: { burstKey: number; count?: number }) {
  const { width, height } = useWindowDimensions();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const pieces = useMemo(() => makePieces(burstKey, count, width), [burstKey]);

  if (burstKey === 0) return null;

  return (
    <Animated.View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p) => (
        <Piece key={p.id} p={p} height={height} />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  piece: { position: 'absolute' },
  img: { width: '100%', height: '100%', resizeMode: 'contain' },
});
