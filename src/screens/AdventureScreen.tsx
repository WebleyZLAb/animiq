// Mapa Balkana po konceptu (concept-art/mapa-balkan-v1.png): jedna mapa koja se skrola odozdo
// nagore — rijeka (Ep. 1) → planina (Ep. 2) → šuma zamki (Ep. 3) → brana (šef). Zaključani dio je
// u magli. Tap na čvor otvara karticu nivoa sa dugmetom IGRAJ. Kapija i Zlatna stranica su na vrhu.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, Pressable, ScrollView, Image, ImageBackground, useWindowDimensions } from 'react-native';
import { Text } from '../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { colors, fonts, radii } from '../theme';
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
import { COMIC, LEVEL_INTRO, GATE_LINES, SPEAKER } from '../game/script';
import { withIcons } from '../components/IconText';
import { CARDS, HABITAT_PHASES } from '../game/display';
import { ChunkyButton } from '../components/ChunkyButton';
import { Surface } from '../components/Surface';
import { PlankCard, Plank, PlankButton, PLANK, plankText } from '../components/Plank';
import { Ionicons } from '@expo/vector-icons';
import { TopHud } from '../components/TopHud';
import { Lik, type Pose } from '../components/Lik';
import { ICON, MAP_BG, type IconName } from '../components/ui';
import { ComicScreen } from './ComicScreen';
import { useGame, GOLDEN_PAGE_ID, GOLDEN_PAGE_PEARLS } from '../state/game';
import { levelFromXp, xpForNext } from '../engine/economy';
import { phaseComplete } from '../engine/habitat';


const xpToLevel = (xp: number, target: number) => {
  let need = 0;
  for (let l = 1; l < target; l++) need += xpForNext(l);
  return Math.max(0, need - xp);
};

// Polja mape: nacrtane ikone (duel, upoznaj, izazov) ili lik koji vodi taj nivo (kviz, varka, šef).
const ICON_IMG: Partial<Record<LevelType, IconName>> = { duel: 'duel', upoznaj: 'upoznaj', izazov: 'izazov' };
const ICON_LIK: Partial<Record<LevelType, Pose>> = { kviz: 'sofija-objasnjava', varka: 'riki-laze', sef: 'riki-moje' };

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

/** Položaji čvorova: segment 0 = Ep. 1 (dno mape) … 3 = šef (vrh). x, y su udjeli segmenta. */
function buildNodes(levels: Record<string, number>, chests: string[]): Node[] {
  const out: Node[] = [];
  EPISODES.forEach((ep, s) => {
    const open = episodeOpen(s, chests);
    const n = ep.levels.length + 1;
    const allDone = ep.levels.every((l) => l.id in levels);
    for (let j = 0; j < n; j++) {
      const y = 0.88 - (j * 0.76) / (n - 1);
      const x = 0.5 + 0.27 * Math.sin(j * 1.15 + s * 1.7);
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
  out.push({ kind: 'level', key: BOSS.id, seg: 3, x: 0.5, y: 0.3, level: BOSS, ep: null, unlocked: bOpen, done: won, stars: levels[BOSS.id] ?? 0 });
  out.push({ kind: 'chest', key: 'chest-sef', seg: 3, x: 0.8, y: 0.13, ep: null, ready: won && !chests.includes(BOSS_CHEST_ID), opened: chests.includes(BOSS_CHEST_ID), unlocked: won });
  return out;
}

export function AdventureScreen({
  onBack,
  onPlay,
  onChest,
  onBossChest,
  message,
}: {
  onBack: () => void;
  onPlay: (level: LevelDef) => void;
  onChest: (ep: EpisodeDef) => void;
  onBossChest: () => void;
  message?: string;
}) {
  const levels = useGame((s) => s.levels);
  const chests = useGame((s) => s.chestsOpened);
  const boss = useGame((s) => s.boss);
  const xp = useGame((s) => s.xp);
  const habitat = useGame((s) => s.habitat);
  const cards = useGame((s) => s.cards);
  const claimGolden = useGame((s) => s.claimGoldenPage);
  const [tab] = useState(() => currentTab(chests));
  const seenComics = useGame((s) => s.seenComics) ?? [];
  const markComicSeen = useGame((s) => s.markComicSeen);
  const [replay, setReplay] = useState(false);
  const [goldenMsg, setGoldenMsg] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const { width: winW, height: winH } = useWindowDimensions();
  const W = Math.min(winW, 520);
  const segH = W * 1.5;
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const nodes = useMemo(() => buildNodes(levels, chests), [levels, chests]);
  const current = nodes.find((n) => (n.kind === 'level' ? n.unlocked && !n.done : n.ready)) ?? nodes[nodes.length - 2];
  // segment s je na vrhu kad je s = 3; apsolutni y u sadržaju mape:
  // Zaglavlje (HUD + napredak) lebdi iznad mape; mapa ide od samog vrha ekrana.
  const insets = useSafeAreaInsets();
  const [headerH, setHeaderH] = useState(0);
  // Blok iznad mape (kapija, zlatna stranica) leži na gornjem segmentu; mapa počinje ispod njega.
  const [extrasH, setExtrasH] = useState(0);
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
    const t = setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, y), animated: false }), 30);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showComic, extrasH, segH]);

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
  const owned = Object.values(cards).filter((c) => c.status === 'imam').length;
  const epNow = EPISODES.findIndex((e) => !e.levels.every((l) => l.id in levels));
  const where = epNow === -1 ? (BOSS.id in levels ? 'Balkan je spašen!' : 'Šef Balkana') : `Epizoda ${EPISODES[epNow].number}: ${EPISODES[epNow].title.bs}`;
  const goldenThree = STARRED_LEVELS.filter((id) => levels[id] === 3).length;
  const sel = nodes.find((n) => n.key === picked) ?? null;

  // tačkice staze između uzastopnih čvorova
  const dots: { x: number; y: number; on: boolean }[] = [];
  for (let i = 1; i < nodes.length; i++) {
    const a = nodes[i - 1];
    const b = nodes[i];
    const ax = a.x * W, ay = absY(a), bx = b.x * W, by = absY(b);
    const steps = Math.max(3, Math.round(Math.hypot(bx - ax, by - ay) / 22));
    for (let k = 1; k < steps; k++) {
      const t = k / steps;
      dots.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t, on: b.unlocked });
    }
  }

  const segInfo = [
    ...EPISODES.map((e, s) => ({ title: `Epizoda ${e.number} · ${e.title.bs}`, open: episodeOpen(s, chests), lock: `Otvara se kad otvoriš škrinju Epizode ${s}.` })),
    { title: 'Šef · Brana-matik 3000', open: bossOpen(chests), lock: 'Šef čeka kad završiš Epizodu 3.' },
  ];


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
            <Surface key={`label-${s}`} texture="parchmentFlat" style={[styles.segLabel, { top: extrasH + i * segH + (s === 3 ? segH * 0.06 : 14) }]}>
              <Text style={styles.segLabelText}>{segInfo[s].title}</Text>
            </Surface>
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
              onPress={() => setPicked(n.key)}
            />
          ))}

          {[3, 2, 1, 0].map((s, i) =>
            !segInfo[s].open ? (
              <View key={`lock-${s}`} pointerEvents="none" style={[styles.fogTextWrap, { top: extrasH + i * segH + segH * 0.5, width: W }]}>
                <Plank radius={12}>
                  <View style={{ padding: 5 }}>
                    <Surface texture="parchmentGlow" style={styles.fogPill}>
                      <View style={styles.cardRow}>
                        <Image source={ICON.lokot} style={styles.fogIcon} />
                        <Text style={styles.fogText}>{segInfo[s].lock}</Text>
                      </View>
                    </Surface>
                  </View>
                </Plank>
              </View>
            ) : null,
          )}

          <View style={[styles.extras, { width: W, paddingTop: headerH + 12 }]} onLayout={(e) => setExtrasH(e.nativeEvent.layout.height)}>
          <Gate levels={levels} xp={xp} habitat={habitat} />
          <GoldenPage
            levels={levels}
            claimed={chests.includes(GOLDEN_PAGE_ID)}
            onClaim={() => setGoldenMsg(claimGolden() ? `Zlatna stranica je tvoja! +${GOLDEN_PAGE_PEARLS} ⚪` : '')}
          />
          {goldenMsg ? <Text style={styles.message}>{withIcons(goldenMsg)}</Text> : null}
          </View>
        </View>
  );

  return (
    <View style={styles.safe}>
      <ScrollView ref={scroll} style={StyleSheet.absoluteFill} contentContainerStyle={{ alignItems: 'center', paddingBottom: insets.bottom }}>
        {mapArea}
      </ScrollView>

      <View style={[styles.header, { paddingTop: insets.top }]} onLayout={(e) => setHeaderH(e.nativeEvent.layout.height)} pointerEvents="box-none">
      <TopHud onBack={onBack} />
      <PlankCard style={styles.plaque} innerStyle={styles.plaqueInner}>
        <View style={styles.plaqueHead}>
          <Text style={[styles.plaqueTitle, { flex: 1 }]} numberOfLines={1}>Balkan · {where}</Text>
          {tabOpen && (
            <Pressable onPress={() => setReplay(true)} accessibilityLabel="Pogledaj priču ponovo">
              <Plank radius={10}>
                <Text style={styles.storyBtn}>PRIČA</Text>
              </Plank>
            </Pressable>
          )}
        </View>
        <View style={styles.plaqueRow}>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${(done / allIds.length) * 100}%` }]} />
          </View>
          <Text style={styles.plaqueNum}>{done}/{allIds.length}</Text>
          <View style={styles.cardRow} accessibilityLabel="Zlatna stranica">
            <Ionicons name="ribbon" size={15} color={colors.sunDark} />
            <Text style={styles.plaqueGold}>{chests.includes(GOLDEN_PAGE_ID) ? '1/1' : '0/1'}</Text>
          </View>
        </View>
        <Text style={styles.plaqueSub}>{done}/{allIds.length} nivoa · {owned} karata u Atlasu</Text>
      </PlankCard>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      </View>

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
    </View>
  );
}

function MapNode({ node, x, y, current, onPress }: { node: Node; x: number; y: number; current: boolean; onPress: () => void }) {
  const pulse = useSharedValue(1);
  const hot = current || (node.kind === 'chest' && node.ready);
  useEffect(() => {
    pulse.value = hot ? withRepeat(withSequence(withTiming(1.1, { duration: 650 }), withTiming(1, { duration: 650 })), -1) : withTiming(1);
  }, [hot, pulse]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  const size = node.kind === 'level' && node.level.type === 'sef' ? 84 : 62;
  const locked = !node.unlocked;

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
      {current && node.kind === 'level' && (
        <View style={[styles.vaskeHere, x > 200 ? { right: size * 0.7 } : { left: size * 0.7 }]} pointerEvents="none">
          <Lik who="vaske" pose="vaske-pokazuje" size={92} style={x > 200 ? { transform: [{ scaleX: -1 }] } : undefined} />
        </View>
      )}
      <Pressable onPress={onPress} disabled={locked && node.kind === 'level'} hitSlop={8}>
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
      </Pressable>
      {node.kind === 'level' && node.done && node.level.type !== 'upoznaj' && (
        <Text style={styles.stars}>
          {'★'.repeat(node.stars)}
          <Text style={styles.starsOff}>{'★'.repeat(3 - node.stars)}</Text>
        </Text>
      )}
      {node.kind === 'level' && node.done && node.level.type === 'upoznaj' && <Ionicons name="checkmark" size={15} color="#fff" style={styles.check} />}
    </View>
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
  if (node.kind === 'chest') {
    const e = node.ep;
    body = (
      <>
        <Image source={ICON.skrinja} style={styles.sheetIcon} />
        <Text style={styles.sheetTitle}>{e ? 'Kraj epizode: srebrna škrinja' : 'Zlatna škrinja'}</Text>
        <Text style={styles.sheetSub}>
          {withIcons(e
            ? `Nova karta: ${CARDS[e.rewardAnimal].ime.bs}${e.habitatGift ? ` · Katin poklon ${e.habitatGift} 🐚` : ''}${e.pipHints ? ` · ${e.pipHints} Pipova savjeta` : ''}`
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
    const intro = LEVEL_INTRO[l.id];
    body = (
      <>
        <Text style={styles.sheetTitle}>{l.type === 'sef' ? levelTitle(l) : `${l.id} · ${levelTitle(l)}`}</Text>
        <Text style={styles.sheetSub}>
          {withIcons(l.type === 'upoznaj'
            ? node.done ? 'pređeno · besplatno' : 'besplatno'
            : `${'★'.repeat(node.stars)}${'☆'.repeat(3 - node.stars)} · ${l.fish} 🐟${l.type === 'sef' && bossPhase ? ` · nastavljaš od faze ${bossPhase}` : ''}`)}
        </Text>
        {l.type === 'sef' && <Text style={styles.sheetIntro}>3 faze: duel · brza runda · finalni duel</Text>}
        {intro && (
          <Surface texture="parchmentCardFlat" style={styles.sheetLine}>
            <Lik who={intro.who} size={54} />
            <Text style={styles.sheetIntro}>
              <Text style={{ fontFamily: fonts.bodyBlack }}>{SPEAKER[intro.who].name}: </Text>
              {intro.text}
            </Text>
          </Surface>
        )}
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
          <Plank radius={22}>
            <View style={{ padding: PLANK.inset }}>
              <Surface texture="parchmentGlow" style={styles.sheet}>
                {body}
                <Pressable onPress={onClose} hitSlop={10}>
                  <Text style={styles.close}>Zatvori</Text>
                </Pressable>
              </Surface>
            </View>
          </Plank>
        </View>
      </Pressable>
    </Pressable>
  );
}

function Gate({ levels, xp, habitat }: { levels: Record<string, number>; xp: number; habitat: string[] }) {
  const lvl = levelFromXp(xp).level;
  const bossDone = BOSS.id in levels;
  const phasesDone = HABITAT_PHASES.slice(0, 3).filter((p) => phaseComplete(p, habitat)).length;
  const checks = [
    { ok: bossDone, label: 'Šef pobijeđen' },
    { ok: lvl >= GATE_LEVEL, label: `Nivo igrača ${GATE_LEVEL} (sada ${lvl})` },
    { ok: phasesDone >= 3, label: `Stanište faze 1-3 (${phasesDone}/3)` },
  ];
  const missing = checks.filter((c) => !c.ok).length;
  const line = missing === 0 ? GATE_LINES.ready : missing > 1 ? GATE_LINES.many : !checks[1].ok ? GATE_LINES.level : !checks[2].ok ? 'Stanište još nije gotovo. Pogledaj šta kome treba!' : 'Još samo šef!';
  return (
    <PlankCard innerStyle={styles.card}>
      <Text style={styles.cardTitle}>Kapija za Mediteran</Text>
      {checks.map((c) => (
        <View key={c.label} style={styles.cardRow}>
          <Ionicons name={c.ok ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={c.ok ? colors.leafDark : 'rgba(74,42,16,0.55)'} />
          <Text style={styles.cardItem}>{c.label}</Text>
        </View>
      ))}
      <Text style={styles.cardLine}>{line}</Text>
      {!checks[1].ok && (
        <Text style={styles.cardSoon}>
          {withIcons(`Još ${xpToLevel(xp, GATE_LEVEL)} ⭐ do nivoa ${GATE_LEVEL}. ⭐ daju Igraonica, nivoi ponovljeni za 3★ i karte koje postanu poznate i savladane.`)}
        </Text>
      )}
      {missing === 0 && <Text style={styles.cardSoon}>Mediteran stiže uskoro — ovo je test verzija Balkana.</Text>}
    </PlankCard>
  );
}

function GoldenPage({ levels, claimed, onClaim }: { levels: Record<string, number>; claimed: boolean; onClaim: () => void }) {
  const three = STARRED_LEVELS.filter((id) => levels[id] === 3).length;
  const ready = three === STARRED_LEVELS.length && !claimed;
  return (
    <PlankCard innerStyle={styles.card}>
      <Text style={styles.cardTitle}>Zlatna stranica Balkana</Text>
      <View style={styles.cardRow}>
        {claimed && <Ionicons name="checkmark-circle" size={18} color={colors.leafDark} />}
        <Text style={styles.cardItem}>
          {claimed ? 'Osvojena!' : `★★★ na ${three}/${STARRED_LEVELS.length} nivoa`} · nagrada {GOLDEN_PAGE_PEARLS}
        </Text>
        <Image source={ICON.biser} style={styles.cardIcon} />
      </View>
      {ready && <PlankButton label="UZMI ZLATNU STRANICU" onPress={onClaim} shine small />}
    </PlankCard>
  );
}

const FOG = 'rgba(226,232,236,0.86)';
const FOG_FADE = 150; // visina mekog prelaza magle
const SEAM = 30; // koliko puna magla ide ispod granice slika

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  plaque: { marginHorizontal: 14, marginTop: 4 },
  plaqueInner: { paddingHorizontal: 12, paddingVertical: 8, gap: 5 },
  plaqueTitle: { fontFamily: fonts.displayBold, fontSize: 16, color: colors.plaque },
  plaqueHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  storyBtn: { fontFamily: fonts.bodyBlack, fontSize: 12, paddingHorizontal: 9, paddingVertical: 3, ...plankText },
  plaqueSub: { fontFamily: fonts.bodyBlack, fontSize: 12, color: '#7A5A3A' },
  plaqueRow: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'stretch' },
  track: { flex: 1, height: 12, backgroundColor: '#E2D3B8', borderRadius: radii.pill, overflow: 'hidden', borderWidth: 1.5, borderColor: '#C9B08A' },
  fill: { height: '100%', backgroundColor: colors.leaf },
  plaqueNum: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.plaque },
  plaqueGold: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.sunDark },
  message: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.coralDark, textAlign: 'center', marginTop: 6, paddingHorizontal: 16 },
  extras: { position: 'absolute', top: 0, left: 0, padding: 12, gap: 10 },
  card: { padding: 12, gap: 6 },
  cardTitle: { fontFamily: fonts.displayBold, fontSize: 18, color: PLANK.edge },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardIcon: { width: 18, height: 18, resizeMode: 'contain' },
  cardItem: { fontFamily: fonts.bodyBlack, fontSize: 14, color: '#5A3A1A', flexShrink: 1 },
  cardLine: { fontFamily: fonts.body, fontSize: 14, color: '#5A3A1A', marginTop: 2 },
  cardSoon: { fontFamily: fonts.bodyBlack, fontSize: 12, color: '#7A5A3A' },
  fogIcon: { width: 20, height: 20, resizeMode: 'contain' },
  fogSolid: { backgroundColor: FOG },
  fogTextWrap: { position: 'absolute', left: 0, alignItems: 'center', paddingHorizontal: 30 },
  header: { position: 'absolute', top: 0, left: 0, right: 0, width: '100%', maxWidth: 520, alignSelf: 'center', paddingBottom: 6 },
  fogPill: { borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  fogText: { fontFamily: fonts.displayBold, fontSize: 15, color: colors.plaque, textAlign: 'center' },
  segLabel: {
    position: 'absolute', left: 10, top: 14, backgroundColor: 'rgba(255,248,236,0.92)', borderRadius: radii.pill, borderWidth: 2,
    borderColor: colors.wood, paddingHorizontal: 10, paddingVertical: 3,
  },
  segLabelText: { fontFamily: fonts.displayBold, fontSize: 13, color: colors.plaque },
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
  stars: { marginTop: -8, fontSize: 17, color: colors.gold, textShadowColor: '#7A4E00', textShadowOffset: { width: 0, height: 1.5 }, textShadowRadius: 1 },
  starsOff: { color: 'rgba(255,255,255,0.6)' },
  check: { marginTop: -8, backgroundColor: colors.leaf, borderRadius: 10, paddingHorizontal: 6, overflow: 'hidden' },
  vaskeHere: { position: 'absolute', bottom: -18 },
  backdrop: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheetWrap: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 8, paddingBottom: 12 },
  sheet: { borderRadius: 16, borderWidth: 1.5, borderColor: 'rgba(74,42,16,0.55)', padding: 18, paddingBottom: 20, gap: 10 },
  sheetIcon: { width: 70, height: 70, alignSelf: 'center', resizeMode: 'contain' },
  sheetTitle: { fontFamily: fonts.displayBold, fontSize: 20, color: colors.plaque, textAlign: 'center' },
  sheetSub: { fontFamily: fonts.bodyBlack, fontSize: 14, color: colors.sunDark, textAlign: 'center' },
  sheetLine: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: radii.md, padding: 8, borderWidth: 2, borderColor: colors.wood },
  sheetIntro: { flex: 1, fontFamily: fonts.body, fontSize: 14, color: colors.ink },
  sheetNote: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.inkSoft, textAlign: 'center' },
  close: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.inkSoft, textAlign: 'center' },
});
