import React, { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { colors } from '../theme';

const PALETTE = [colors.leaf, colors.sun, colors.sky, colors.coral, colors.violet];

function Piece({ delay, left, width }: { delay: number; left: number; width: number }) {
  const fall = useSharedValue(0);
  const color = useMemo(() => PALETTE[Math.floor(Math.random() * PALETTE.length)], []);
  const rotateStart = useMemo(() => Math.random() * 360, []);
  const spin = useMemo(() => 420 + Math.random() * 480, []);

  useEffect(() => {
    fall.value = withDelay(
      delay,
      withTiming(1, { duration: 1700 + Math.random() * 1300, easing: Easing.in(Easing.quad) }),
    );
  }, [fall, delay]);

  const style = useAnimatedStyle(() => ({
    opacity: 1 - fall.value * 0.85,
    transform: [
      { translateY: fall.value * (width > 0 ? 640 : 640) },
      { rotate: `${rotateStart + fall.value * spin}deg` },
    ],
  }));

  return (
    <Animated.View
      style={[
        styles.piece,
        style,
        { left, backgroundColor: color, top: -20 - Math.random() * 60 },
      ]}
    />
  );
}

export function Confetti({ burstKey }: { burstKey: number }) {
  const { width } = useWindowDimensions();
  const pieces = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        id: `${burstKey}-${i}`,
        left: Math.random() * width,
        delay: Math.random() * 450,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [burstKey],
  );

  if (burstKey === 0) return null;

  return (
    <Animated.View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p) => (
        <Piece key={p.id} delay={p.delay} left={p.left} width={width} />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  piece: {
    position: 'absolute',
    width: 9,
    height: 14,
    borderRadius: 2,
  },
});
