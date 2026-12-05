import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Pressable, StyleSheet, ImageBackground, useWindowDimensions } from 'react-native';
import { Text } from '../components/AppText';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { vibrate } from '../state/settings';
import { colors, fonts } from '../theme';
import { CARDS, EP1_POOL, RARITY_COLOR, STAT_INFO, explainWin, randomFact, regionLabel, fmt } from '../game/display';
import type { StatKey } from '../engine/cards';
import { makeRng } from '../engine/rng';
import { createDuel, dealDecks, playRound, rikiPick, isOver, duelOutcome, winStreakAt, streakOutcome, type DuelState, type RoundResult, type DuelOutcome, type RikiLevel } from '../engine/duel';
import { TensionBar } from '../components/TensionBar';
import { FoeCard } from '../components/FoeCard';
import { Lik, type Pose } from '../components/Lik';
import { UI } from '../components/ui';
import { FactBanner } from '../components/FactBanner';
import { Confetti } from '../components/Confetti';
import { Portret } from '../components/Portret';
import { Ionicons } from '@expo/vector-icons';

export type DuelSpec = {
  id: string;
  cards: number;
  stats: StatKey[];
  riki: RikiLevel;
  lowerWins?: boolean;
  rig?: { playerFirst?: string; rikiFirst?: string; mix?: string[] };
  goal?: '3-zaredom' | 'mali-su-jaki';
};

function currentStreak(h: readonly RoundResult[]) {
  let n = 0;
  for (let k = h.length - 1; k >= 0 && h[k].outcome === 'player'; k--) n++;
  return n;
}

export function BattleScreen({
  level,
  pool = EP1_POOL,
  decks,
  label,
  header,
  onRound,
  onExit,
  onFinish,
}: {
  level: DuelSpec;
  /** skup karata iz kojeg se dijeli (nivoi.md: početne+priča, pa 18 karata Balkana) */
  pool?: string[];
  /** unaprijed podijeljeni špilovi (finale šefa) */
  decks?: { player: string[]; riki: string[] };
  label?: string;
  header?: React.ReactNode;
  onRound?: (r: RoundResult) => void;
  onExit: () => void;
  onFinish: (o: DuelOutcome, seen: string[]) => void;
}) {
  const rng = useMemo(() => makeRng(Date.now() & 0xffffffff), []);
  const [state, setState] = useState<DuelState>(() => {
    const d = decks ?? dealDecks(pool, level.cards, rng, level.rig);
    return createDuel({ stats: level.stats, riki: level.riki, maxRounds: 12, lowerWins: level.lowerWins }, d, pool);
  });
  const [last, setLast] = useState<RoundResult | null>(null);
  const [chosen, setChosen] = useState<StatKey | null>(null);
  const [banner, setBanner] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [fact, setFact] = useState('');
  const busy = useRef(false);
  const { width: winW, height: winH } = useWindowDimensions();

  const myId = state.player[0];
  const foeId = state.riki[0];
  const streakGoal = level.goal === '3-zaredom';
  const over = isOver(state) || (streakGoal && winStreakAt(state.history) !== null);

  // Riki bira kad je na potezu
  useEffect(() => {
    if (state.turn !== 'riki' || banner || over || chosen) return;
    const t = setTimeout(() => pick(rikiPick(state, CARDS, rng)), 950);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, banner, over, chosen]);

  function pick(stat: StatKey) {
    if (busy.current || over) return;
    busy.current = true;
    vibrate.hit();
    setChosen(stat);
    setTimeout(() => {
      const { state: next, result } = playRound(state, stat, CARDS, rng);
      setLast(result);
      onRound?.(result);
      if (result.outcome === 'player') {
        setConfettiKey((v) => v + 1);
        vibrate.success();
      } else if (result.outcome === 'riki') {
        vibrate.warning();
      }
      const factCard = result.outcome === 'riki' ? result.rikiCard : rng() < 0.5 ? result.playerCard : result.rikiCard;
      setFact(`${CARDS[factCard].ime.bs}: ${randomFact(factCard)}`);
      setState(next);
      setBanner(true);
      busy.current = false;
    }, 700);
  }

  function next() {
    setBanner(false);
    setChosen(null);
    if (over) {
      const seen = [...new Set(state.history.flatMap((r) => [r.playerCard, r.rikiCard]))];
      setTimeout(() => onFinish(streakGoal ? streakOutcome(state) : duelOutcome(state), seen), 240);
    }
  }

  if (!myId && !banner) return null;

  const shownMine = banner && last ? last.playerCard : myId;
  const shownFoe = banner && last ? last.rikiCard : foeId;
  const mine = CARDS[shownMine];
  const outcomeFor = (k: StatKey) => {
    if (!banner || !last || last.stat !== k || last.outcome === 'draw') return null;
    return last.outcome === 'player' ? 'win' : 'lose';
  };

  const badge =
    last?.outcome === 'player'
      ? { text: 'Osvojio si!', color: colors.leaf }
      : last?.outcome === 'riki'
        ? { text: 'Riki uzima', color: colors.coral }
        : { text: 'Neriješeno — karte idu u kasu', color: colors.inkSoft };

  const rikiPose: Pose = banner && last ? (last.outcome === 'riki' ? 'riki-moje' : last.outcome === 'player' ? 'riki-ljut' : 'riki-laze') : 'riki-laze';
  const vaskePose: Pose = banner && last ? (last.outcome === 'player' ? 'vaske-slavi' : last.outcome === 'riki' ? 'vaske-tuzan' : 'vaske-iznenadjen') : 'vaske-ohrabruje';
  const hint = banner ? '' : state.turn === 'player' ? (chosen ? 'Da vidimo…' : 'Tvoj potez! Izaberi osobinu.') : 'Riki bira osobinu…';

  // veličine po ekranu telefona (concept-art/duel-v1.png)
  const W = Math.min(winW, 520);
  const cardW = Math.min(W - 32, 360);
  const extra = (header ? 64 : 0) + (streakGoal ? 22 : 0) + (state.pot.length ? 20 : 0);
  const statRows = Math.ceil(level.stats.length / 2);
  const artH = Math.max(110, Math.min(300, winH - 470 - extra - statRows * 58));

  return (
    <ImageBackground source={UI.homeBg} style={styles.bg} imageStyle={styles.bgImage} resizeMode="cover">
      <View style={styles.dim} pointerEvents="none" />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.bar}>
          <Pressable onPress={onExit} style={styles.exit}>
            <Ionicons name="close" size={22} style={styles.exitText} />
          </Pressable>
          <View style={styles.roundPill}>
            <Text style={styles.round} numberOfLines={1}>
              {label ?? `Nivo ${level.id}`} · Runda {Math.min(state.round + (banner ? 0 : 1), 12)}/12
            </Text>
          </View>
          <View style={{ width: 42 }} />
        </View>
        {level.lowerWins && <Text style={styles.rule}>MALI SU JAKI — manji broj pobjeđuje!</Text>}

        {header}
        {streakGoal && (
          <Text style={styles.goal}>
            Cilj: 3 osvojene runde zaredom · niz{' '}
            {[0, 1, 2].map((i) => (
              <Ionicons key={i} name={i < Math.min(3, currentStreak(state.history)) ? 'ellipse' : 'ellipse-outline'} size={13} color={i < Math.min(3, currentStreak(state.history)) ? colors.leaf : '#fff'} />
            ))}
          </Text>
        )}
        <TensionBar you={state.player.length} them={state.riki.length} />
        {state.pot.length > 0 && <Text style={styles.pot}>U kasi: {state.pot.length} karte</Text>}

        <View style={styles.rikiRow}>
          <View style={styles.rikiSide}>
            <Lik who="riki" pose={rikiPose} size={124} />
            <View style={styles.sign}>
              <Text style={styles.signText}>RIKI</Text>
            </View>
          </View>
          {shownFoe && <FoeCard cardId={shownFoe} revealedStat={banner && last ? last.stat : chosen} />}
        </View>

        <View style={[styles.myCard, { width: cardW }]}>
          <View>
            <Portret id={shownMine} size={cardW - 20} height={artH} radius={14} />
            <View style={[styles.gem, { backgroundColor: RARITY_COLOR[mine.rijetkost] }]}>
              <Text style={styles.gemText}>◆</Text>
            </View>
            <View style={styles.deck}>
              <Text style={styles.deckText}><Ionicons name="layers" size={14} /> {state.player.length}</Text>
            </View>
          </View>
          <View style={styles.namePlate}>
            <Ionicons name="paw" size={14} color="#4A2A10" style={styles.namePaw} />
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={styles.myName} numberOfLines={1}>{mine.ime.bs.toUpperCase()}</Text>
              <Text style={styles.myHome} numberOfLines={1}>{regionLabel(mine)}</Text>
            </View>
            <Ionicons name="paw" size={14} color="#4A2A10" style={styles.namePaw} />
          </View>
          <View style={styles.stats}>
            {level.stats.map((k) => (
              <StatTile
                key={k}
                stat={k}
                value={mine.stats[k]}
                disabled={banner || !!chosen || state.turn !== 'player'}
                dimmed={(chosen !== null || (banner && !!last)) && (last?.stat ?? chosen) !== k}
                outcome={outcomeFor(k)}
                onPress={() => state.turn === 'player' && !chosen && pick(k)}
              />
            ))}
          </View>
        </View>

        <View style={styles.vaskeRow}>
          {hint ? (
            <View style={styles.hintBubble}>
              <Text style={styles.hintText}>{hint}</Text>
            </View>
          ) : <View style={{ flex: 1 }} />}
          <Lik who="vaske" pose={vaskePose} size={100} />
        </View>
      </SafeAreaView>

      <FactBanner
        visible={banner}
        badgeText={badge.text}
        badgeColor={badge.color}
        scoreText={
          last ? `${STAT_INFO[last.stat].label}: ${fmt(last.playerValue)} naspram ${fmt(last.rikiValue)} ${STAT_INFO[last.stat].unit}` : ''
        }
        whyText={
          last && last.outcome !== 'draw'
            ? explainWin(last.outcome === 'player' ? last.playerCard : last.rikiCard, last.stat, level.lowerWins)
            : 'Isti broj — niko ne pobjeđuje. Kasu uzima pobjednik sljedeće runde.'
        }
        factText={fact}
        nextLabel={over ? 'Vidi rezultat' : 'Dalje'}
        onNext={next}
      />

      <Confetti burstKey={confettiKey} />
    </ImageBackground>
  );
}

const TILE: Record<StatKey, { bg: string; edge: string }> = {
  brzina: { bg: '#2456A6', edge: '#163A75' },
  tezina: { bg: '#C9353B', edge: '#8E1F24' },
  duzina: { bg: '#1F7FA8', edge: '#13587A' },
  zivot: { bg: '#7A45B8', edge: '#542C85' },
};

function StatTile({
  stat,
  value,
  outcome,
  dimmed,
  disabled,
  onPress,
}: {
  stat: StatKey;
  value: number;
  outcome: 'win' | 'lose' | null;
  dimmed?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const pressed = useSharedValue(0);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: pressed.value * 3 }] }));
  const c = TILE[stat];
  const ring = outcome === 'win' ? colors.leaf : outcome === 'lose' ? colors.coral : 'rgba(255,255,255,0.55)';
  return (
    <Pressable
      disabled={disabled}
      style={styles.tileWrap}
      onPressIn={() => (pressed.value = withTiming(1, { duration: 60 }))}
      onPressOut={() => (pressed.value = withTiming(0, { duration: 80 }))}
      onPress={onPress}
    >
      <Animated.View
        style={[
          styles.tile,
          style,
          { backgroundColor: c.bg, shadowColor: c.edge, borderColor: ring, opacity: dimmed ? 0.4 : 1 },
          outcome && { borderWidth: 4 },
        ]}
      >
        <View style={styles.tileIcon}>
          <Ionicons name={STAT_INFO[stat].icon} size={20} color="#4A2A10" />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.tileLabel} numberOfLines={1}>{STAT_INFO[stat].label}</Text>
          <Text style={styles.tileValue} numberOfLines={1}>
            {fmt(value)}
            <Text style={styles.tileUnit}> {STAT_INFO[stat].unit}</Text>
          </Text>
        </View>
        {outcome && <Ionicons name={outcome === 'win' ? 'checkmark' : 'close'} size={22} style={styles.tileMark} />}
      </Animated.View>
    </Pressable>
  );
}

const outline = { textShadowColor: 'rgba(0,0,0,0.45)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 2 };

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#2C8FA6' },
  bgImage: { width: '100%', height: '100%' },
  dim: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: 'rgba(8,40,52,0.18)' },
  safe: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingTop: 6, paddingBottom: 8, gap: 8 },
  exit: {
    width: 42, height: 42, borderRadius: 12, backgroundColor: colors.coral, borderWidth: 3, borderColor: '#fff',
    alignItems: 'center', justifyContent: 'center', shadowColor: colors.coralDark, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 1, shadowRadius: 0,
  },
  exitText: { color: '#fff' },
  roundPill: {
    flex: 1, alignItems: 'center', backgroundColor: '#1F5FA8', borderRadius: 999, borderWidth: 3, borderColor: '#fff', paddingVertical: 5, paddingHorizontal: 10,
  },
  round: { fontFamily: fonts.displayBold, fontSize: 16, color: '#fff', ...outline },
  rule: {
    alignSelf: 'center', fontFamily: fonts.bodyBlack, fontSize: 12, color: '#5A3B00', backgroundColor: colors.gold,
    borderRadius: 999, paddingHorizontal: 12, paddingVertical: 3, overflow: 'hidden', marginBottom: 6,
  },
  goal: { alignSelf: 'center', fontFamily: fonts.bodyBlack, fontSize: 13, color: '#fff', marginBottom: 6, ...outline },
  pot: { alignSelf: 'center', fontFamily: fonts.bodyBlack, fontSize: 12, color: '#5A3B00', backgroundColor: colors.gold, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2, overflow: 'hidden', marginTop: -4, marginBottom: 4 },
  rikiRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 18, paddingHorizontal: 16, marginBottom: 8 },
  rikiSide: { alignItems: 'center' },
  sign: {
    marginTop: -14, backgroundColor: '#B9824A', borderWidth: 3, borderColor: '#6B4220', borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 2, transform: [{ rotate: '-3deg' }],
  },
  signText: { fontFamily: fonts.displayBold, fontSize: 17, color: '#3E2410', letterSpacing: 1 },
  myCard: {
    alignSelf: 'center', backgroundColor: '#FFC93C', borderRadius: 22, borderWidth: 4, borderColor: '#FFE9A3', padding: 6,
    shadowColor: '#B97A00', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 1, shadowRadius: 0, elevation: 8,
  },
  gem: {
    position: 'absolute', left: -4, top: -4, width: 34, height: 34, borderRadius: 10, borderWidth: 3, borderColor: '#FFE9A3',
    alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '45deg' }],
  },
  gemText: { color: '#fff', fontSize: 14, transform: [{ rotate: '-45deg' }] },
  deck: { position: 'absolute', right: 6, top: 6, backgroundColor: 'rgba(14,42,36,0.7)', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 2 },
  deckText: { fontFamily: fonts.bodyBlack, fontSize: 12, color: '#fff' },
  namePlate: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFDB6E', borderRadius: 12, borderWidth: 2, borderColor: '#E0A21C',
    marginTop: -16, marginHorizontal: 10, paddingHorizontal: 10, paddingVertical: 3,
  },
  namePaw: { opacity: 0.6 },
  myName: { fontFamily: fonts.displayBold, fontSize: 21, color: colors.plaque, letterSpacing: 0.5 },
  myHome: { fontFamily: fonts.bodyBlack, fontSize: 11, color: colors.wood, marginTop: -3 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 7 },
  tileWrap: { flexGrow: 1, flexBasis: '46%' },
  tile: {
    flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 14, borderWidth: 2, paddingVertical: 6, paddingHorizontal: 7,
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 1, shadowRadius: 0, elevation: 4,
  },
  tileIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  tileLabel: { fontFamily: fonts.bodyBlack, fontSize: 11.5, color: 'rgba(255,255,255,0.92)' },
  tileValue: { fontFamily: fonts.displayBold, fontSize: 20, color: '#fff', ...outline },
  tileUnit: { fontFamily: fonts.bodyBlack, fontSize: 11, color: 'rgba(255,255,255,0.85)' },
  tileMark: { color: '#fff', ...outline },
  vaskeRow: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 14, marginTop: 'auto', gap: 4 },
  hintBubble: {
    flex: 1, backgroundColor: colors.paper, borderRadius: 16, borderWidth: 3, borderColor: colors.wood, paddingVertical: 8, paddingHorizontal: 12, marginBottom: 12,
  },
  hintText: { fontFamily: fonts.displayBold, fontSize: 15, color: colors.plaque, textAlign: 'center' },
});
