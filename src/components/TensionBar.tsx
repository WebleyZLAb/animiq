import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from './AppText';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withSequence } from 'react-native-reanimated';
import { colors, fonts, radii } from '../theme';

export function TensionBar({ you, them }: { you: number; them: number }) {
  const total = you + them || 1;
  const width = useSharedValue((you / total) * 100);
  const popYou = useSharedValue(1);
  const popThem = useSharedValue(1);
  const prevYou = React.useRef(you);
  const prevThem = React.useRef(them);

  useEffect(() => {
    width.value = withTiming((you / total) * 100, { duration: 600 });
    if (you > prevYou.current) {
      popYou.value = withSequence(withTiming(1.32, { duration: 140 }), withTiming(1, { duration: 160 }));
    }
    if (them > prevThem.current) {
      popThem.value = withSequence(withTiming(1.32, { duration: 140 }), withTiming(1, { duration: 160 }));
    }
    prevYou.current = you;
    prevThem.current = them;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [you, them]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${width.value}%` }));
  const youStyle = useAnimatedStyle(() => ({ transform: [{ scale: popYou.value }] }));
  const themStyle = useAnimatedStyle(() => ({ transform: [{ scale: popThem.value }] }));

  return (
    <View style={styles.row}>
      <Animated.View style={[styles.count, youStyle, { backgroundColor: colors.leaf }]}>
        <Text style={styles.countText}>{you}</Text>
      </Animated.View>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, fillStyle]} />
      </View>
      <Animated.View style={[styles.count, themStyle, { backgroundColor: colors.coral }]}>
        <Text style={styles.countText}>{them}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingBottom: 10 },
  count: {
    minWidth: 34,
    paddingVertical: 4,
    borderRadius: radii.sm,
    alignItems: 'center',
  },
  countText: { fontFamily: fonts.display, fontSize: 15, color: '#fff' },
  track: {
    flex: 1,
    height: 12,
    borderRadius: radii.pill,
    backgroundColor: colors.coral,
    overflow: 'hidden',
  },
  fill: { height: '100%', backgroundColor: colors.leaf, borderRadius: radii.pill },
});
