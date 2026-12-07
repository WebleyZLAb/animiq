import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from './AppText';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withSequence } from 'react-native-reanimated';
import { fonts } from '../theme';
import { Plank, PLANK, plankText } from './Plank';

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
      <Animated.View style={youStyle}>
        <Plank radius={10}>
          <Text style={[styles.countText, plankText]}>{you}</Text>
        </Plank>
      </Animated.View>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, fillStyle]} />
      </View>
      <Animated.View style={themStyle}>
        <Plank radius={10}>
          <Text style={[styles.countText, plankText]}>{them}</Text>
        </Plank>
      </Animated.View>
    </View>
  );
}

// traka u drvenom okviru: mahovinasto zeleno (ti) protiv rđasto crvenog (Riki), bez jarkih boja
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingBottom: 10 },
  countText: { fontFamily: fonts.displayBold, fontSize: 16, minWidth: 36, textAlign: 'center', paddingVertical: 3 },
  track: {
    flex: 1,
    height: 16,
    borderRadius: 8,
    borderWidth: 2.5,
    borderColor: PLANK.edge,
    backgroundColor: '#A9472A',
    overflow: 'hidden',
  },
  fill: { height: '100%', backgroundColor: '#6E9A35', borderRightWidth: 2, borderRightColor: PLANK.edge },
});
