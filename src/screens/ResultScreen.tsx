// Rezultat nivoa / igre: scena rijeke, traka sa naslovom, 3 zvjezdice koje iskaču jedna po jedna,
// Vaske (slavi / bodri), Riki sa strane, nagrade na daščicama i dva dugmeta na dasci.

import React, { useEffect } from 'react';
import { View, StyleSheet, Image, ImageBackground } from 'react-native';
import { Text } from '../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { useSharedValue, useAnimatedStyle, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { colors, fonts } from '../theme';
import { Lik } from '../components/Lik';
import { Plank, PlankCard, PlankButton, PLANK, plankText } from '../components/Plank';
import { Surface } from '../components/Surface';
import { withIcons } from '../components/IconText';
import { Token, type TokenItem } from '../components/Token';
import { Confetti } from '../components/Confetti';
import { UI, ICON_EXTRA } from '../components/ui';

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
          <Plank style={styles.ribbon} radius={16}>
            <Text style={styles.ribbonText}>{headline}</Text>
          </Plank>

          <PlankCard radius={24} innerStyle={styles.board}>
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

            {!!line && (
              <Surface texture="parchmentGlow" style={styles.bubble}>
                <Text style={styles.bubbleText}>{withIcons(line, 16)}</Text>
              </Surface>
            )}

            <View style={styles.rewards}>
              <Chip index={0} item={{ n: xp, icon: 'zvijezda' }} />
              <Chip index={1} item={{ n: shells, icon: 'skoljka' }} />
              {newCards > 0 && <Chip index={2} item={{ n: newCards, icon: 'album' }} />}
            </View>
          </PlankCard>

          <View style={styles.actions}>
            <PlankButton label={won ? backLabel : 'Pokušaj opet'} onPress={won ? onMap : onAgain} shine />
            <PlankButton label={won ? (stars < 3 ? 'Osvoji više zvjezdica' : 'Igraj opet') : backLabel} onPress={won ? onAgain : onMap} fill="parchment" labelColor={colors.plaque} />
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
      <Image source={ICON_EXTRA.zvijezda} style={[styles.star, big && styles.starBig, !on && styles.starOff]} />
    </Animated.View>
  );
}

function Chip({ index, item }: { index: number; item: TokenItem }) {
  const s = useSharedValue(0);
  useEffect(() => {
    s.value = withDelay(1300 + index * 180, withSpring(1, { damping: 9 }));
  }, [index, s]);
  const style = useAnimatedStyle(() => ({ opacity: s.value, transform: [{ scale: 0.6 + 0.4 * s.value }] }));
  return (
    <Animated.View style={style}>
      <Token item={item} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#2C8FA6' },
  bgImage: { width: '100%', height: '100%' },
  dim: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: 'rgba(8,40,52,0.35)' },
  safe: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  center: { flex: 1, justifyContent: 'center', paddingHorizontal: 18, gap: 14 },
  ribbon: { alignSelf: 'center', marginBottom: -36, zIndex: 2 },
  ribbonText: { fontFamily: fonts.displayBold, fontSize: 30, letterSpacing: 1, paddingHorizontal: 30, paddingVertical: 4, ...plankText },
  board: { paddingTop: 34, paddingBottom: 14, paddingHorizontal: 14, alignItems: 'center' },
  title: { fontFamily: fonts.displayBold, fontSize: 21, color: PLANK.edge, textAlign: 'center' },
  stars: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 4 },
  star: { width: 58, height: 58, resizeMode: 'contain' },
  starBig: { width: 76, height: 76 },
  starOff: { opacity: 0.28 },
  scene: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', marginTop: -6 },
  riki: { position: 'absolute', right: -84, bottom: 0 },
  bubble: { alignSelf: 'stretch', borderRadius: 14, borderWidth: 2.5, borderColor: PLANK.edge, paddingVertical: 8, paddingHorizontal: 12, marginTop: 4, overflow: 'hidden' },
  bubbleText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 20, color: PLANK.edge, textAlign: 'center' },
  rewards: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 12 },
  actions: { gap: 9 },
});
