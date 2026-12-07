// Razgovor likova (uvod i kraj epizode, šef): zamućena pozadina epizode, lik koji priča ulazi sa
// svoje strane (fade + klizanje), drugi se povlači; ispod je balon na pergamentu sa imenom na dasci.
// Jedna rečenica po ekranu, slovo po slovo; dodir pokaže cijelu rečenicu, pa vodi dalje.

import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, Pressable, ImageBackground, type ImageSourcePropType, useWindowDimensions } from 'react-native';
import { Text } from '../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withRepeat, withSequence, Easing } from 'react-native-reanimated';
import { fonts } from '../theme';
import { SPEAKER, withName, type Line, type Speaker } from '../game/script';
import { useGame } from '../state/game';
import { Lik, poseForLine } from '../components/Lik';
import { Surface } from '../components/Surface';
import { Plank, plankText, PLANK } from '../components/Plank';
import { MAP_BG } from '../components/ui';
import { vibrate } from '../state/settings';

type Side = 'left' | 'right';
const TYPE_MS = 28; // brzina kucanja po slovu

// Vaske je uvijek lijevo; ostali likovi naizmjenično, prvi novi ide na stranu suprotnu prethodnom.
function assignSides(lines: Line[]): Record<string, Side> {
  const sides: Record<string, Side> = {};
  let last: Side = 'left';
  for (const l of lines) {
    if (sides[l.who]) {
      last = sides[l.who];
      continue;
    }
    const side: Side = l.who === 'vaske' ? 'left' : Object.keys(sides).length === 0 ? 'left' : last === 'left' ? 'right' : 'left';
    sides[l.who] = side;
    last = side;
  }
  return sides;
}

export function ComicScreen({
  lines,
  doneLabel = 'Krenimo!',
  onDone,
  bg = MAP_BG[0],
}: {
  title?: string; // više se ne prikazuje (natpis epizode gore lijevo je sklonjen)
  lines: Line[];
  doneLabel?: string;
  onDone: () => void;
  bg?: ImageSourcePropType;
}) {
  const nickname = useGame((s) => s.nickname);
  const [step, setStep] = useState(0);
  const [shown, setShown] = useState(0);
  const sides = useMemo(() => assignSides(lines), [lines]);
  const { height } = useWindowDimensions();
  const likSize = Math.min(260, height * 0.32);

  const line = lines[step];
  const text = line ? withName(line.text, nickname) : '';
  const typing = shown < text.length;
  const last = step + 1 >= lines.length;

  useEffect(() => {
    setShown(0);
  }, [step]);
  useEffect(() => {
    if (!typing) return;
    const t = setTimeout(() => setShown((n) => Math.min(text.length, n + 1)), TYPE_MS);
    return () => clearTimeout(t);
  }, [shown, typing, text.length]);

  if (!line) return null;
  const side = sides[line.who] ?? 'left';

  // Na svakoj strani stoji zadnji lik koji je tamo govorio (da se može povući kad priča drugi).
  const onSide = (s: Side): { who: Speaker; line: Line } | null => {
    for (let k = step; k >= 0; k--) if ((sides[lines[k].who] ?? 'left') === s) return { who: lines[k].who, line: lines[k] };
    return null;
  };
  const left = onSide('left');
  const right = onSide('right');

  const back = () => {
    if (step === 0) return;
    vibrate.tap();
    setStep(step - 1);
  };

  const next = () => {
    if (typing) return setShown(text.length);
    vibrate.tap();
    if (last) onDone();
    else setStep(step + 1);
  };

  return (
    <View style={styles.root}>
      <ImageBackground source={bg} style={StyleSheet.absoluteFill} imageStyle={styles.bgImage} resizeMode="cover" blurRadius={10} />
      <View style={styles.shade} />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.top}>
          <Pressable onPress={onDone} accessibilityLabel="Preskoči">
            <Plank radius={12}>
              <Text style={styles.skip}>Preskoči</Text>
            </Plank>
          </Pressable>
        </View>

        <Pressable style={styles.stage} onPress={next} accessibilityLabel="Dalje">
          <View style={styles.chars}>
            {left && <Character key={`l-${left.who}`} who={left.who} line={left.line} side="left" active={side === 'left'} size={likSize} />}
            {right && <Character key={`r-${right.who}`} who={right.who} line={right.line} side="right" active={side === 'right'} size={likSize} />}
          </View>

          <View style={styles.bubbleWrap}>
            <View style={[styles.nameRow, side === 'right' && { justifyContent: 'flex-end' }]}>
              <Plank radius={10}>
                <Text style={styles.name}>{SPEAKER[line.who].name}</Text>
              </Plank>
            </View>
            <Plank radius={18}>
              <View style={{ padding: PLANK.inset }}>
                <Surface texture="parchmentGlow" style={styles.bubble}>
                  {/* puni tekst nevidljiv drži visinu balona da se ne trese dok se kuca */}
                  <Text style={[styles.text, styles.ghost]}>{text}</Text>
                  <Text style={[styles.text, styles.typed]}>{text.slice(0, shown)}</Text>
                  <View style={styles.footer}>
                    {/* Uvijek montirano (na prvoj rečenici nevidljivo) i bez fokusa: na webu je fokus
                        na dugmetu koje nestaje skrolovao pergament i tekst je odlazio van vidnog polja. */}
                    <Pressable
                      onPress={back}
                      focusable={false}
                      hitSlop={10}
                      accessibilityLabel="Nazad"
                      style={{ opacity: step === 0 ? 0 : 1 }}
                    >
                      <Text style={styles.next}>◂ Nazad</Text>
                    </Pressable>
                    {!typing && <NextHint label={last ? doneLabel : 'Dalje'} />}
                  </View>
                </Surface>
              </View>
            </Plank>
          </View>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

function Character({ who, line, side, active, size }: { who: Speaker; line: Line; side: Side; active: boolean; size: number }) {
  const out = side === 'left' ? -1 : 1;
  const v = useSharedValue(0); // 0 = van scene, 1 = govori
  const bob = useSharedValue(0);
  useEffect(() => {
    v.value = withTiming(active ? 1 : 0, { duration: active ? 320 : 260, easing: Easing.out(Easing.cubic) });
  }, [active, v]);
  // mali "poskok" kad isti lik nastavi pričati
  useEffect(() => {
    if (active) bob.value = withSequence(withTiming(-8, { duration: 110 }), withTiming(0, { duration: 160 }));
  }, [line, active, bob]);
  const style = useAnimatedStyle(() => ({
    opacity: v.value,
    transform: [{ translateX: (1 - v.value) * 60 * out }, { translateY: bob.value }, { scale: 0.92 + v.value * 0.08 }],
  }));
  return (
    <Animated.View style={[styles.char, side === 'left' ? styles.charLeft : styles.charRight, style]} pointerEvents="none">
      <Lik who={who} pose={poseForLine(line)} size={size} />
    </Animated.View>
  );
}

function NextHint({ label }: { label: string }) {
  const a = useSharedValue(0);
  useEffect(() => {
    a.value = withRepeat(withSequence(withTiming(4, { duration: 420 }), withTiming(0, { duration: 420 })), -1);
  }, [a]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: a.value }] }));
  return (
    <Animated.View style={style}>
      <Text style={styles.next}>{label} ▸</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1B3A34' },
  bgImage: { width: '100%', height: '100%' },
  shade: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(10,20,15,0.35)' },
  safe: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 10, paddingHorizontal: 12, paddingTop: 8 },
  skip: { fontFamily: fonts.bodyBlack, fontSize: 13, paddingHorizontal: 12, paddingVertical: 7, ...plankText },
  stage: { flex: 1, justifyContent: 'flex-end', padding: 12, paddingBottom: 18 },
  chars: { flex: 1, position: 'relative' },
  char: { position: 'absolute', bottom: -6 },
  charLeft: { left: -4 },
  charRight: { right: -4 },
  bubbleWrap: { gap: 0 },
  nameRow: { flexDirection: 'row', paddingHorizontal: 14, marginBottom: -8, zIndex: 2 },
  name: { fontFamily: fonts.displayBold, fontSize: 16, paddingHorizontal: 14, paddingVertical: 4, ...plankText },
  bubble: { borderRadius: 12, borderWidth: 2, borderColor: 'rgba(74,42,16,0.6)', paddingHorizontal: 16, paddingTop: 18, paddingBottom: 10, minHeight: 130 },
  text: { fontFamily: fonts.bodyBlack, fontSize: 20, lineHeight: 28, color: '#3A220C' },
  ghost: { opacity: 0, minHeight: 28 * 3 }, // uvijek bar 3 reda, da balon ne skače između rečenica
  typed: { position: 'absolute', top: 18, left: 16, right: 16 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  next: { fontFamily: fonts.displayBold, fontSize: 16, color: PLANK.edge },
});
