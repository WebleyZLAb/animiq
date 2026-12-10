// Uvodni video "Veliki Atlas prirode": 6 kratkih klipova (Sofija je narator) sa titlovima u igri.
// Pušta se svaki put poslije loadera; "Preskoči" se pojavi poslije 3 s.
// Na sceni su uvijek dva klipa: trenutni (gore) i sljedeći (ispod, već učitan i zaustavljen).
// Kad trenutni završi, sljedeći krene, a trenutni se odtopi — bez crnog ekrana između scena.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { Text } from '../components/AppText';
import { useVideoPlayer, VideoView } from 'expo-video';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, FadeIn } from 'react-native-reanimated';
import { fonts } from '../theme';
import { Plank, plankText } from '../components/Plank';

const CLIPS = [
  require('../../assets/intro/scena1.mp4'),
  require('../../assets/intro/scena2.mp4'),
  require('../../assets/intro/scena3.mp4'),
  require('../../assets/intro/scena4.mp4'),
  require('../../assets/intro/scena5.mp4'),
  require('../../assets/intro/scena6.mp4'),
];

// Titlovi po sceni: [od koje sekunde, tekst]. Svaki klip traje 6 s.
const SUBS: [number, string][][] = [
  [[0, 'Jednom davno postojao je Veliki Atlas prirode…']],
  [[0, 'Na svakoj njegovoj stranici živjela je po jedna životinja.']],
  [[0, 'Dok je Atlas bio cijeli, priroda je bila živa i šarena.']],
  [
    [0, 'Ali jedne noći, neko je htio Atlas samo za sebe…'],
    [3, '…i stranice su se razletjele na sve strane.'],
  ],
  [[0, 'Bez svojih stranica, priroda je počela da blijedi.']],
  [
    [0, 'Vaske kreće da vrati sve stranice.'],
    [3, 'Hoćeš li mu pomoći?'],
  ],
];

const SKIP_AFTER_MS = 3000;
const FADE_MS = 450;
const END_FADE_MS = 1000;
const END_HOLD_MS = 250;
const WATCHDOG_MS = 10000; // ako klip ne javi kraj (npr. web bez autoplaya), ide se dalje

function Clip({ index, playing, leaving, onEnd }: { index: number; playing: boolean; leaving: boolean; onEnd: (i: number) => void }) {
  const player = useVideoPlayer(CLIPS[index], (p) => {
    p.muted = true; // zvuk iz klipova se ne koristi
    p.loop = false;
  });
  const opacity = useSharedValue(1);

  // play tek kad je pogled montiran (na webu play prije toga nema efekta)
  useEffect(() => {
    if (playing) player.play();
  }, [playing, player]);

  useEffect(() => {
    const sub = player.addListener('playToEnd', () => onEnd(index));
    return () => sub.remove();
  }, [player, index, onEnd]);

  useEffect(() => {
    if (leaving) opacity.set(withTiming(0, { duration: FADE_MS }));
  }, [leaving, opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      {/* textureView: na Androidu se SurfaceView crta mimo redoslijeda slojeva, pa je sljedeći (pauzirani)
          klip bio preko trenutnog — slika je stajala, a titlovi kasnili jednu scenu. */}
      <VideoView player={player} style={styles.video} contentFit="cover" nativeControls={false} playsInline surfaceType="textureView" />
    </Animated.View>
  );
}

// Jedan red titla: kad se tekst promijeni, stari se prvo odtopi, pa se tek onda pojavi novi
// (nikad dva reda u isto vrijeme, bez preklapanja i treptanja).
const SUB_OUT_MS = 180;
const SUB_IN_MS = 300;
function Subtitle({ text }: { text: string }) {
  const [shownText, setShownText] = useState(text);
  const opacity = useSharedValue(0);
  useEffect(() => {
    if (text === shownText) {
      opacity.set(withTiming(1, { duration: SUB_IN_MS }));
      return;
    }
    opacity.set(withTiming(0, { duration: SUB_OUT_MS }));
    const t = setTimeout(() => setShownText(text), SUB_OUT_MS);
    return () => clearTimeout(t);
  }, [text, shownText, opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View style={style}>
      <Text style={styles.sub}>{shownText}</Text>
    </Animated.View>
  );
}

export function IntroScreen({ onDone }: { onDone: () => void }) {
  const insets = useSafeAreaInsets();
  const [scene, setScene] = useState(0);
  const [leaving, setLeaving] = useState(false); // trenutni se odtapa, sljedeći već svira
  const [subAt, setSubAt] = useState({ scene: 0, line: 0 }); // koji red titla scene se vidi
  const [canSkip, setCanSkip] = useState(false);
  const busy = useRef(false);
  const finished = useRef(false);
  const black = useSharedValue(1); // crni zastor za ulaz i izlaz

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    // kraj: polako skroz do crne, kratko zadrži crno, pa početna (ona ulazi iz crnog)
    black.set(withTiming(1, { duration: END_FADE_MS }));
    setTimeout(onDone, END_FADE_MS + END_HOLD_MS);
  }, [black, onDone]);

  const advance = useCallback(
    (from: number) => {
      if (finished.current || busy.current || from !== scene) return;
      if (from >= CLIPS.length - 1) return finish();
      busy.current = true;
      setLeaving(true);
      setTimeout(() => {
        setScene(from + 1);
        setLeaving(false);
        busy.current = false;
      }, FADE_MS);
    },
    [scene, finish],
  );

  useEffect(() => {
    black.set(withTiming(0, { duration: FADE_MS }));
    const t = setTimeout(() => setCanSkip(true), SKIP_AFTER_MS);
    return () => clearTimeout(t);
  }, [black]);

  // titlovi prate scenu koja se vidi (pri pretapanju već sljedeću) + rezervni prelaz
  const shown = leaving ? Math.min(scene + 1, CLIPS.length - 1) : scene;
  const sub = subAt.scene === shown ? subAt.line : 0;
  useEffect(() => {
    const timers = SUBS[shown].slice(1).map(([at], k) => setTimeout(() => setSubAt({ scene: shown, line: k + 1 }), at * 1000));
    return () => timers.forEach(clearTimeout);
  }, [shown]);
  useEffect(() => {
    const watchdog = setTimeout(() => advance(scene), WATCHDOG_MS);
    return () => clearTimeout(watchdog);
  }, [scene, advance]);

  const blackStyle = useAnimatedStyle(() => ({ opacity: black.value }));
  const text = SUBS[shown][Math.min(sub, SUBS[shown].length - 1)][1];
  const next = scene + 1 < CLIPS.length ? scene + 1 : null;

  return (
    <View style={styles.root}>
      {/* sljedeći ispod, trenutni preko njega; key = broj scene, pa plejer preživi prelaz */}
      {next !== null && <Clip key={next} index={next} playing={leaving} leaving={false} onEnd={advance} />}
      <Clip key={scene} index={scene} playing leaving={leaving} onEnd={advance} />

      <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.55)']} style={styles.shade} pointerEvents="none" />

      <View style={[styles.subWrap, { paddingBottom: insets.bottom + 48 }]} pointerEvents="none">
        <Subtitle text={text} />
      </View>

      <Animated.View style={[StyleSheet.absoluteFill, styles.black, blackStyle]} pointerEvents="none" />

      {canSkip && (
        <Animated.View entering={FadeIn.duration(300)} style={[styles.skip, { top: insets.top + 10 }]}>
          <Pressable onPress={finish} accessibilityLabel="Preskoči uvod" hitSlop={10}>
            <Plank radius={12} style={styles.noShadow}>
              <Text style={styles.skipText}>Preskoči</Text>
            </Plank>
          </Pressable>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000', overflow: 'hidden' },
  // širina i visina eksplicitno: na webu <video> sa samo inset:0 ostane u svojoj prirodnoj veličini
  video: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '38%' },
  subWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 28, alignItems: 'center' },
  sub: {
    fontFamily: fonts.displayBold,
    fontSize: 24,
    lineHeight: 31,
    color: '#FFF3DC',
    textAlign: 'center',
    maxWidth: 460,
    textShadowColor: 'rgba(40,20,5,0.95)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  black: { backgroundColor: '#000' },
  skip: { position: 'absolute', right: 14 },
  noShadow: { shadowOpacity: 0, elevation: 0 },
  skipText: { fontFamily: fonts.bodyBlack, fontSize: 14, paddingHorizontal: 14, paddingVertical: 8, ...plankText },
});
