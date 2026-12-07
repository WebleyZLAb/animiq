// Novi nivo: preko ekrana se zatamni, zlatna medalja (assets/ui/nivo-medalja) iskoči sa oprugom,
// zraci se polako okreću, u sredini medalje je broj nivoa, na traci "NOVI NIVO!", ispod daska sa
// nagradama i dugme. Pri tome padaju konfete.

import React, { useEffect } from 'react';
import { View, StyleSheet, Image, Pressable } from 'react-native';
import { Text } from './AppText';
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring, withTiming, withDelay, withRepeat, withSequence, Easing,
} from 'react-native-reanimated';
import { fonts } from '../theme';
import { Plank, PlankButton, PLANK, plankText } from './Plank';
import { Surface } from './Surface';
import { Confetti } from './Confetti';
import { ICON } from './ui';
import { vibrate } from '../state/settings';
import type { LevelUp } from '../state/game';

const MEDAL = require('../../assets/ui/nivo-medalja.webp');
const SIZE = 280;

export function LevelUpOverlay({ up, onDone }: { up: NonNullable<LevelUp>; onDone: () => void }) {
  const dim = useSharedValue(0);
  const pop = useSharedValue(0);
  const glow = useSharedValue(0);
  const num = useSharedValue(0);
  const panel = useSharedValue(0);

  useEffect(() => {
    vibrate.success();
    dim.value = withTiming(1, { duration: 260 });
    pop.value = withDelay(150, withSpring(1, { damping: 9, stiffness: 140 }));
    glow.value = withRepeat(withTiming(1, { duration: 6000, easing: Easing.linear }), -1, false);
    num.value = withDelay(650, withSequence(withSpring(1.35, { damping: 6 }), withSpring(1, { damping: 10 })));
    panel.value = withDelay(900, withTiming(1, { duration: 380, easing: Easing.out(Easing.back(1.6)) }));
  }, [dim, pop, glow, num, panel]);

  const dimStyle = useAnimatedStyle(() => ({ opacity: dim.value }));
  const medalStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, pop.value * 1.5),
    transform: [{ scale: 0.3 + pop.value * 0.7 }, { rotate: `${(1 - pop.value) * -25}deg` }],
  }));
  const raysStyle = useAnimatedStyle(() => ({
    opacity: pop.value * 0.4,
    transform: [{ rotate: `${glow.value * 360}deg` }, { scale: 0.6 + pop.value * 0.6 }],
  }));
  const numStyle = useAnimatedStyle(() => ({ opacity: num.value > 0.05 ? 1 : 0, transform: [{ scale: num.value }] }));
  const panelStyle = useAnimatedStyle(() => ({
    opacity: panel.value,
    transform: [{ translateY: (1 - panel.value) * 40 }],
  }));

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.dim, dimStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => {}} />
      </Animated.View>
      <View style={styles.center} pointerEvents="box-none">
        <View style={styles.medalBox}>
          {/* topli sjaj iza medalje koji se polako vrti */}
          <Animated.View style={[styles.rays, raysStyle]} pointerEvents="none">
            {Array.from({ length: 12 }, (_, i) => (
              <View key={i} style={[styles.ray, { transform: [{ rotate: `${i * 30}deg` }] }]} />
            ))}
          </Animated.View>
          <Animated.View style={[styles.medal, medalStyle]}>
            <Image source={MEDAL} style={styles.medalImg} />
            <Animated.View style={[styles.numWrap, numStyle]}>
              <Text style={styles.num}>{up.level}</Text>
            </Animated.View>
            <View style={styles.ribbon}>
              <Text style={styles.ribbonText}>NOVI NIVO!</Text>
            </View>
          </Animated.View>
        </View>

        <Animated.View style={[styles.panelWrap, panelStyle]}>
          <Plank radius={20}>
            <View style={styles.panelPad}>
              <Surface texture="parchmentGlow" style={styles.sheet}>
                <Text style={styles.title}>Bravo, istraživaču!</Text>
                <View style={styles.rewards}>
                  <Reward icon={ICON.skoljka} text={`+${up.shells}`} />
                  {up.pearls ? <Reward icon={ICON.biser} text={`+${up.pearls}`} /> : null}
                  <Reward icon={ICON.ribica} text="pune" />
                </View>
              </Surface>
            </View>
          </Plank>
          <PlankButton label="Super!" onPress={onDone} shine style={styles.btn} />
        </Animated.View>
      </View>
      <Confetti burstKey={up.level} count={40} />
    </View>
  );
}

function Reward({ icon, text }: { icon: number; text: string }) {
  return (
    <Plank radius={14}>
      <View style={styles.reward}>
        <Image source={icon} style={styles.rewardIcon} />
        <Text style={[styles.rewardText, plankText]}>{text}</Text>
      </View>
    </Plank>
  );
}

const styles = StyleSheet.create({
  dim: { backgroundColor: 'rgba(20,10,0,0.72)' },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  medalBox: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  rays: { position: 'absolute', width: SIZE * 1.5, height: SIZE * 1.5, alignItems: 'center', justifyContent: 'center' },
  ray: {
    position: 'absolute',
    width: 14,
    height: SIZE * 1.35,
    borderRadius: 7,
    backgroundColor: 'rgba(255,222,150,0.3)',
  },
  medal: { width: SIZE, height: SIZE },
  medalImg: { width: SIZE, height: SIZE, resizeMode: 'contain' },
  numWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: SIZE * 0.44 - SIZE * 0.17,
    height: SIZE * 0.34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  num: {
    fontFamily: fonts.displayBold,
    fontSize: SIZE * 0.25,
    color: PLANK.edge,
    textShadowColor: 'rgba(255,240,200,0.9)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 1,
  },
  ribbon: { position: 'absolute', left: 0, right: 0, top: SIZE * 0.77 - 14, height: 28, alignItems: 'center', justifyContent: 'center' },
  ribbonText: { fontFamily: fonts.displayBold, fontSize: 19, letterSpacing: 0.6, ...plankText },
  panelWrap: { width: '100%', maxWidth: 340, marginTop: 6, gap: 12 },
  panelPad: { padding: PLANK.inset },
  sheet: { borderRadius: 14, paddingVertical: 14, paddingHorizontal: 12, alignItems: 'center', gap: 10 },
  title: { fontFamily: fonts.displayBold, fontSize: 20, color: PLANK.edge },
  rewards: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 5, paddingHorizontal: 10 },
  rewardIcon: { width: 26, height: 26, resizeMode: 'contain' },
  rewardText: { fontFamily: fonts.displayBold, fontSize: 17 },
  btn: { alignSelf: 'stretch' },
});
