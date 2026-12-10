// Mapa Balkana po konceptu (concept-art/mapa-balkan-v1.png): jedna mapa koja se skrola odozdo
// nagore — rijeka (Ep. 1) → planina (Ep. 2) → šuma zamki (Ep. 3) → brana (šef). Zaključani dio je
// u magli. Tap na čvor otvara karticu nivoa sa dugmetom IGRAJ. Kapija i Zlatna stranica su na vrhu.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, Pressable, ScrollView, Image, ImageBackground, useWindowDimensions } from 'react-native';
import { Text } from '../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withSequence, withTiming, withDelay, Easing } from 'react-native-reanimated';
import { colors, fonts } from '../theme';
import { enter, EASE_OUT, DUR } from '../theme/motion';
import { vibrate } from '../state/settings';
import { cloudsReady } from '../components/CloudTransition';
import {
  EPISODES,
  BOSS,
  BOSS_CHEST_ID,
  STARRED_LEVELS,
  GATE_LEVEL,
  isUnlocked,
  episodeOpen,
  bossOpen,
  type EpisodeDef,
  type LevelDef,
  type LevelType,
} from '../engine/levels';
import { COMIC, LEVEL_INTRO } from '../game/script';
import { withIcons } from '../components/IconText';
import { CARDS, HABITAT_PHASES } from '../game/display';
import { ChunkyButton } from '../components/ChunkyButton';
import { Surface } from '../components/Surface';
import { PlankCard, Plank, PlankButton, PLANK, plankText } from '../components/Plank';
import { Ionicons } from '@expo/vector-icons';
import { MapHud } from '../components/TopHud';
import { Lik, type Pose } from '../components/Lik';
import { ICON, ICON_EXTRA, MAP_BG, type IconName } from '../components/ui';
import { ComicScreen } from './ComicScreen';
import { SpeakerBubble } from '../components/SpeakerBubble';
import { Badge, BadgeFrame } from '../components/Badge';
import { HelpSheet, type HelpItem } from '../components/HelpSheet';
import { BossIntro } from '../components/BossIntro';
import { useGame, GOLDEN_PAGE_ID, GOLDEN_PAGE_PEARLS } from '../state/game';
import { levelFromXp, xpForNext } from '../engine/economy';
import { phaseComplete } from '../engine/habitat';

const MEDALJA = require('../../assets/ui/nivo-medalja.webp');


const xpToLevel = (xp: number, target: number) => {
  let need = 0;
  for (let l = 1; l < target; l++) need += xpForNext(l);
  return Math.max(0, need - xp);
};

// Polja mape: nacrtane ikone (duel, upoznaj, izazov) ili lik koji vodi taj nivo (kviz, varka, šef).
const ICON_IMG: Partial<Record<LevelType, IconName>> = { duel: 'duel', upoznaj: 'upoznaj', izazov: 'izazov' };
const ICON_LIK: Partial<Record<LevelType, Pose>> = { kviz: 'sofija-objasnjava', varka: 'riki-laze', sef: 'riki-ruke' };

function levelTitle(l: LevelDef): string {
  switch (l.type) {
    case 'upoznaj':
      return `Upoznaj: ${CARDS[l.animal].ime.bs}`;
    case 'duel':
      return 'Duel sa Rikijem';
    case 'kviz':
      return 'Sovin kviz';
    case 'varka':
      return 'Rikijeva varka';
    case 'izazov':
      return l.goal === '3-zaredom' ? 'Izazov: 3 zaredom' : 'Izazov: Mali su jaki';
    case 'sef':
      return 'Šef: Brana-matik 3000';
  }
}

/** Prva epizoda čija škrinja nije otvorena (3 = šef). */
function currentTab(chests: readonly string[]): number {
  const i = EPISODES.findIndex((e) => !chests.includes(e.id));
  return i === -1 ? EPISODES.length : i;
}

type Node =
  | { kind: 'level'; key: string; seg: number; x: number; y: number; level: LevelDef; ep: EpisodeDef | null; unlocked: boolean; done: boolean; stars: number }
  | { kind: 'chest'; key: string; seg: number; x: number; y: number; ep: EpisodeDef | null; ready: boolean; opened: boolean; unlocked: boolean };

const MIN_GAP = 0.25;

/** Položaji čvorova: segment 0 = Ep. 1 (dno mape) … 3 = šef (vrh). x, y su udjeli segmenta. */
function buildNodes(levels: Record<string, number>, chests: string[]): Node[] {
  const out: Node[] = [];
  EPISODES.forEach((ep, s) => {
    const open = episodeOpen(s, chests);
    const n = ep.levels.length + 1;
    const allDone = ep.levels.every((l) => l.id in levels);
    // Oba kraja segmenta (do ~0.17 od spoja) ostaju slobodna: na spoju stoji natpis epizode, pa ni
    // zvjezdice ispod donjeg polja ne smiju da dođu do njega. Susjedna polja moraju biti bar
    // MIN_GAP daleko (u širinama mape; segment je visok 1.5 širine), inače se polje gurne u stranu.
    let px = -1;
    let py = -1;
    for (let j = 0; j < n; j++) {
      const y = 0.83 - (j * 0.66) / (n - 1);
      let x = 0.5 + 0.27 * Math.sin(j * 1.15 + s * 1.7);
      if (j > 0) {
        const dy = (py - y) * 1.5;
        const needDx = Math.sqrt(Math.max(0, MIN_GAP * MIN_GAP - dy * dy));
        if (Math.abs(x - px) < needDx) {
          const right = px + needDx;
          const left = px - needDx;
          x = right <= 0.86 && (x >= px || left < 0.14) ? right : Math.max(0.14, left);
        }
      }
      px = x;
      py = y;
      if (j < ep.levels.length) {
        const l = ep.levels[j];
        out.push({ kind: 'level', key: l.id, seg: s, x, y, level: l, ep, unlocked: open && isUnlocked(ep, j, levels), done: l.id in levels, stars: levels[l.id] ?? 0 });
      } else {
        out.push({ kind: 'chest', key: `chest-${ep.id}`, seg: s, x, y, ep, ready: allDone && !chests.includes(ep.id), opened: chests.includes(ep.id), unlocked: allDone });
      }
    }
  });
  const bOpen = bossOpen(chests);
  const won = BOSS.id in levels;
  out.push({ kind: 'level', key: BOSS.id, seg: 3, x: 0.5, y: 0.58, level: BOSS, ep: null, unlocked: bOpen, done: won, stars: levels[BOSS.id] ?? 0 });
  return out;
}

export function AdventureScreen({
  onBack,
  onPlay,
  onChest,
  onBossChest,
  message,
  justDone,
  onJustDoneSeen,
  justOpened,
  onJustOpenedSeen,
}: {
  onBack: () => void;
  onPlay: (level: LevelDef) => void;
  onChest: (ep: EpisodeDef) => void;
  onBossChest: () => void;
  message?: string;
  /** nivo koji je upravo pređen: njegove zvjezdice / pečat se animiraju pri dolasku na mapu */
  justDone?: string | null;
  onJustDoneSeen?: () => void;
  /** segment (1-3) koji je upravo otvoren škrinjom: magla se nad njim digne, a kamera pređe na njega */
  justOpened?: number | null;
  onJustOpenedSeen?: () => void;
}) {
  const [fresh] = useState(justDone ?? null);
  const [reveal] = useState(justOpened ?? null);
  const fogLift = useSharedValue(0);
  const fogLiftStyle = useAnimatedStyle(() => ({
    opacity: 1 - fogLift.value,
    transform: [{ translateY: -fogLift.value * 120 }, { scaleX: 1 + fogLift.value * 0.15 }],
  }));
  useEffect(() => {
    if (justDone) onJustDoneSeen?.();
    if (justOpened != null) onJustOpenedSeen?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const levels = useGame((s) => s.levels);
  const chests = useGame((s) => s.chestsOpened);
  const boss = useGame((s) => s.boss);
  const xp = useGame((s) => s.xp);
  const habitat = useGame((s) => s.habitat);
  const claimGolden = useGame((s) => s.claimGoldenPage);
  const [tab] = useState(() => currentTab(chests));
  const seenComics = useGame((s) => s.seenComics) ?? [];
  const markComicSeen = useGame((s) => s.markComicSeen);
  const [replay, setReplay] = useState(false);
  const [goldenMsg, setGoldenMsg] = useState('');
  const [help, setHelp] = useState(false);
  // Rikijev ulazak (jednom): kad je šef sljedeći, a magla se već digla
  const [bossIntroReady, setBossIntroReady] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const { width: winW, height: winH } = useWindowDimensions();
  const W = Math.min(winW, 520);
  const segH = W * 1.5;
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scrollY = useRef(0);

  // Glatko klizanje kamere (ease-in-out), sporije i mekše od ugrađenog scrollTo animated.
  const glideRaf = useRef(0);
  const glide = (to: number, ms: number) => {
    cancelAnimationFrame(glideRaf.current);
    const from = scrollY.current;
    const t0 = Date.now();
    const step = () => {
      const k = Math.min(1, (Date.now() - t0) / ms);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      scroll.current?.scrollTo({ y: from + (to - from) * e, animated: false });
      if (k < 1) glideRaf.current = requestAnimationFrame(step);
    };
    glideRaf.current = requestAnimationFrame(step);
  };
  useEffect(() => () => cancelAnimationFrame(glideRaf.current), []);

  const nodes = useMemo(() => buildNodes(levels, chests), [levels, chests]);
  const current = nodes.find((n) => (n.kind === 'level' ? n.unlocked && !n.done : n.ready)) ?? nodes[nodes.length - 1];
  // segment s je na vrhu kad je s = 3; apsolutni y u sadržaju mape:
  // Zaglavlje (HUD + napredak) lebdi iznad mape; mapa ide od samog vrha ekrana.
  const insets = useSafeAreaInsets();
  const [headerH, setHeaderH] = useState(0);
  // Blok iznad mape (kapija, zlatna stranica) leži na gornjem segmentu; mapa počinje ispod njega.
  // visina sadržaja bloka (bez razmaka za zaglavlje); ukupna visina se računa, jer se zaglavlje
  // izmjeri kasnije, a onLayout spoljnog bloka se na webu ne javi ponovo kad mu naraste padding
  const [extrasInner, setExtrasInner] = useState(0);
  const extrasH = extrasInner && headerH ? headerH + 12 + extrasInner + 12 : 0;
  const absY = (n: { seg: number; y: number }) => extrasH + (3 - n.seg) * segH + n.y * segH;

  const isBossTab = tab === EPISODES.length;
  const ep = EPISODES[tab];
  const comicId = isBossTab ? 'sef' : ep.id;
  const tabOpen = isBossTab ? bossOpen(chests) : episodeOpen(tab, chests);
  const started = isBossTab ? BOSS.id in levels || !!boss : ep.levels.some((l) => l.id in levels);
  // Uvod samo prvi put (i ne za epizodu koja je već započeta); ponovo preko dugmeta 📖 Priča.
  const showComic = tabOpen && (replay || (!started && !seenComics.includes(comicId)));

  useEffect(() => {
    if (showComic || !extrasH) return;
    const y = absY(current) - winH * 0.45;
    const prevChest = reveal != null ? nodes.find((n) => n.kind === 'chest' && n.seg === reveal - 1) : undefined;
    if (prevChest && fogLift.value === 0 && reveal === 3) {
      // šef: kreni od otvorene škrinje; magla se diže, a kameru do vrha vodi Rikijev ulazak (ispod)
      const timers = [
        setTimeout(() => {
          scroll.current?.scrollTo({ y: Math.max(0, absY(prevChest) - winH * 0.6), animated: false });
          cloudsReady();
        }, 30),
        setTimeout(() => {
          fogLift.value = withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.cubic) });
        }, 600),
      ];
      return () => timers.forEach(clearTimeout);
    }
    if (prevChest && fogLift.value === 0) {
      // nova epizoda: kreni od otvorene škrinje, pa kamera polako gore dok se magla diže
      const timers = [
        setTimeout(() => {
          scroll.current?.scrollTo({ y: Math.max(0, absY(prevChest) - winH * 0.6), animated: false });
          cloudsReady();
        }, 30),
        setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, y), animated: true }), 700),
        setTimeout(() => {
          fogLift.value = withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.cubic) });
        }, 900),
      ];
      return () => timers.forEach(clearTimeout);
    }
    const doneNode = fresh ? nodes.find((n) => n.key === fresh) : undefined;
    if (doneNode && doneNode !== current) {
      // upravo pređen nivo: kamera prvo stoji na njemu dok uđu zvjezdice, pa klizi do novog nivoa,
      // koji se otključa tek kad kamera stigne (UNLOCK_AT)
      const from = Math.max(0, absY(doneNode) - winH * 0.5);
      const timers = [
        setTimeout(() => {
          scroll.current?.scrollTo({ y: from, animated: false });
          scrollY.current = from;
          cloudsReady();
        }, 30),
        setTimeout(() => glide(Math.max(0, y), GLIDE_MS), UNLOCK_AT - GLIDE_MS),
      ];
      return () => timers.forEach(clearTimeout);
    }
    const t = setTimeout(() => {
      scroll.current?.scrollTo({ y: Math.max(0, y), animated: false });
      cloudsReady();
    }, 30);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showComic, extrasH, segH]);

  const bossIntro = !showComic && !!extrasH && current.key === BOSS.id && !seenComics.includes(BOSS_INTRO_ID);
  useEffect(() => {
    if (!bossIntro) return;
    const t = setTimeout(() => setBossIntroReady(true), 350);
    return () => clearTimeout(t);
  }, [bossIntro]);

  // Dok Riki stoji preko zatamnjenja, kamera se polako digne od trenutnog mjesta do samog vrha mape,
  // pa kad se Riki skloni vidi se cijela slika (Mediteran, Zlatna stranica, šef).
  const cameraUp = bossIntro && bossIntroReady;
  useEffect(() => {
    if (!cameraUp) return;
    let raf = 0;
    const t = setTimeout(() => {
      const from = scrollY.current;
      const t0 = Date.now();
      const step = () => {
        const k = Math.min(1, (Date.now() - t0) / CAMERA_UP_MS);
        const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        scroll.current?.scrollTo({ y: from * (1 - e), animated: false });
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, 300);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf);
    };
  }, [cameraUp]);

  // Zlatna škrinja šefa nije polje na mapi: otvori se sama čim se poslije pobjede dođe na mapu.
  const bossChestDue = !showComic && BOSS.id in levels && !chests.includes(BOSS_CHEST_ID);
  useEffect(() => {
    if (!bossChestDue) return;
    const t = setTimeout(onBossChest, 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bossChestDue]);

  if (showComic) {
    return (
      <ComicScreen
        title={isBossTab ? 'Šef Balkana — Brana-matik 3000' : `Epizoda ${ep.number} — ${ep.title.bs}`}
        lines={COMIC[comicId]}
        bg={MAP_BG[isBossTab ? 3 : tab]}
        onDone={() => {
          markComicSeen(comicId);
          setReplay(false);
        }}
      />
    );
  }

  const allIds = [...EPISODES.flatMap((e) => e.levels.map((l) => l.id)), BOSS.id];
  const done = allIds.filter((id) => id in levels).length;
  // Broj nivoa na kojem je igrač, redom kroz cijelu igru (nove regije se dodaju na kraj liste).
  // Kad je na redu škrinja, broj je sljedeći nivo poslije nje.
  const levelNo = current.kind === 'level' ? allIds.indexOf(current.key) + 1 : Math.min(done + 1, allIds.length);
  const goldenThree = STARRED_LEVELS.filter((id) => levels[id] === 3).length;
  const sel = nodes.find((n) => n.key === picked) ?? null;

  // tačkice staze između uzastopnih čvorova
  const dots: { x: number; y: number; on: boolean }[] = [];
  for (let i = 1; i < nodes.length; i++) {
    const a = nodes[i - 1];
    const b = nodes[i];
    if (a.seg !== b.seg) continue; // epizode se ne spajaju tačkicama: između njih je magla / prelaz
    const ax = a.x * W, ay = absY(a), bx = b.x * W, by = absY(b);
    const steps = Math.max(3, Math.round(Math.hypot(bx - ax, by - ay) / 22));
    for (let k = 1; k < steps; k++) {
      const t = k / steps;
      dots.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t, on: b.unlocked });
    }
  }

  const segInfo = [
    ...EPISODES.map((e, s) => ({ title: `Epizoda ${e.number} · ${e.title.bs}`, open: episodeOpen(s, chests) })),
    { title: 'Šef · Brana-matik 3000', open: bossOpen(chests) },
  ];


  // natpis segmenta i stoji na spoju sa segmentom iznad (gornji, bez spoja, malo ispod vrha mape)
  const bossNode = nodes.find((n) => n.key === BOSS.id)!;
  const labelY = (i: number) => (i === 0 ? absY(bossNode) - BOSS_SIZE / 2 - LABEL_H / 2 - 2 : extrasH + i * segH);

  // Zaključani segmenti su uvijek gornji (otvaraju se odozdo); magla ide do dna zadnjeg zaključanog.
  const lockedTop = [3, 2, 1, 0].findIndex((s) => segInfo[s].open);
  const lockedCount = lockedTop === -1 ? 4 : lockedTop;
  const fogBottom = lockedCount === 0 ? 0 : extrasH + lockedCount * segH;

  const mapArea = (
      <View style={{ width: W, height: extrasH + segH * 4 }}>

          {[3, 2, 1, 0].map((s, i) => (
            // gornji segment se proteže i ispod zaglavlja i bloka iznad mape (pozadina ide skroz)
            <ImageBackground
              key={s}
              source={MAP_BG[s]}
              style={{ position: 'absolute', left: 0, top: i === 0 ? 0 : extrasH + i * segH, width: W, height: i === 0 ? extrasH + segH : segH }}
              imageStyle={{ width: '100%', height: '100%' }}
              resizeMode="cover"
            />
          ))}

          {fogBottom > 0 && (
            // Magla u jednom komadu preko svih zaključanih segmenata, sa mekim prelazom na dnu.
            // Puna magla prelazi granicu slika (da se spoj ne vidi), pa se tek ispod meko gubi.
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: W, height: fogBottom + SEAM + FOG_FADE }}>
              <View style={[styles.fogSolid, { height: fogBottom + SEAM }]} />
              <LinearGradient colors={[FOG, 'rgba(226,232,236,0)']} style={{ height: FOG_FADE }} />
            </View>
          )}
          {reveal != null && (() => {
            // magla nad upravo otvorenim segmentom (diže se i nestaje)
            const i = 3 - reveal;
            const top = i === 0 ? 0 : extrasH + i * segH - SEAM;
            const solid = extrasH + (i + 1) * segH + SEAM - top;
            return (
              <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top, width: W }, fogLiftStyle]}>
                {i > 0 && <LinearGradient colors={['rgba(226,232,236,0)', FOG]} style={{ height: FOG_FADE, marginTop: -FOG_FADE }} />}
                <View style={[styles.fogSolid, { height: solid }]} />
                <LinearGradient colors={[FOG, 'rgba(226,232,236,0)']} style={{ height: FOG_FADE }} />
              </Animated.View>
            );
          })()}
          {[1, 2, 3].map((i) =>
            // Spoj dvije otvorene slike: tanka izmaglica da prelaz ne bude oštra linija.
            extrasH + i * segH > fogBottom ? (
              <LinearGradient
                key={`seam-${i}`}
                pointerEvents="none"
                colors={['rgba(226,232,236,0)', 'rgba(226,232,236,0.8)', 'rgba(226,232,236,0)']}
                style={{ position: 'absolute', left: 0, width: W, top: extrasH + i * segH - 50, height: 100 }}
              />
            ) : null,
          )}
          {[3, 2, 1, 0].map((s, i) => (
            // natpis epizode kao traka-bedž, na sredini maglenog prelaza iznad svog dijela mape
            <View key={`label-${s}`} pointerEvents="none" style={[styles.segLabel, { top: labelY(i) - LABEL_H / 2 }]}>
              <Badge kind="traka" height={LABEL_H}>{segInfo[s].title}</Badge>
            </View>
          ))}

          {dots.map((d, i) => (
            <View key={i} style={[styles.dot, { left: d.x - 4, top: d.y - 4 }, !d.on && styles.dotOff]} />
          ))}

          {nodes.map((n) => (
            <MapNode
              key={n.key}
              node={n}
              x={n.x * W}
              y={absY(n)}
              current={n.key === current.key}
              fresh={n.kind === 'level' && n.level.id === fresh}
              unlockAt={fresh && fresh !== current.key && n.key === current.key ? UNLOCK_AT : undefined}
              onPress={() => setPicked(n.key)}
            />
          ))}

          {/* Vaske stoji pored trenutnog polja, iznad svih krugova, na strani gdje nema drugih polja */}
          {current.kind === 'level' && current.key === BOSS.id && (
            // pred šefom: Vaske u herojskoj pozi, iznad lijevog kraja bedža sa imenom šefa
            <View pointerEvents="none" style={[styles.vaskeHere, { left: 14, top: labelY(0) - LABEL_H / 2 - VASKE_HERO - 64 }]}>
              <Lik who="vaske" pose="vaske-heroj" size={VASKE_HERO} />
            </View>
          )}
          {current.kind === 'level' && current.key !== BOSS.id && (() => {
            const spot = vaskeSpot(
              current.x * W,
              absY(current),
              nodes.filter((o) => o !== current).map((o) => ({ x: o.x * W, y: absY(o) })),
              dots,
              [0, 1, 2, 3].map((i) => ({ x: W / 2 - 150, y: labelY(i) - LABEL_H / 2, w: 300, h: LABEL_H })),
              W,
            );
            return (
              <View pointerEvents="none" style={[styles.vaskeHere, { left: spot.left, top: spot.top - VASKE_LIFT }]}>
                <Lik who="vaske" pose="vaske-pokazuje" size={VASKE} style={spot.flip ? { transform: [{ scaleX: -1 }] } : undefined} />
              </View>
            );
          })()}

          {[3, 2, 1, 0].map((s, i) =>
            !segInfo[s].open ? (
              // zaključano: katanac, a ključ je škrinja s kraja prethodne epizode (objašnjenje je u pomoći)
              <View key={`lock-${s}`} pointerEvents="none" style={[styles.fogTextWrap, { top: extrasH + i * segH + segH * 0.5, width: W }]}>
                <BadgeFrame style={styles.fogPill}>
                  <Image source={ICON.lokot} style={styles.fogIcon} />
                  <Ionicons name="arrow-back" size={18} color={colors.plaque} />
                  <Image source={ICON.skrinja} style={styles.fogIcon} />
                </BadgeFrame>
              </View>
            ) : null,
          )}

          <View style={[styles.extras, { width: W, paddingTop: headerH + 12 }]}>
          <View style={styles.extrasInner} onLayout={(e) => setExtrasInner(e.nativeEvent.layout.height)}>
          <View style={styles.tiles}>
            <Gate levels={levels} xp={xp} habitat={habitat} onPress={() => setHelp(true)} />
            <GoldenPage
              levels={levels}
              claimed={chests.includes(GOLDEN_PAGE_ID)}
              onPress={() => setHelp(true)}
              onClaim={() => setGoldenMsg(claimGolden() ? `Zlatna stranica je tvoja! +${GOLDEN_PAGE_PEARLS} ⚪` : '')}
            />
          </View>
          {goldenMsg ? <MapToast text={goldenMsg} inline /> : null}
          </View>
          </View>
        </View>
  );

  return (
    <View style={styles.safe}>
      <ScrollView ref={scroll} onScroll={(e) => (scrollY.current = e.nativeEvent.contentOffset.y)} scrollEventThrottle={32} style={StyleSheet.absoluteFill} contentContainerStyle={{ alignItems: 'center', paddingBottom: insets.bottom }}>
        {mapArea}
      </ScrollView>

      <View style={styles.header} onLayout={(e) => setHeaderH(e.nativeEvent.layout.height)} pointerEvents="box-none">
      <MapHud
        onBack={onBack}
        level={levelNo}
        onLevel={() => scroll.current?.scrollTo({ y: Math.max(0, absY(current) - winH * 0.45), animated: true })}
        topInset={insets.top}
      />
      {message ? <MapToast text={message} /> : null}
      </View>

      {/* pomoć: pilula sa "?" dolje desno, van gornje trake */}
      <Pressable onPress={() => setHelp(true)} accessibilityLabel="Pomoć" hitSlop={8} style={[styles.helpBtn, { bottom: insets.bottom + 14 }]}>
        <BadgeFrame style={styles.helpPill}>
          <Text style={styles.helpMark}>?</Text>
        </BadgeFrame>
      </Pressable>

      {sel && (
        <LevelSheet
          node={sel}
          onClose={() => setPicked(null)}
          onPlay={(l) => {
            setPicked(null);
            onPlay(l);
          }}
          onChest={(e) => {
            setPicked(null);
            if (e) onChest(e);
            else onBossChest();
          }}
          bossPhase={boss?.phase}
          goldenThree={goldenThree}
        />
      )}
      {bossIntro && bossIntroReady && <BossIntro onDone={() => markComicSeen(BOSS_INTRO_ID)} />}
      {help && (
        <HelpSheet
          title="Kako ide mapa"
          items={mapHelp(levels, xp)}
          onClose={() => setHelp(false)}
          action={tabOpen ? { label: 'POGLEDAJ PRIČU', onPress: () => { setHelp(false); setReplay(true); } } : undefined}
        />
      )}
    </View>
  );
}

// Sva objašnjenja mape (na samoj mapi su samo ikone i brojevi).
function mapHelp(levels: Record<string, number>, xp: number): HelpItem[] {
  const three = STARRED_LEVELS.filter((id) => levels[id] === 3).length;
  return [
    { icon: ICON.skrinja, text: 'Na kraju svake epizode čeka škrinja. Otvori je i magla se digne sa sljedeće epizode.' },
    { icon: ICON_EXTRA.zvijezda, text: 'Nivo daje do 3 zvjezdice. Igraj ga ponovo da skupiš sve tri.' },
    { icon: ICON.biser, text: `Zlatna stranica: ★★★ na svih ${STARRED_LEVELS.length} nivoa sa zvjezdicama (sada ${three}) donosi ${GOLDEN_PAGE_PEARLS} ⚪.` },
    { icon: ICON.trofej, text: `Kapija za Mediteran se otvara kad pobijediš šefa, dođeš do nivoa igrača ${GATE_LEVEL} i središ faze 1-3 staništa.` },
    { icon: MEDALJA, text: `Nivo igrača raste od ⭐ (do nivoa ${GATE_LEVEL} još ${xpToLevel(xp, GATE_LEVEL)}). Daju ih Igraonica, nivoi ponovljeni za 3★ i karte koje postanu poznate i savladane.` },
    { text: 'Broj u krugu gore je nivo na kojem si. Dodirni ga i mapa te vrati na njega.' },
  ];
}

// Obavještenje na mapi: drvena daščica sa pergamentom i Vaskeom koji javlja vijest. Spusti se
// ispod zaglavlja, stoji nekoliko sekundi i izblijedi (tap je odmah skloni).
function MapToast({ text, inline }: { text: string; inline?: boolean }) {
  const [gone, setGone] = useState(false);
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withSequence(
      withTiming(1, { duration: 420, easing: EASE_OUT }),
      withDelay(inline ? 600000 : 4800, withTiming(0, { duration: 450 })),
    );
    if (inline) return;
    const t = setTimeout(() => setGone(true), 5800);
    return () => clearTimeout(t);
  }, [v, inline]);
  const style = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ translateY: (1 - v.value) * -18 }] }));
  if (gone) return null;
  return (
    <Animated.View style={[styles.toastWrap, style]}>
      <Pressable onPress={() => setGone(true)}>
        <PlankCard innerStyle={styles.toast}>
          <Lik who="vaske" pose="vaske-slavi" size={44} />
          <Text style={styles.toastText}>{withIcons(text)}</Text>
        </PlankCard>
      </Pressable>
    </Animated.View>
  );
}

const VASKE = 92;
const BOSS_INTRO_ID = 'sef-ulaz';
const BOSS_SIZE = 124;
// Povratak sa pređenog nivoa: zvjezdice uđu (~1.7 s), kamera klizi GLIDE_MS, pa se novi nivo otključa.
const GLIDE_MS = 1300;
const UNLOCK_AT = 1700 + GLIDE_MS;
const CAMERA_UP_MS = 3000; // koliko se kamera diže do vrha dok Riki stoji
const VASKE_HERO = 120; // krug sa Rikijem (šef) na vrhu mape
const LABEL_H = 40; // visina trake sa natpisom epizode
// nacrtani lik ima prazan prostor ispod šapa: podigni ga da stoji na tlu (kamenu), a ne da lebdi ispod
const VASKE_LIFT = 18;

/** Gdje Vaske stoji uz trenutno polje (x, y = centar polja). Pretraži okolinu i uzme najbliže mjesto
 *  koje ne pokriva druga polja (ni zvjezdice ispod njih), tačkice staze ni oznake epizoda, i ne
 *  izlazi iz ekrana; tako stane na slobodan kamen ili travu pored staze. Gleda dalje niz put (od polja). */
type Box = { x: number; y: number; w: number; h: number };
function vaskeSpot(x: number, y: number, nodes: { x: number; y: number }[], dots: { x: number; y: number }[], labels: Box[], W: number) {
  const half = VASKE / 2;
  let best = { left: x + 14, top: y + 49 - VASKE, flip: false, cost: Infinity };
  for (let dx = -190; dx <= 190; dx += 10) {
    for (let dy = -160; dy <= 90; dy += 10) {
      const cx = x + dx;
      const cy = y + dy;
      const L = cx - half + 10; // lik ne ispunjava cijeli kvadrat: malo uži okvir
      const R = cx + half - 10;
      const T = cy - half + 4;
      const B = cy + half;
      if (L < 6 || R > W - 6) continue;
      let cost = Math.hypot(dx, dy * 1.2);
      const hit = (bx: number, by: number, bw: number, bh: number) =>
        Math.max(0, Math.min(R, bx + bw) - Math.max(L, bx)) * Math.max(0, Math.min(B, by + bh) - Math.max(T, by));
      // polje sa zvjezdicama/pečatom ispod (i samo trenutno polje)
      for (const o of [{ x, y }, ...nodes]) cost += hit(o.x - 36, o.y - 36, 72, 86) * 3;
      for (const d of dots) cost += hit(d.x - 6, d.y - 6, 12, 12) * 6;
      for (const l of labels) cost += hit(l.x, l.y, l.w, l.h) * 3;
      if (cost < best.cost) best = { left: cx - half, top: cy - half, flip: cx >= x, cost };
    }
  }
  return best;
}

function MapNode({ node, x, y, current, fresh, unlockAt, onPress }: { node: Node; x: number; y: number; current: boolean; fresh?: boolean; unlockAt?: number; onPress: () => void }) {
  const pulse = useSharedValue(1);
  // Novootključani nivo: do dolaska kamere stoji zaključan, pa lokot odleti, čvor kratko "lupne"
  // i iza njega se raširi zlatni prsten.
  const [shut, setShut] = useState(unlockAt != null && node.kind === 'level');
  const pop = useSharedValue(1);
  const ring = useSharedValue(0);
  const lockOut = useSharedValue(0);
  useEffect(() => {
    if (unlockAt == null) return;
    const t = setTimeout(() => {
      setShut(false);
      vibrate.tap();
      lockOut.value = withTiming(1, { duration: 450, easing: EASE_OUT });
      ring.value = withTiming(1, { duration: 800, easing: EASE_OUT });
      pop.value = withSequence(
        withTiming(1.18, { duration: 170, easing: EASE_OUT }),
        withTiming(1, { duration: 300, easing: Easing.inOut(Easing.cubic) }),
      );
    }, unlockAt);
    return () => clearTimeout(t);
  }, [unlockAt, lockOut, ring, pop]);
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const ringStyle = useAnimatedStyle(() => ({
    opacity: ring.value === 0 ? 0 : 1 - ring.value,
    transform: [{ scale: 1 + ring.value * 1.2 }],
  }));
  const lockStyle = useAnimatedStyle(() => ({
    opacity: 1 - lockOut.value,
    transform: [{ translateY: -lockOut.value * 46 }, { rotate: `${lockOut.value * 25}deg` }, { scale: 1 + lockOut.value * 0.3 }],
  }));
  const hot = (current && !shut) || (node.kind === 'chest' && node.ready);
  useEffect(() => {
    // mekano "disanje": sinusno gore-dolje, bez trzaja na okretu
    pulse.value = hot
      ? withRepeat(
          withSequence(
            withTiming(1.06, { duration: 1300, easing: Easing.inOut(Easing.sin) }),
            withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.sin) }),
          ),
          -1,
        )
      : withTiming(1, { duration: 300 });
  }, [hot, pulse]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  const size = node.kind === 'level' && node.level.type === 'sef' ? BOSS_SIZE : 62;
  const locked = !node.unlocked || shut;

  let inner: React.ReactNode;
  if (node.kind === 'chest') {
    inner = <Image source={ICON.skrinja} style={{ width: size * 0.56, height: size * 0.56, opacity: locked ? 0.5 : 1 }} resizeMode="contain" />;
  } else if (locked) {
    inner = <Image source={ICON.lokot} style={{ width: size * 0.48, height: size * 0.48 }} resizeMode="contain" />;
  } else {
    const pose = ICON_LIK[node.level.type];
    const img = ICON_IMG[node.level.type];
    inner = pose ? (
      <Lik who="vaske" pose={pose} size={size * 0.86} />
    ) : img ? (
      <Image source={ICON[img]} style={{ width: size * 0.62, height: size * 0.62 }} resizeMode="contain" />
    ) : null;
  }

  return (
    <View style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, alignItems: 'center' }}>
      {unlockAt != null && (
        <Animated.View pointerEvents="none" style={[styles.unlockRing, { width: size, height: size, borderRadius: size / 2 }, ringStyle]} />
      )}
      <Pressable onPress={onPress} disabled={locked && node.kind === 'level'} hitSlop={8}>
        <Animated.View style={popStyle}>
        <Animated.View
          style={[
            styles.node,
            { width: size, height: size, borderRadius: size / 2 },
            node.kind === 'level' && node.done && styles.nodeDone,
            hot && styles.nodeHot,
            locked && styles.nodeLocked,
            node.kind === 'chest' && styles.nodeChest,
            anim,
          ]}
        >
          {/* drveni prsten, unutra pergament na kojem stoji ikona */}
          <Surface texture="wood" style={StyleSheet.absoluteFill} />
          <Surface texture="parchmentGlow" style={[styles.nodeParchment, { borderRadius: size / 2 }]} />
          {inner}
        </Animated.View>
        </Animated.View>
      </Pressable>
      {unlockAt != null && node.kind === 'level' && !shut && (
        <Animated.View pointerEvents="none" style={[styles.unlockLock, { top: size * 0.26 }, lockStyle]}>
          <Image source={ICON.lokot} style={{ width: size * 0.48, height: size * 0.48 }} resizeMode="contain" />
        </Animated.View>
      )}
      {node.kind === 'level' && node.done && node.level.type !== 'upoznaj' && (
        <View style={styles.stars}>
          {[0, 1, 2].map((i) => (
            <MapStar key={i} on={i < node.stars} index={i} fresh={!!fresh} />
          ))}
        </View>
      )}
      {node.kind === 'level' && node.done && node.level.type === 'upoznaj' && <DoneSeal fresh={!!fresh} />}
    </View>
  );
}

// Zvjezdica ispod pređenog nivoa (nacrtana, ne slovo). Kad je nivo upravo pređen, zvjezdice
// jedna za drugom uđu i zavrte se.
function MapStar({ on, index, fresh }: { on: boolean; index: number; fresh: boolean }) {
  const v = useSharedValue(fresh ? 0 : 1);
  useEffect(() => {
    if (fresh) v.value = withDelay(500 + index * 260, withTiming(1, enter(DUR.slow)));
  }, [fresh, index, v]);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, v.value * 2),
    transform: [{ scale: v.value * (index === 1 ? 1.15 : 1) }, { rotate: `${(1 - v.value) * -180}deg` }],
  }));
  return (
    <Animated.View style={[index === 1 && styles.starMid, style]}>
      {on ? (
        <Image source={ICON_EXTRA.zvijezda} style={styles.starImg} />
      ) : (
        <View style={styles.starImg}>
          <Ionicons name="star" size={17} style={styles.starOff} />
        </View>
      )}
    </Animated.View>
  );
}

// Pečat "pređeno" za nivoe bez zvjezdica: okrugla daščica sa krem kvačicom. Pri završetku utisne se
// odozgo (veliko → normalno) i smiri se.
function DoneSeal({ fresh }: { fresh: boolean }) {
  const v = useSharedValue(fresh ? 0 : 1);
  useEffect(() => {
    if (fresh) v.value = withDelay(500, withTiming(1, enter(DUR.slow)));
  }, [fresh, v]);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, v.value * 2),
    transform: [{ scale: 2.2 - v.value * 1.2 }, { rotate: `${(1 - v.value) * 30}deg` }],
  }));
  return (
    <Animated.View style={[styles.seal, style]}>
      <Plank radius={14}>
        <View style={styles.sealInner}>
          <Ionicons name="checkmark" size={18} style={plankText} />
        </View>
      </Plank>
    </Animated.View>
  );
}

function LevelSheet({
  node,
  onClose,
  onPlay,
  onChest,
  bossPhase,
  goldenThree,
}: {
  node: Node;
  onClose: () => void;
  onPlay: (l: LevelDef) => void;
  onChest: (ep: EpisodeDef | null) => void;
  bossPhase?: number;
  goldenThree: number;
}) {
  let body: React.ReactNode;
  // ko govori iznad kartice (lijevo, sa balonom); samo za nivoe koji imaju uvodnu rečenicu
  const intro = node.kind === 'chest' ? undefined : LEVEL_INTRO[node.level.id];
  if (node.kind === 'chest') {
    const e = node.ep;
    body = (
      <>
        <Image source={ICON.skrinja} style={styles.sheetIcon} />
        <Text style={styles.sheetTitle}>{e ? 'Kraj epizode: srebrna škrinja' : 'Zlatna škrinja'}</Text>
        <Text style={styles.sheetSub}>
          {withIcons(e
            ? `Nova karta: ${CARDS[e.rewardAnimal].ime.bs}${e.habitatGift ? ` · Katin poklon ${e.habitatGift} 🐚` : ''}${e.pipHints ? ` · ${e.pipHints} Perina savjeta` : ''}`
            : '3 karte (1 sigurno nova) · 100-150 🐚 · 5 ⚪')}
        </Text>
        {node.ready ? (
          <ChunkyButton label={e ? 'Otvori škrinju!' : 'Otvori zlatnu škrinju!'} onPress={() => onChest(e)} variant="sun" />
        ) : (
          <Text style={styles.sheetNote}>{node.opened ? 'Već otvorena.' : e ? 'Završi sve nivoe epizode.' : 'Pobijedi šefa.'}</Text>
        )}
      </>
    );
  } else {
    const l = node.level;
    body = (
      <>
        <Text style={styles.sheetTitle}>{l.type === 'sef' ? levelTitle(l) : `${l.id} · ${levelTitle(l)}`}</Text>
        <Text style={styles.sheetSub}>
          {withIcons(l.type === 'upoznaj'
            ? node.done ? 'pređeno · besplatno' : 'besplatno'
            : `${'★'.repeat(node.stars)}${'☆'.repeat(3 - node.stars)} · ${l.fish} 🐟${l.type === 'sef' && bossPhase ? ` · nastavljaš od faze ${bossPhase}` : ''}`)}
        </Text>
        {l.type === 'sef' && <Text style={styles.sheetIntro}>3 faze: duel · brza runda · finalni duel</Text>}
        {STARRED_LEVELS.includes(l.id) && node.done && node.stars < 3 && (
          <Text style={styles.sheetNote}>Za Zlatnu stranicu treba ★★★ ({goldenThree}/{STARRED_LEVELS.length} nivoa).</Text>
        )}
        <ChunkyButton label={node.done ? 'IGRAJ PONOVO' : 'IGRAJ'} onPress={() => onPlay(l)} variant="sun" />
      </>
    );
  }
  return (
    <Pressable style={styles.backdrop} onPress={onClose}>
      <Pressable onPress={() => {}}>
        <View style={styles.sheetWrap}>
          {intro && (
            <View style={styles.sheetSpeaker}>
              <SpeakerBubble line={intro} size={140} lift={0.75} />
            </View>
          )}
          <Plank radius={22}>
            <View style={{ padding: PLANK.inset }}>
              <Surface texture="parchmentGlow" style={styles.sheet}>
                {body}
                <PlankButton label="Zatvori" fill="parchment" labelColor={colors.plaque} onPress={onClose} small />
              </Surface>
            </View>
          </Plank>
        </View>
      </Pressable>
    </Pressable>
  );
}

// Kapija za Mediteran: tri uslova kao ikone (šef, nivo igrača, stanište) sa kvačicom ili brojem.
function Gate({ levels, xp, habitat, onPress }: { levels: Record<string, number>; xp: number; habitat: string[]; onPress: () => void }) {
  const lvl = levelFromXp(xp).level;
  const phasesDone = HABITAT_PHASES.slice(0, 3).filter((p) => phaseComplete(p, habitat)).length;
  const checks = [
    { key: 'sef', ok: BOSS.id in levels, icon: ICON.trofej, val: '' },
    { key: 'nivo', ok: lvl >= GATE_LEVEL, icon: MEDALJA, val: `${lvl}/${GATE_LEVEL}` },
    { key: 'staniste', ok: phasesDone >= 3, icon: ICON.staniste, val: `${phasesDone}/3` },
  ];
  const open = checks.every((c) => c.ok);
  return (
    <Pressable style={styles.tileWrap} onPress={onPress} accessibilityLabel="Kapija za Mediteran">
      <Surface texture="parchmentGlow" style={styles.tile}>
        <View style={styles.cardRow}>
          {!open && <Image source={ICON.lokot} style={styles.cardIcon} />}
          <Text style={styles.tileTitle}>Mediteran</Text>
        </View>
        <View style={styles.tileRow}>
          {checks.map((c) => (
            <View key={c.key} style={styles.chip}>
              <Image source={c.icon} style={[styles.chipIcon, !c.ok && styles.chipOff]} />
              {c.ok ? (
                <Ionicons name="checkmark-circle" size={18} color={colors.leafDark} style={styles.chipCheck} />
              ) : c.val ? (
                <Text style={styles.chipVal}>{c.val}</Text>
              ) : null}
            </View>
          ))}
        </View>
      </Surface>
    </Pressable>
  );
}

// Zlatna stranica: tri zvjezdice i x/14, ispod dugme sa nagradom (biseri) koje radi tek kad je sve ★★★.
function GoldenPage({ levels, claimed, onPress, onClaim }: { levels: Record<string, number>; claimed: boolean; onPress: () => void; onClaim: () => void }) {
  const three = STARRED_LEVELS.filter((id) => levels[id] === 3).length;
  const ready = three === STARRED_LEVELS.length && !claimed;
  return (
    <Pressable style={styles.tileWrap} onPress={onPress} accessibilityLabel="Zlatna stranica">
      <Surface texture="parchmentGlow" style={styles.tile}>
        <Text style={styles.tileTitle}>Zlatna stranica</Text>
        <View style={styles.tileRow}>
          <View style={styles.goldStars}>
            {[0, 1, 2].map((i) => (
              <Image key={i} source={ICON_EXTRA.zvijezda} style={[styles.goldStar, i === 1 && styles.goldStarMid]} />
            ))}
          </View>
          <Text style={styles.goldVal}>{`${three}/${STARRED_LEVELS.length}`}</Text>
        </View>
        {claimed ? (
          <Ionicons name="checkmark-circle" size={26} color={colors.leafDark} />
        ) : (
          <PlankButton
            small
            shine={ready}
            disabled={!ready}
            onPress={onClaim}
            icon={<Image source={ICON.biser} style={styles.goldPearl} />}
            label={String(GOLDEN_PAGE_PEARLS)}
          />
        )}
      </Surface>
    </Pressable>
  );
}

const FOG = 'rgba(226,232,236,0.86)';
const FOG_FADE = 150; // visina mekog prelaza magle
const SEAM = 30; // koliko puna magla ide ispod granice slika

const styles = StyleSheet.create({
  unlockRing: { position: 'absolute', top: 0, borderWidth: 4, borderColor: '#FFD34D' },
  unlockLock: { position: 'absolute', alignSelf: 'center' },
  safe: { flex: 1, backgroundColor: colors.bg },
  helpBtn: { position: 'absolute', right: 14, zIndex: 15 },
  helpPill: { width: 54, height: 54, alignItems: 'center', justifyContent: 'center' },
  helpMark: { fontFamily: fonts.displayBold, fontSize: 28, color: colors.plaque },
  toastWrap: { marginTop: 8, marginHorizontal: 12 },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingHorizontal: 10 },
  toastText: { flex: 1, fontFamily: fonts.bodyBlack, fontSize: 13.5, lineHeight: 18, color: colors.plaque },
  extras: { position: 'absolute', top: 0, left: 0, padding: 12 },
  extrasInner: { gap: 10 },
  tiles: { flexDirection: 'row', gap: 10 },
  tileWrap: { flex: 1 },
  tile: { flexGrow: 1, borderRadius: 14, borderWidth: 1.5, borderColor: 'rgba(74,42,16,0.55)', paddingVertical: 10, paddingHorizontal: 8, gap: 8, alignItems: 'center' },
  tileTitle: { fontFamily: fonts.displayBold, fontSize: 16, color: colors.plaque },
  tileRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  chip: { alignItems: 'center', width: 46 },
  chipIcon: { width: 34, height: 34, resizeMode: 'contain' },
  chipOff: { opacity: 0.55 },
  chipCheck: { position: 'absolute', right: 0, top: 20 },
  chipVal: { fontFamily: fonts.bodyBlack, fontSize: 12, color: colors.plaque },
  goldVal: { fontFamily: fonts.displayBold, fontSize: 16, color: colors.plaque },
  goldStars: { flexDirection: 'row', alignItems: 'flex-end' },
  goldStar: { width: 24, height: 24, resizeMode: 'contain' },
  goldStarMid: { width: 28, height: 28, marginBottom: 3 },
  goldPearl: { width: 20, height: 20, resizeMode: 'contain' },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardIcon: { width: 18, height: 18, resizeMode: 'contain' },
  fogIcon: { width: 30, height: 30, resizeMode: 'contain' },
  fogSolid: { backgroundColor: FOG },
  fogTextWrap: { position: 'absolute', left: 0, alignItems: 'center', paddingHorizontal: 30 },
  // paddingBottom: medaljon napretka visi ~30 ispod trake
  header: { position: 'absolute', top: 0, left: 0, right: 0, width: '100%', maxWidth: 520, alignSelf: 'center', paddingBottom: 34 },
  fogPill: { height: 50, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 26 },
  segLabel: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  dot: { position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFF8EC', borderWidth: 1.5, borderColor: 'rgba(90,60,20,0.5)' },
  dotOff: { backgroundColor: 'rgba(200,205,210,0.8)', borderColor: 'rgba(90,90,90,0.3)' },
  node: {
    backgroundColor: '#8A5A2B', borderWidth: 3.5, borderColor: '#4A2A10', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
    shadowColor: 'rgba(30,15,0,0.55)', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 1, shadowRadius: 5, elevation: 5,
  },
  nodeDone: { borderColor: '#4A2A10' },
  nodeHot: { borderColor: colors.gold, borderWidth: 4.5 },
  nodeLocked: { opacity: 0.8 },
  nodeChest: {},
  nodeParchment: { position: 'absolute', top: 4, left: 4, right: 4, bottom: 4, borderWidth: 1.5, borderColor: 'rgba(74,42,16,0.55)' },
  stars: { marginTop: -10, flexDirection: 'row', alignItems: 'flex-end' },
  starMid: { marginBottom: 3 },
  starImg: { width: 20, height: 20, resizeMode: 'contain' },
  starOff: { ...plankText, color: 'rgba(255,243,220,0.75)', textAlign: 'center', lineHeight: 20 },
  seal: { marginTop: -12 },
  sealInner: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  vaskeHere: { position: 'absolute' },
  backdrop: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(12,6,0,0.85)', justifyContent: 'flex-end' },
  sheetWrap: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 8, paddingBottom: 12 },
  sheet: { borderRadius: 16, borderWidth: 1.5, borderColor: 'rgba(74,42,16,0.55)', padding: 18, paddingBottom: 20, gap: 10 },
  sheetIcon: { width: 70, height: 70, alignSelf: 'center', resizeMode: 'contain' },
  sheetTitle: { fontFamily: fonts.displayBold, fontSize: 20, color: colors.plaque, textAlign: 'center' },
  sheetSub: { fontFamily: fonts.bodyBlack, fontSize: 14, color: colors.sunDark, textAlign: 'center' },
  sheetSpeaker: { flexDirection: 'row', minHeight: 140, marginBottom: -4, paddingRight: 24 },
  sheetIntro: { flex: 1, fontFamily: fonts.body, fontSize: 14, color: colors.ink },
  sheetNote: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.inkSoft, textAlign: 'center' },
  close: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.inkSoft, textAlign: 'center' },
});
