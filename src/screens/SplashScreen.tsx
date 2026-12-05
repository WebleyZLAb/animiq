// Učitavanje (gdd.md 7.1): logo gore, Vaske na Atlasu (pozadinska slika), traka učitavanja i
// činjenice koje se smjenjuju cijelo vrijeme dok loader traje — "učenje i u čekanju".

import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Image, ImageBackground, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withRepeat, withSequence, Easing } from 'react-native-reanimated';
import { UI } from '../components/ui';
import { BALKAN_IDS, CARDS, randomFact } from '../game/display';
import { colors } from '../theme';

export const SPLASH_MS = 3000;
const TIP_MS = 2600;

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
  useEffect(() => {
    bar.value = withTiming(0.85, { duration: SPLASH_MS - 400, easing: Easing.out(Easing.quad) });
    float.value = withRepeat(withSequence(withTiming(-6, { duration: 1400 }), withTiming(0, { duration: 1400 })), -1);
  }, [bar, float]);
  useEffect(() => {
    if (ready) bar.value = withTiming(1, { duration: 300 });
  }, [ready, bar]);

  const barStyle = useAnimatedStyle(() => ({ width: `${bar.value * 100}%` }));
  const logoStyle = useAnimatedStyle(() => ({ transform: [{ translateY: float.value }] }));

  return (
    <ImageBackground source={UI.splash} style={styles.bg} imageStyle={{ width: '100%', height: '100%' }} resizeMode="cover">
      <Animated.View style={[styles.logoWrap, logoStyle]}>
        <Image source={UI.logo} style={{ width: logoW, height: (logoW * 359) / 720 }} resizeMode="contain" />
      </Animated.View>
      <View style={styles.bottom}>
        <View style={styles.factBox}>
          <Text style={styles.factTitle}>Znaš li? · {fact.name}</Text>
          <Text style={styles.fact}>{fact.text}</Text>
        </View>
        <View style={styles.track}>
          <Animated.View style={[styles.fill, barStyle]} />
        </View>
        <Text style={styles.loading}>Učitavam Atlas…</Text>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#1B6E8C', justifyContent: 'space-between' },
  logoWrap: { alignItems: 'center', paddingTop: '14%' },
  bottom: { padding: 22, paddingBottom: 34, gap: 10 },
  factBox: { backgroundColor: 'rgba(255,248,236,0.94)', borderRadius: 18, borderWidth: 3, borderColor: colors.wood, padding: 12, gap: 4 },
  factTitle: { fontFamily: 'Fredoka_700Bold', fontSize: 15, color: colors.wood },
  fact: { fontFamily: 'Nunito_700Bold', fontSize: 14, lineHeight: 19, color: '#0E2A24' },
  track: { height: 18, borderRadius: 9, backgroundColor: 'rgba(14,42,36,0.55)', borderWidth: 2, borderColor: colors.paper, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#FFB223', borderRadius: 9 },
  loading: { fontFamily: 'Fredoka_700Bold', fontSize: 15, color: '#fff', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 3 },
});
