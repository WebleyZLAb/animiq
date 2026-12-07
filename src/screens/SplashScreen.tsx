// Učitavanje (gdd.md 7.1): logo gore, Vaske na Atlasu (pozadinska slika), traka učitavanja i
// činjenice koje se smjenjuju cijelo vrijeme dok loader traje — "učenje i u čekanju".

import React, { useEffect, useMemo, useState } from 'react';
import { View, ImageBackground, StyleSheet, useWindowDimensions } from 'react-native';
import { Text } from '../components/AppText';
import { Logo } from '../components/Logo';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withRepeat, withSequence, withDelay, Easing } from 'react-native-reanimated';
import { UI } from '../components/ui';
import { BALKAN_IDS, CARDS, randomFact } from '../game/display';
import { colors } from '../theme';
import { Plank, PlankCard, PLANK, plankText } from '../components/Plank';

export const SPLASH_MS = 3000;
const TIP_MS = 2600;
// Koraci trake staju u SPLASH_MS, a zadnjih ~320 ms ostaje za dopunu do 100%.
const STAGES_MS = SPLASH_MS - 320;

const rand = (min: number, max: number) => min + Math.random() * (max - min);

// Skok, zastoj, sporo puzanje, pa opet skok i duži zastoj — težine se skaliraju na ukupno trajanje.
function loaderSteps(totalMs: number) {
  const raw = [
    { to: rand(0.12, 0.2), move: 1, pause: 0.3 },
    { to: rand(0.3, 0.4), move: 1.3, pause: 1.3 },
    { to: rand(0.45, 0.52), move: 2.1, pause: 0.5 },
    { to: rand(0.66, 0.75), move: 0.6, pause: 0.4 },
    { to: rand(0.88, 0.93), move: 1.4, pause: rand(1.2, 1.8) },
  ];
  const weight = raw.reduce((sum, s) => sum + s.move + s.pause, 0);
  const k = totalMs / weight;
  return raw.map((s) => ({ to: s.to, move: Math.round(s.move * k), pause: Math.round(s.pause * k) }));
}

export function SplashScreen({ ready }: { ready: boolean }) {
  const tips = useMemo(() => {
    const ids = [...BALKAN_IDS].sort(() => Math.random() - 0.5).slice(0, 6);
    return ids.map((id) => ({ name: CARDS[id].ime.bs, text: randomFact(id) }));
  }, []);
  const [tipIndex, setTipIndex] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTipIndex((i) => (i + 1) % tips.length), TIP_MS);
    return () => clearInterval(t);
  }, [tips.length]);
  const fact = tips[tipIndex];

  const { width: winW } = useWindowDimensions();
  const logoW = Math.min(420, winW * 0.82);
  const bar = useSharedValue(0);
  const float = useSharedValue(0);
  const [stagesDone, setStagesDone] = useState(false);
  useEffect(() => {
    // Traka ide u skokovima sa zastojima (kao pravo učitavanje), svaki put malo drugačije.
    const steps = loaderSteps(STAGES_MS);
    bar.value = withSequence(
      ...steps.map((s) => withDelay(s.pause, withTiming(s.to, { duration: s.move, easing: Easing.out(Easing.cubic) }))),
    );
    float.value = withRepeat(withSequence(withTiming(-6, { duration: 1400 }), withTiming(0, { duration: 1400 })), -1);
    const t = setTimeout(() => setStagesDone(true), STAGES_MS);
    return () => clearTimeout(t);
  }, [bar, float]);
  useEffect(() => {
    // Do kraja tek kad su i koraci prošli i igra stvarno spremna.
    if (ready && stagesDone) bar.value = withTiming(1, { duration: 280, easing: Easing.out(Easing.quad) });
  }, [ready, stagesDone, bar]);

  const barStyle = useAnimatedStyle(() => ({ width: `${bar.value * 100}%` }));
  const logoStyle = useAnimatedStyle(() => ({ transform: [{ translateY: float.value }] }));

  return (
    <ImageBackground source={UI.splash} style={styles.bg} imageStyle={{ width: '100%', height: '100%' }} resizeMode="cover">
      <Animated.View style={[styles.logoWrap, logoStyle]}>
        <Logo width={logoW} />
      </Animated.View>
      <View style={styles.bottom}>
        <PlankCard innerStyle={styles.factBox}>
          <Text style={styles.factTitle}>Da li znaš?</Text>
          <Text style={styles.fact}>
            <Text style={styles.factName}>{fact.name}: </Text>
            {fact.text}
          </Text>
        </PlankCard>
        {/* traka u drvenom okviru, punjenje toplo zlatno */}
        <Plank radius={12}>
          <View style={styles.trackPad}>
            <View style={styles.track}>
              <Animated.View style={[styles.fill, barStyle]} />
            </View>
          </View>
        </Plank>
        <Text style={styles.loading}>Učitavam Atlas…</Text>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#1B6E8C', justifyContent: 'space-between' },
  logoWrap: { alignItems: 'center', paddingTop: '14%' },
  bottom: { padding: 22, paddingBottom: 34, gap: 10 },
  factBox: { padding: 12, gap: 4 },
  factTitle: { fontFamily: 'Fredoka_700Bold', fontSize: 15, color: colors.wood },
  factName: { fontFamily: 'Nunito_900Black', color: colors.wood },
  fact: { fontFamily: 'Nunito_700Bold', fontSize: 14, lineHeight: 19, color: '#0E2A24' },
  trackPad: { padding: 5 },
  track: { height: 14, borderRadius: 7, backgroundColor: 'rgba(40,18,0,0.55)', borderWidth: 1.5, borderColor: PLANK.edge, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#E8B04A', borderRadius: 7 },
  loading: { fontFamily: 'Fredoka_700Bold', fontSize: 15, textAlign: 'center', ...plankText },
});
