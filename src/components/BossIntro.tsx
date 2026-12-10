// Ulazak šefa: kad prvi put dođeš do Rikija na vrhu mape, ekran se zatamni, Riki izroni sa dna sa
// lukavom facom ("He he heee… sad ste moji!") i stoji na mjestu, pa se spusti i mapa se vrati. Tap ubrza kraj.

import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Pressable, useWindowDimensions } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withDelay, Easing } from 'react-native-reanimated';
import { Text } from './AppText';
import { Lik } from './Lik';
import { Surface } from './Surface';
import { colors, fonts } from '../theme';
import { enter, DUR } from '../theme/motion';
import { vibrate } from '../state/settings';

const HOLD_MS = 3600; // koliko Riki stoji prije odlaska (kamera se za to vrijeme diže do vrha mape)
const OUT_MS = 450;

export function BossIntro({ onDone }: { onDone: () => void }) {
  const { width, height } = useWindowDimensions();
  const size = Math.min(width * 0.82, 340);
  const dim = useSharedValue(0);
  const rise = useSharedValue(0);
  const talk = useSharedValue(0);
  const leaving = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const leave = () => {
    if (leaving.current) return;
    leaving.current = true;
    timers.current.forEach(clearTimeout);
    talk.value = withTiming(0, { duration: 200 });
    rise.value = withTiming(0, { duration: OUT_MS, easing: Easing.in(Easing.cubic) });
    dim.value = withDelay(150, withTiming(0, { duration: OUT_MS }));
    timers.current = [setTimeout(onDone, OUT_MS + 200)];
  };

  useEffect(() => {
    dim.value = withTiming(1, { duration: 350 });
    // izroni i smiri se, bez prebačaja
    rise.value = withDelay(250, withTiming(1, enter(DUR.slow + 120)));
    talk.value = withDelay(750, withTiming(1, enter()));
    timers.current = [setTimeout(() => vibrate.tap(), 450), setTimeout(leave, HOLD_MS)];
    return () => timers.current.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const backdrop = useAnimatedStyle(() => ({ opacity: dim.value }));
  const riki = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - rise.value) * (size + 80) }],
  }));
  const bubble = useAnimatedStyle(() => ({ opacity: talk.value, transform: [{ scale: 0.6 + talk.value * 0.4 }] }));

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.dim, backdrop]} />
      <Pressable style={StyleSheet.absoluteFill} onPress={leave} accessibilityLabel="Dalje" />
      <View pointerEvents="none" style={[styles.stage, { height }]}>
        <Animated.View style={riki}>
          <Lik who="riki" pose="riki-ruke" size={size} />
        </Animated.View>
        <Animated.View style={[styles.bubbleWrap, { bottom: size * 1.1 }, bubble]}>
          <Surface texture="parchmentFlat" style={styles.bubble}>
            <Text style={styles.name}>Riki</Text>
            <Text style={styles.text}>He he heee… sad ste moji!</Text>
          </Surface>
          <View style={styles.tail} />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dim: { backgroundColor: 'rgba(8,4,0,0.82)' },
  stage: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' },
  bubbleWrap: { position: 'absolute', alignSelf: 'center', alignItems: 'center', zIndex: 2 },
  bubble: { borderRadius: 18, borderWidth: 2, borderColor: 'rgba(74,42,16,0.6)', paddingHorizontal: 18, paddingVertical: 10, alignItems: 'center' },
  name: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.sunDark },
  text: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.plaque, textAlign: 'center' },
  tail: { width: 18, height: 18, marginTop: -10, backgroundColor: '#F1E0BC', borderRightWidth: 2, borderBottomWidth: 2, borderColor: 'rgba(74,42,16,0.6)', transform: [{ rotate: '45deg' }] },
});
