// Novi nivo igrača: ekran se zatamni, 3D medalja padne vrteći se kao novčić i lupi na mjesto
// (varnice, meki sjaj), u njoj iskoči broj nivoa, padnu konfete. Ispod izađe daska sa nagradama,
// pa nagrade polete u pilule na vrhu i brojevi se odbroje naviše. Ako je na tom nivou nešto
// otključano (okvir profila, uslov za kapiju Mediterana), pokaže se na dasci. Na kraju dugme.

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Image, Pressable, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, withDelay, withSequence, Easing,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './AppText';
import { fonts, colors } from '../theme';
import { enter, popIn, EASE_OUT, EASE_IN_OUT, DUR } from '../theme/motion';
import { Plank, PlankButton, PLANK, plankText } from './Plank';
import { Surface } from './Surface';
import { BadgeFrame } from './Badge';
import { AvatarFrame } from './AvatarFrame';
import { Confetti } from './Confetti';
import { Canvas } from './three/Canvas3D';
import { MedalScene, MEDAL_SIZE } from './three/MedalScene';
import { ICON } from './ui';
import { vibrate } from '../state/settings';
import { useGame, type LevelUp } from '../state/game';
import { FISH_MAX } from '../engine/economy';
import { GATE_LEVEL } from '../engine/levels';
import { FRAMES } from '../game/profile';

const SCENE_H = 300;
const CAM_Z = 5.2;
const VIEW_H = 2 * CAM_Z * Math.tan((36 / 2) * (Math.PI / 180)); // vidljiva visina scene u jedinicama
const MEDAL_PX = (MEDAL_SIZE / VIEW_H) * SCENE_H; // medalja na ekranu, u pikselima

const FLY_MS = 620;
const FLY_GAP = 260;

type NodeRef = React.ComponentRef<typeof View>;
type Res = 'ribica' | 'skoljka' | 'biser';
const RES_ICON: Record<Res, number> = { ribica: ICON.ribica, skoljka: ICON.skoljka, biser: ICON.biser };

export function LevelUpOverlay({ up, onDone }: { up: NonNullable<LevelUp>; onDone: () => void }) {
  const insets = useSafeAreaInsets();
  const shellsNow = useGame((s) => s.shells);
  const pearlsNow = useGame((s) => s.pearls);
  const avatar = useGame((s) => s.avatar) ?? 'vidra';
  const rewards: { res: Res; n: number }[] = [
    { res: 'skoljka', n: up.shells },
    ...(up.pearls ? [{ res: 'biser' as Res, n: up.pearls }] : []),
    { res: 'ribica', n: 0 },
  ];
  const unlockedFrames = FRAMES.filter((f) => f.level === up.level);
  const gate = up.level === GATE_LEVEL;

  const [landed, setLanded] = useState(false);
  const [flights, setFlights] = useState<Flight[]>([]);
  const [shown, setShown] = useState({ skoljka: Math.max(0, shellsNow - up.shells), biser: Math.max(0, pearlsNow - up.pearls) });
  const [hit, setHit] = useState<Record<Res, number>>({ ribica: 0, skoljka: 0, biser: 0 });
  const [doneFlying, setDoneFlying] = useState(false);

  const dim = useSharedValue(0);
  const num = useSharedValue(0);
  const panel = useSharedValue(0);
  const top = useSharedValue(0);

  const tokenRefs = useRef<Partial<Record<Res, NodeRef | null>>>({});
  const pillRefs = useRef<Partial<Record<Res, NodeRef | null>>>({});
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const raf = useRef(0);
  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    cancelAnimationFrame(raf.current);
  }, []);

  useEffect(() => {
    dim.value = withTiming(1, { duration: 260 });
    top.value = withDelay(300, withTiming(1, enter()));
  }, [dim, top]);

  // brojevi u pilulama se odbroje do novog stanja (ease-out)
  const countUp = (res: Res, from: number, to: number) => {
    if (res === 'ribica') return;
    const t0 = Date.now();
    const step = () => {
      const k = Math.min(1, (Date.now() - t0) / 650);
      const e = 1 - Math.pow(1 - k, 3);
      setShown((s) => ({ ...s, [res]: Math.round(from + (to - from) * e) }));
      if (k < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  };

  const measure = (v: NodeRef | null | undefined) =>
    new Promise<{ x: number; y: number } | null>((res) => {
      if (!v) return res(null);
      v.measureInWindow((x: number, y: number, w: number, h: number) => res({ x: x + w / 2, y: y + h / 2 }));
    });

  const onLanded = () => {
    setLanded(true);
    vibrate.success();
    num.value = withTiming(1, enter(DUR.slow));
    panel.value = withDelay(350, withTiming(1, { duration: 380, easing: EASE_OUT }));
    // nagrade polete kad daska stane
    timers.current.push(
      setTimeout(async () => {
        const list: Flight[] = [];
        for (let i = 0; i < rewards.length; i++) {
          const r = rewards[i];
          const from = await measure(tokenRefs.current[r.res]);
          const to = await measure(pillRefs.current[r.res]);
          if (from && to) list.push({ key: `${r.res}`, icon: RES_ICON[r.res], from, to, delay: i * FLY_GAP });
          timers.current.push(
            setTimeout(() => {
              vibrate.tap();
              setHit((h) => ({ ...h, [r.res]: h[r.res] + 1 }));
              if (r.res === 'skoljka') countUp('skoljka', Math.max(0, shellsNow - up.shells), shellsNow);
              if (r.res === 'biser') countUp('biser', Math.max(0, pearlsNow - up.pearls), pearlsNow);
            }, i * FLY_GAP + FLY_MS),
          );
        }
        setFlights(list);
        timers.current.push(setTimeout(() => setDoneFlying(true), (rewards.length - 1) * FLY_GAP + FLY_MS + 350));
      }, 1250),
    );
  };

  const dimStyle = useAnimatedStyle(() => ({ opacity: dim.value }));
  const numStyle = useAnimatedStyle(() => ({ opacity: num.value > 0.02 ? 1 : 0, transform: [{ scale: 0.4 + num.value * 0.6 }] }));
  const panelStyle = useAnimatedStyle(() => ({ opacity: panel.value, transform: [{ translateY: (1 - panel.value) * 40 }] }));
  const topStyle = useAnimatedStyle(() => ({ opacity: top.value, transform: [{ translateY: (1 - top.value) * -20 }] }));

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.dim, dimStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => {}} />
      </Animated.View>

      {/* pilule na vrhu: ovdje stižu nagrade */}
      <Animated.View style={[styles.pills, { top: insets.top + 10 }, topStyle]} pointerEvents="none">
        <Pill res="ribica" hit={hit.ribica} refCb={(v) => (pillRefs.current.ribica = v)} text={`${FISH_MAX}/${FISH_MAX}`} />
        <Pill res="skoljka" hit={hit.skoljka} refCb={(v) => (pillRefs.current.skoljka = v)} text={`${shown.skoljka}`} />
        <Pill res="biser" hit={hit.biser} refCb={(v) => (pillRefs.current.biser = v)} text={`${shown.biser}`} />
      </Animated.View>

      <View style={styles.center} pointerEvents="box-none">
        <View style={{ height: SCENE_H, alignSelf: 'stretch' }}>
          <Canvas flat camera={{ position: [0, 0, CAM_Z], fov: 36 }}>
            <Suspense fallback={null}>
              <MedalScene onLanded={onLanded} />
            </Suspense>
          </Canvas>
          {/* broj i natpis preko medalje (3D nema tekst) */}
          <View style={styles.overMedal} pointerEvents="none">
            <Animated.View style={[styles.numWrap, numStyle]}>
              <Text style={styles.num}>{up.level}</Text>
            </Animated.View>
            {landed && (
              <Animated.View entering={popIn(120, 0.8)} style={styles.ribbon}>
                <Text style={styles.ribbonText}>NOVI NIVO!</Text>
              </Animated.View>
            )}
          </View>
        </View>

        <Animated.View style={[styles.panelWrap, panelStyle]}>
          <Plank radius={20}>
            <View style={styles.panelPad}>
              <Surface texture="parchmentGlow" style={styles.sheet}>
                <Text style={styles.title}>Bravo, istraživaču!</Text>
                <View style={styles.rewards}>
                  {rewards.map((r) => (
                    <View key={r.res} ref={(v) => { tokenRefs.current[r.res] = v; }} collapsable={false}>
                      <Plank radius={14}>
                        <View style={styles.reward}>
                          <Image source={RES_ICON[r.res]} style={styles.rewardIcon} />
                          <Text style={[styles.rewardText, plankText]}>{r.res === 'ribica' ? 'pune' : `+${r.n}`}</Text>
                        </View>
                      </Plank>
                    </View>
                  ))}
                </View>
                {(unlockedFrames.length > 0 || gate) && (
                  <View style={styles.unlocks}>
                    <Text style={styles.unlockTitle}>Otključano</Text>
                    <View style={styles.unlockRow}>
                      {unlockedFrames.map((f, i) => (
                        <Animated.View key={f.id} entering={popIn(1700 + i * 200, 0.6, 320)} style={styles.unlockTile}>
                          <AvatarFrame avatar={avatar} frame={f.id} size={84} style={styles.unlockFrame} />
                          <Text style={styles.unlockLabel}>Okvir {f.name}</Text>
                        </Animated.View>
                      ))}
                      {gate && (
                        <Animated.View entering={popIn(1700 + unlockedFrames.length * 200, 0.6, 320)} style={styles.unlockTile}>
                          <Plank radius={30}>
                            <View style={styles.unlockIn}>
                              <Image source={ICON.lokot} style={styles.unlockIcon} />
                            </View>
                          </Plank>
                          {/* uslov za kapiju ispunjen: zelena kvačica preko lokota */}
                          <View style={styles.check}>
                            <Ionicons name="checkmark" size={16} color="#fff" />
                          </View>
                          <Text style={styles.unlockLabel}>Kapija Mediteran</Text>
                        </Animated.View>
                      )}
                    </View>
                  </View>
                )}
              </Surface>
            </View>
          </Plank>
          <View style={styles.btnSlot}>
            {doneFlying && (
              <Animated.View entering={popIn(0, 0.8)}>
                <PlankButton label="Super!" onPress={onDone} shine style={styles.btn} />
              </Animated.View>
            )}
          </View>
        </Animated.View>
      </View>

      {flights.map((f) => (
        <FlyIcon key={f.key} f={f} />
      ))}
      {landed && <Confetti burstKey={up.level} count={40} />}
    </View>
  );
}

function Pill({ res, text, hit, refCb }: { res: Res; text: string; hit: number; refCb: (v: NodeRef | null) => void }) {
  const s = useSharedValue(1);
  useEffect(() => {
    if (!hit) return;
    s.value = withSequence(
      withTiming(1.18, { duration: 120, easing: EASE_OUT }),
      withTiming(1, { duration: 260, easing: EASE_IN_OUT }),
    );
  }, [hit, s]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Animated.View style={[styles.pillHit, style]} ref={refCb} collapsable={false}>
      <BadgeFrame style={styles.pill}>
        <Image source={RES_ICON[res]} style={styles.pillIcon} />
        <Text style={styles.pillVal}>{text}</Text>
      </BadgeFrame>
    </Animated.View>
  );
}

type Flight = { key: string; icon: number; from: { x: number; y: number }; to: { x: number; y: number }; delay: number };

// ikonica nagrade leti u luku od daske do pilule i smanji se kad stigne
function FlyIcon({ f }: { f: Flight }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(f.delay, withTiming(1, { duration: FLY_MS, easing: Easing.inOut(Easing.quad) }));
  }, [f.delay, p]);
  const { width } = useWindowDimensions();
  const side = f.from.x < width / 2 ? -1 : 1;
  const style = useAnimatedStyle(() => {
    const k = p.value;
    const x = f.from.x + (f.to.x - f.from.x) * k + Math.sin(k * Math.PI) * 50 * side;
    const y = f.from.y + (f.to.y - f.from.y) * k;
    return {
      opacity: k === 0 || k === 1 ? 0 : 1,
      transform: [{ translateX: x - 22 }, { translateY: y - 22 }, { scale: 1.25 - 0.55 * k }],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.fly, style]}>
      <Image source={f.icon} style={styles.flyImg} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dim: { backgroundColor: 'rgba(20,10,0,0.76)' },
  pills: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 8, paddingHorizontal: 12 },
  pillHit: { minWidth: 92 },
  pill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, height: 40, paddingHorizontal: 10 },
  pillIcon: { width: 24, height: 24, resizeMode: 'contain' },
  pillVal: { fontFamily: fonts.bodyBlack, fontSize: 15, color: colors.ink },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  overMedal: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  // sredina lica medalje je malo iznad sredine slike (0.44 visine)
  numWrap: { position: 'absolute', top: SCENE_H / 2 - MEDAL_PX * 0.06 - MEDAL_PX * 0.17, height: MEDAL_PX * 0.34, alignItems: 'center', justifyContent: 'center' },
  num: {
    fontFamily: fonts.displayBold,
    fontSize: MEDAL_PX * 0.25,
    color: PLANK.edge,
  },
  ribbon: { position: 'absolute', top: SCENE_H / 2 + MEDAL_PX * 0.27 - 14, height: 28, alignItems: 'center', justifyContent: 'center' },
  ribbonText: { fontFamily: fonts.displayBold, fontSize: 18, letterSpacing: 0.6, ...plankText },
  panelWrap: { width: '100%', maxWidth: 340, marginTop: 0, gap: 12 },
  panelPad: { padding: PLANK.inset },
  sheet: { borderRadius: 14, paddingVertical: 14, paddingHorizontal: 12, alignItems: 'center', gap: 10 },
  title: { fontFamily: fonts.displayBold, fontSize: 20, color: PLANK.edge },
  rewards: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 5, paddingHorizontal: 10 },
  rewardIcon: { width: 26, height: 26, resizeMode: 'contain' },
  rewardText: { fontFamily: fonts.displayBold, fontSize: 17 },
  unlocks: { alignItems: 'center', gap: 6, marginTop: 2 },
  unlockTitle: { fontFamily: fonts.displayBold, fontSize: 16, color: PLANK.edge },
  unlockRow: { flexDirection: 'row', gap: 16, justifyContent: 'center' },
  unlockTile: { alignItems: 'center', gap: 4, width: 96 },
  // okvir je veći od pločice kapije zbog ukrasa; negativna margina ih poravna
  unlockFrame: { margin: -12 },
  unlockIn: { width: 60, height: 60, alignItems: 'center', justifyContent: 'center' },
  unlockIcon: { width: 34, height: 34, resizeMode: 'contain' },
  check: { position: 'absolute', top: 0, right: 14, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.leafDark, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  unlockLabel: { fontFamily: fonts.bodyBlack, fontSize: 12, color: PLANK.edge, textAlign: 'center' },
  btnSlot: { minHeight: 56 },
  btn: { alignSelf: 'stretch' },
  fly: { position: 'absolute', left: 0, top: 0, width: 44, height: 44 },
  flyImg: { width: 44, height: 44, resizeMode: 'contain' },
});
