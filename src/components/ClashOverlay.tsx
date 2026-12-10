// Runda duela poslije izbora osobine: obje karte polete na sredinu i sudare se, ispod njih se
// broje vrijednosti (trake rastu), pa pobjednička karta odgurne gubitničku u svoj špil (Rikijev gore,
// tvoj dolje; neriješeno — obje padnu u kasu). Na kraju Vaske kaže zanimljivost u balonu.
// Natpisi su bedževi (components/Badge), a drveno je samo dugme Dalje.

import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Pressable, Image, useWindowDimensions } from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, withDelay, withSequence, Easing,
  FadeIn, FadeOut, type SharedValue,
} from 'react-native-reanimated';
import { Text } from './AppText';
import { PlankButton } from './Plank';
import { Surface } from './Surface';
import { Portret } from './Portret';
import { SpeakerBubble } from './SpeakerBubble';
import { Badge } from './Badge';
import { CARD_FRAME } from './ui';
import { CARDS, STAT_INFO, fmt } from '../game/display';
import type { RoundResult } from '../engine/duel';
import type { Pose } from './Lik';
import { fonts } from '../theme';
import { popIn, enter, DUR, EASE_OUT } from '../theme/motion';
import { vibrate } from '../state/settings';

const FRAME_RATIO = 1.38;
const T_FLY = 380; // karte stižu na sredinu
const T_COUNT = 560; // počinje brojanje
const COUNT_MS = 750;
const T_RESULT = T_COUNT + COUNT_MS + 150; // pobjednik odgurne gubitnika
const T_TALK = T_RESULT + 550; // Vaske i dugme

export function ClashOverlay({
  result,
  fact,
  nextLabel,
  onResult,
  onNext,
}: {
  result: RoundResult;
  fact: string;
  nextLabel: string;
  /** trenutak kad se zna ishod (konfete i vibracija) */
  onResult: () => void;
  onNext: () => void;
}) {
  const { width: winW, height: winH } = useWindowDimensions();
  const w = Math.min(150, Math.floor((Math.min(winW, 520) - 56) / 2));
  const h = Math.round(w * FRAME_RATIO);
  const gap = w / 2 + 10; // udaljenost središta karte od sredine ekrana
  const info = STAT_INFO[result.stat];
  const won = result.outcome;

  const [progress, setProgress] = useState(0);
  const [resolved, setResolved] = useState(false);
  const [talk, setTalk] = useState(false);

  const fly = useSharedValue(0); // 0 daleko, 1 na sredini (preklopljene)
  const apart = useSharedValue(0); // 0 preklopljene, 1 jedna pored druge
  const shake = useSharedValue(0);
  const flash = useSharedValue(0);
  const out = useSharedValue(0); // gubitnik odleti

  useEffect(() => {
    fly.value = withTiming(1, { duration: T_FLY, easing: Easing.in(Easing.quad) });
    apart.value = withDelay(T_FLY, withTiming(1, enter(DUR.slow)));
    shake.value = withDelay(T_FLY, withSequence(
      withTiming(-6, { duration: 50 }), withTiming(6, { duration: 50 }), withTiming(-3, { duration: 50 }), withTiming(0, { duration: 50 }),
    ));
    flash.value = withDelay(T_FLY - 20, withSequence(withTiming(1, { duration: 90 }), withTiming(0, { duration: 420 })));
    out.value = withDelay(T_RESULT, withTiming(1, { duration: 650, easing: Easing.in(Easing.cubic) }));

    let iv: ReturnType<typeof setInterval> | undefined;
    const timers = [
      setTimeout(() => vibrate.hit(), T_FLY),
      setTimeout(() => {
        const t0 = Date.now();
        iv = setInterval(() => {
          const p = Math.min(1, (Date.now() - t0) / COUNT_MS);
          setProgress(p);
          if (p >= 1 && iv) clearInterval(iv);
        }, 30);
      }, T_COUNT),
      setTimeout(() => {
        setResolved(true);
        onResult();
      }, T_RESULT),
      setTimeout(() => setTalk(true), T_TALK),
    ];
    return () => {
      timers.forEach(clearTimeout);
      if (iv) clearInterval(iv);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // gdje gubitnik odleti: tvoja karta gore Rikiju, Rikijeva dolje tebi, a kod neriješenog obje padnu u kasu
  const mineGoes = won === 'riki' || won === 'draw';
  const foeGoes = won === 'player' || won === 'draw';
  const flyTo = won === 'draw' ? winH * 0.6 : won === 'player' ? winH * 0.75 : -winH * 0.75;

  const anim = { fly, apart, shake, out };
  const geo = { winH, gap, flyTo, draw: won === 'draw' };
  const mineStyle = useCardStyle(-1, mineGoes, won === 'player', anim, geo);
  const foeStyle = useCardStyle(1, foeGoes, won === 'riki', anim, geo);
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value, transform: [{ scale: 0.4 + flash.value * 1.2 }] }));

  const badge = won === 'player' ? 'Osvojio si!' : won === 'riki' ? 'Riki dobija' : 'Neriješeno — karte idu u kasu';
  const vaskePose: Pose = won === 'player' ? 'vaske-slavi' : won === 'riki' ? 'vaske-tuzan' : 'vaske-iznenadjen';

  return (
    <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(220)} style={styles.root}>
      <Pressable style={styles.fill} onPress={() => talk && onNext()}>
        <View style={styles.stage}>
        <View style={styles.top}>
          <Animated.View entering={popIn(100)}>
            <Badge kind="traka" height={50}>{info.label}</Badge>
          </Animated.View>
        </View>

        <View style={[styles.arena, { height: h + 90 }]}>
          <Animated.View pointerEvents="none" style={[styles.flash, flashStyle]} />
          <Animated.View style={[styles.slot, { width: w }, mineStyle]}>
            <Side id={result.playerCard} w={w} h={h} />
            <Value value={result.playerValue} unit={info.unit} p={progress} />
          </Animated.View>
          <Animated.View style={[styles.slot, { width: w }, foeStyle]}>
            <Side id={result.rikiCard} w={w} h={h} />
            <Value value={result.rikiValue} unit={info.unit} p={progress} />
          </Animated.View>
        </View>

        <View style={styles.resultSlot}>
          {resolved && (
            won === 'player' ? (
              <WinBanner>{badge}</WinBanner>
            ) : (
              <Animated.View entering={popIn(0, 0.85, 320)} style={styles.result}>
                <Badge kind={won === 'riki' ? 'poraz' : 'nerijeseno'} height={50}>{badge}</Badge>
              </Animated.View>
            )
          )}
        </View>
        </View>

        <View style={styles.bottom}>
          {talk && (
            <>
              {!!fact && (
                <View style={styles.talkRow}>
                  <SpeakerBubble line={{ who: 'vaske', text: fact }} pose={vaskePose} size={100} lift={0.45} />
                </View>
              )}
              <Animated.View entering={FadeIn.delay(250).duration(250)}>
                <PlankButton label={nextLabel} shine onPress={onNext} />
              </Animated.View>
            </>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

type Anim = { fly: SharedValue<number>; apart: SharedValue<number>; shake: SharedValue<number>; out: SharedValue<number> };

// Kretanje jedne karte: doleti sa svoje strane (ti odozdo lijevo, Riki odozgo desno), sudari se na
// sredini, odskoči u svoj dio, a gubitnik na kraju odleti u pobjednikov špil (pobjednik stane na sredinu).
function useCardStyle(side: -1 | 1, goes: boolean, wins: boolean, a: Anim, g: { winH: number; gap: number; flyTo: number; draw: boolean }) {
  return useAnimatedStyle(() => {
    const startY = side < 0 ? g.winH * 0.55 : -g.winH * 0.55;
    const x = side * (20 + (g.gap - 20) * a.apart.value) + side * (1 - a.fly.value) * 80;
    const y = startY * (1 - a.fly.value);
    const o = goes ? a.out.value : 0;
    const winScale = wins ? 1 + Math.min(a.out.value * 3, 1) * 0.08 : 1;
    return {
      opacity: 1 - o * 0.9,
      transform: [
        { translateX: x + a.shake.value * side + (goes && !g.draw ? -side * o * g.gap : 0) - (wins ? side * g.gap * a.out.value : 0) },
        { translateY: y + o * g.flyTo },
        { rotate: `${side * (1 - a.fly.value) * 18 + (goes ? side * o * 40 : 0)}deg` },
        { scale: (1 + (1 - a.apart.value) * 0.06) * winScale * (1 - o * 0.5) },
      ],
    };
  });
}

// ime od više riječi (npr. Kopnena kornjača) ide u dva reda; slova se smanje samo ako je riječ preduga
function nameSize(name: string, w: number) {
  const longest = Math.max(...name.split(/\s+/).map((x) => x.length));
  return Math.max(9, Math.min(Math.round(w * 0.09), Math.floor((w * 0.78) / (longest * 0.68))));
}

function Side({ id, w, h }: { id: string; w: number; h: number }) {
  const c = CARDS[id];
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <View style={{ width: w, height: h }}>
        <Surface texture="parchmentFlat" style={[styles.cardBg, { left: w * 0.07, right: w * 0.07, top: h * 0.07, bottom: h * 0.07 }]} />
        <View style={{ position: 'absolute', top: h * 0.14, left: w * 0.13 }}>
          <Portret id={id} size={w * 0.74} radius={8} />
        </View>
        <Text style={[styles.cardName, { top: h * 0.14 + w * 0.74 + (c.ime.bs.includes(' ') ? 2 : 6), fontSize: nameSize(c.ime.bs, w), lineHeight: Math.round(nameSize(c.ime.bs, w) * 1.15) }]} numberOfLines={2}>
          {c.ime.bs.toUpperCase().replace(/\s+/, '\n')}
        </Text>
        <Image source={CARD_FRAME[c.rijetkost]} style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }} resizeMode="stretch" />
      </View>
    </View>
  );
}

function Value({ value, unit, p }: { value: number; unit: string; p: number }) {
  const shown = p >= 1 ? value : Math.round(value * p * 10) / 10;
  return <Badge kind="pilula" height={38}>{fmt(shown)} {unit}</Badge>;
}

// Pobjeda: baner uleti iz veće veličine i "lupi" na mjesto (bez springa), iza njega bljesne
// zlatni sjaj koji se širi i nestane, pa još jedan kratak puls da trenutak legne.
function WinBanner({ children }: { children: React.ReactNode }) {
  const land = useSharedValue(0);
  const burst = useSharedValue(0);
  const thump = useSharedValue(1);
  useEffect(() => {
    land.value = withTiming(1, { duration: 300, easing: Easing.in(Easing.quad) });
    burst.value = withDelay(260, withTiming(1, { duration: 700, easing: EASE_OUT }));
    thump.value = withDelay(300, withSequence(
      withTiming(0.94, { duration: 70, easing: EASE_OUT }),
      withTiming(1.06, { duration: 150, easing: EASE_OUT }),
      withTiming(1, { duration: 260, easing: Easing.inOut(Easing.cubic) }),
    ));
  }, [land, burst, thump]);
  const bannerStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, land.value * 2.5),
    transform: [{ scale: (1.8 - land.value * 0.8) * thump.value }],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: burst.value === 0 ? 0 : 0.85 * (1 - burst.value),
    transform: [{ scaleX: 0.9 + burst.value * 0.7 }, { scaleY: 0.9 + burst.value * 1.4 }],
  }));
  return (
    <View style={styles.result}>
      <Animated.View pointerEvents="none" style={[styles.winGlow, glowStyle]} />
      <Animated.View style={bannerStyle}>
        <Badge kind="pobjeda" height={58}>{children}</Badge>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  winGlow: {
    position: 'absolute', top: 0, bottom: 0, left: -10, right: -10, borderRadius: 999,
    backgroundColor: '#FFE38A', shadowColor: '#FFD34D', shadowOpacity: 1, shadowRadius: 24, elevation: 0,
  },
  root: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(12,6,0,0.9)' },
  fill: { flex: 1, paddingTop: 40, paddingBottom: 18, paddingHorizontal: 16, maxWidth: 520, width: '100%', alignSelf: 'center' },
  stage: { flex: 1, justifyContent: 'center' },
  top: { alignItems: 'center', minHeight: 40 },
  arena: { marginTop: 18, alignItems: 'center', justifyContent: 'center' },
  slot: { position: 'absolute', alignItems: 'center', gap: 8 },
  flash: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,236,190,0.85)' },
  cardBg: { position: 'absolute', borderRadius: 6 },
  cardName: { position: 'absolute', left: 6, right: 6, textAlign: 'center', fontFamily: fonts.displayBold, color: '#4A2A10' },
  resultSlot: { minHeight: 60, alignItems: 'center', justifyContent: 'center', marginTop: 34 },
  result: { alignItems: 'center', gap: 6 },
  bottom: { minHeight: 170, justifyContent: 'flex-end', gap: 10 },
  talkRow: { flexDirection: 'row', minHeight: 100, marginBottom: -6, paddingRight: 12 },
});
