// Rezultat nivoa / igre: scena rijeke, traka sa naslovom, 3 zvjezdice koje iskaču jedna po jedna,
// Vaske (slavi / bodri), Riki sa strane, nagrade kao čipovi i dva dugmeta.

import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Image, ImageBackground } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { useSharedValue, useAnimatedStyle, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { colors, fonts } from '../theme';
import { Lik } from '../components/Lik';
import { ChunkyButton } from '../components/ChunkyButton';
import { Confetti } from '../components/Confetti';
import { UI, ICON } from '../components/ui';

export function ResultScreen({
  title,
  line,
  won,
  stars,
  xp,
  shells,
  newCards,
  onAgain,
  onMap,
  backLabel = 'Nazad na mapu',
}: {
  title: string;
  line: string;
  won: boolean;
  stars: 0 | 1 | 2 | 3;
  xp: number;
  shells: number;
  newCards: number;
  onAgain: () => void;
  onMap: () => void;
  backLabel?: string;
}) {
  const [burst, setBurst] = React.useState(0);
  useEffect(() => {
    if (won) setBurst(1);
  }, [won]);

  const headline = !won ? 'SKORO!' : stars === 3 ? 'SAVRŠENO!' : 'BRAVO!';

  return (
    <ImageBackground source={UI.homeBg} style={styles.bg} imageStyle={styles.bgImage} resizeMode="cover">
      <View style={styles.dim} pointerEvents="none" />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.center}>
          <View style={styles.ribbon}>
            <Text style={styles.ribbonText}>{headline}</Text>
          </View>

          <View style={styles.board}>
            <Text style={styles.title} numberOfLines={2}>{title}</Text>
            <View style={styles.stars}>
              {[0, 1, 2].map((k) => (
                <Star key={k} on={k < stars} index={k} big={k === 1} />
              ))}
            </View>

            <View style={styles.scene}>
              <Lik who="vaske" pose={won ? 'vaske-slavi' : 'vaske-ohrabruje'} size={150} />
              <View style={styles.riki}>
                <Lik who="riki" pose={won ? 'riki-ljut' : 'riki-moje'} size={84} />
              </View>
            </View>

            <View style={styles.bubble}>
              <Text style={styles.bubbleText}>{line}</Text>
            </View>

            <View style={styles.rewards}>
              <Chip index={0} label="XP">
                <Text style={styles.chipIcon}>⭐</Text>
                <Text style={styles.chipValue}>+{xp}</Text>
              </Chip>
              <Chip index={1} label="ŠKOLJKE">
                <Image source={ICON.skoljka} style={styles.chipImg} />
                <Text style={styles.chipValue}>+{shells}</Text>
              </Chip>
              {newCards > 0 && (
                <Chip index={2} label="VIĐENE KARTE">
                  <Image source={ICON.album} style={styles.chipImg} />
                  <Text style={styles.chipValue}>{newCards}</Text>
                </Chip>
              )}
            </View>
          </View>

          <View style={styles.actions}>
            <ChunkyButton label={won ? backLabel : 'Pokušaj opet'} onPress={won ? onMap : onAgain} variant={won ? 'leaf' : 'sun'} />
            <ChunkyButton label={won ? (stars < 3 ? 'Igraj opet za više ★' : 'Igraj opet') : backLabel} onPress={won ? onAgain : onMap} variant="ghost" />
          </View>
        </View>
      </SafeAreaView>
      <Confetti burstKey={burst} />
    </ImageBackground>
  );
}

function Star({ on, index, big }: { on: boolean; index: number; big: boolean }) {
  const s = useSharedValue(0);
  useEffect(() => {
    s.value = withDelay(350 + index * 320, on ? withSequence(withSpring(1.35, { damping: 6 }), withSpring(1)) : withTiming(1, { duration: 200 }));
  }, [on, index, s]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.value }, { rotate: `${(index - 1) * 12}deg` }] }));
  return (
    <Animated.View style={[style, !big && { marginTop: 18 }]}>
      <Text style={[styles.star, big && styles.starBig, !on && styles.starOff]}>★</Text>
    </Animated.View>
  );
}

function Chip({ index, label, children }: { index: number; label: string; children: React.ReactNode }) {
  const s = useSharedValue(0);
  useEffect(() => {
    s.value = withDelay(1300 + index * 180, withSpring(1, { damping: 9 }));
  }, [index, s]);
  const style = useAnimatedStyle(() => ({ opacity: s.value, transform: [{ scale: 0.6 + 0.4 * s.value }] }));
  return (
    <Animated.View style={[styles.chip, style]}>
      <View style={styles.chipRow}>{children}</View>
      <Text style={styles.chipLabel}>{label}</Text>
    </Animated.View>
  );
}

const BROWN = '#8A5A2B';
const outline = { textShadowColor: 'rgba(70,35,0,0.8)', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 2 };

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#2C8FA6' },
  bgImage: { width: '100%', height: '100%' },
  dim: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: 'rgba(8,40,52,0.35)' },
  safe: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  center: { flex: 1, justifyContent: 'center', paddingHorizontal: 18, gap: 14 },
  ribbon: {
    alignSelf: 'center', backgroundColor: colors.coral, borderWidth: 4, borderColor: '#FFE1E1', borderRadius: 14,
    paddingHorizontal: 30, paddingVertical: 4, marginBottom: -34, zIndex: 2,
    shadowColor: colors.coralDark, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 1, shadowRadius: 0, elevation: 6,
  },
  ribbonText: { fontFamily: fonts.displayBold, fontSize: 30, color: '#fff', letterSpacing: 1, ...outline },
  board: {
    backgroundColor: '#FFF3D6', borderRadius: 24, borderWidth: 5, borderColor: BROWN, paddingTop: 34, paddingBottom: 14, paddingHorizontal: 14,
    alignItems: 'center', shadowColor: 'rgba(40,20,5,0.55)', shadowOffset: { width: 0, height: 7 }, shadowOpacity: 1, shadowRadius: 0, elevation: 8,
  },
  title: { fontFamily: fonts.displayBold, fontSize: 21, color: '#4A2E12', textAlign: 'center' },
  stars: { flexDirection: 'row', alignItems: 'flex-start', gap: 4, marginTop: 2 },
  star: { fontSize: 58, lineHeight: 66, color: colors.sun, textShadowColor: colors.sunDark, textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 0 },
  starBig: { fontSize: 76, lineHeight: 84 },
  starOff: { color: '#E2D3B8', textShadowColor: '#C9B08A' },
  scene: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', marginTop: -6 },
  riki: { position: 'absolute', right: -84, bottom: 0 },
  bubble: { alignSelf: 'stretch', backgroundColor: '#fff', borderRadius: 16, borderWidth: 3, borderColor: BROWN, paddingVertical: 8, paddingHorizontal: 12, marginTop: 4 },
  bubbleText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 20, color: colors.ink, textAlign: 'center' },
  rewards: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 12 },
  chip: { minWidth: 92, alignItems: 'center', backgroundColor: '#FFE7A8', borderRadius: 16, borderWidth: 3, borderColor: '#E0A21C', paddingVertical: 6, paddingHorizontal: 10 },
  chipRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  chipIcon: { fontSize: 22 },
  chipImg: { width: 30, height: 30, resizeMode: 'contain' },
  chipValue: { fontFamily: fonts.displayBold, fontSize: 22, color: '#4A2E12' },
  chipLabel: { fontFamily: fonts.bodyBlack, fontSize: 10.5, color: '#8A5A2B', letterSpacing: 0.4 },
  actions: { gap: 9 },
});
