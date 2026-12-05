// Početni ekran po konceptu (concept-art/home-screen-v1.png): scena rijeke, logo, Vaske na stijeni,
// Riki viri, dnevna staza kao okrugli bedževi lijevo, napredak regije, AVANTURA, donja navigacija.

import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Image, ImageBackground, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { colors, fonts, radii } from '../theme';
import { Vaske, SpeechBubble } from '../components/Vaske';
import { Lik } from '../components/Lik';
import { ChunkyButton } from '../components/ChunkyButton';
import { TopHud } from '../components/TopHud';
import { UI, ICON, type IconName } from '../components/ui';
import { useGame } from '../state/game';
import { EPISODES, BOSS } from '../engine/levels';
import { DAILY_STEPS, canClaim, dailyFor, type DailyStep } from '../engine/daily';
import { dayKey } from '../engine/knowledge';
import { CARDS } from '../game/display';

const ALL_LEVELS = [...EPISODES.flatMap((e) => e.levels.map((l) => l.id)), BOSS.id];
const STEP_ICON: Record<DailyStep, IconName> = { ulaz: 'skrinja', skrinja: 'kalendar', bonus: 'trofej' };

export function HomeScreen({
  onAdventure,
  onAlbum,
  onHabitat,
  onPlayroom,
}: {
  onAdventure: () => void;
  onAlbum: () => void;
  onHabitat: () => void;
  onPlayroom: () => void;
}) {
  const daily = dailyFor(useGame((s) => s.daily), dayKey(Date.now()));
  const claimDaily = useGame((s) => s.claimDaily);
  const [prize, setPrize] = React.useState('');
  const claim = (step: DailyStep) => {
    const p = claimDaily(step);
    if (!p) return;
    const bits = [`+${p.shells} 🐚`, p.fish ? `+${p.fish} 🐟` : '', p.pearls ? `+${p.pearls} ⚪` : '', p.card ? `karta: ${CARDS[p.card].ime.bs}` : ''];
    setPrize(`🎁 ${bits.filter(Boolean).join(' · ')}`);
  };
  const levels = useGame((s) => s.levels);
  const cards = useGame((s) => s.cards);
  const reset = useGame((s) => s.reset);
  const habitatOpen = useGame((s) => s.chestsOpened.includes(EPISODES[0].id));
  const done = ALL_LEVELS.filter((id) => id in levels).length;
  const epIndex = EPISODES.findIndex((e) => !e.levels.every((l) => l.id in levels));
  const saved = BOSS.id in levels;
  const where = epIndex === -1 ? (saved ? 'Balkan je spašen!' : 'Šef Balkana') : `Epizoda ${EPISODES[epIndex].number}: ${EPISODES[epIndex].title.bs}`;
  const owned = Object.values(cards).filter((c) => c.status === 'imam').length;
  const first = done === 0;
  const { width: winW } = useWindowDimensions();
  const logoW = Math.min(280, Math.min(winW, 520) * 0.58);

  return (
    <ImageBackground source={UI.homeBg} style={styles.bg} imageStyle={styles.bgImage} resizeMode="cover">
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <TopHud />

        <Pressable onLongPress={reset} delayLongPress={1500} style={styles.logoWrap}>
          <Image source={UI.logo} style={{ width: logoW, height: (logoW * 359) / 720 }} resizeMode="contain" />
        </Pressable>

        <View style={styles.scene}>
          <View style={styles.badges}>
            {DAILY_STEPS.map((st) => {
              const got = daily.claimed.includes(st.id);
              const ready = canClaim(daily, st.id);
              return (
                <Badge
                  key={st.id}
                  icon={STEP_ICON[st.id]}
                  label={got ? '✓ uzeto' : ready ? 'Otvori!' : st.games ? `${st.games}. igra` : st.prize}
                  ready={ready}
                  got={got}
                  onPress={() => claim(st.id)}
                />
              );
            })}
          </View>

          {!saved && (
            <View style={styles.riki} pointerEvents="none">
              <Lik who="riki" pose="riki-laze" size={96} />
            </View>
          )}

          <View style={styles.sign} pointerEvents="none">
            <Text style={styles.signText}>BALKAN</Text>
          </View>

          <View style={styles.stage}>
            <View style={styles.bubbleWrap}>
              <SpeechBubble
                text={
                  first
                    ? 'Zdravo! Ja sam Vaske. Riki je zamutio našu rijeku — hoćeš da mi pomogneš?'
                    : saved
                      ? 'Uspjeli smo! Balkan je opet živ. Hvala ti!'
                      : 'Hej! Nastavljamo gdje smo stali?'
                }
              />
            </View>
            <Vaske mood={saved ? 'happy' : 'idle'} size={150} />
          </View>
        </View>

        {prize ? <Text style={styles.prize}>{prize}</Text> : null}

        <View style={styles.progress}>
          <Text style={styles.progressTitle} numberOfLines={1}>Balkan · {where}</Text>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${(done / ALL_LEVELS.length) * 100}%` }]} />
          </View>
          <Text style={styles.progressSub}>
            {done}/{ALL_LEVELS.length} nivoa · {owned} karata u Atlasu
          </Text>
        </View>

        <ChunkyButton label="AVANTURA" icon="🗺️" onPress={onAdventure} variant="sun" style={styles.play} />

        <View style={styles.nav}>
          <NavItem icon="album" label="ALBUM" onPress={onAlbum} />
          <NavItem icon="staniste" label="STANIŠTE" onPress={onHabitat} locked={!habitatOpen} />
          <NavItem icon="igraonica" label="IGRAONICA" onPress={onPlayroom} />
          <NavItem icon="trofej" label="ARENA" locked soon />
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

function Badge({ icon, label, ready, got, onPress }: { icon: IconName; label: string; ready: boolean; got: boolean; onPress: () => void }) {
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = ready ? withRepeat(withSequence(withTiming(1.08, { duration: 600 }), withTiming(1, { duration: 600 })), -1) : withTiming(1);
  }, [ready, pulse]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  return (
    <Pressable disabled={!ready} onPress={onPress}>
      <Animated.View style={[styles.badge, style]}>
        <View style={[styles.badgeCircle, ready && styles.badgeReady, got && styles.badgeGot]}>
          <Image source={ICON[icon]} style={[styles.badgeIcon, !ready && !got && { opacity: 0.55 }]} />
        </View>
        <Text style={[styles.badgeLabel, ready && styles.badgeLabelReady]} numberOfLines={1}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

function NavItem({ icon, label, onPress, locked, soon }: { icon: IconName; label: string; onPress?: () => void; locked?: boolean; soon?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={styles.navItem}>
      <Image source={ICON[icon]} style={[styles.navIcon, locked && { opacity: 0.45 }]} />
      {locked && <Text style={styles.lock}>🔒</Text>}
      <Text style={[styles.navLabel, locked && { color: colors.inkSoft }]}>{soon ? 'USKORO' : label}</Text>
    </Pressable>
  );
}

const BROWN = '#8A5A2B';
const CREAM = '#FFF8EC';
const outline = { textShadowColor: 'rgba(60,30,0,0.75)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 2 };

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#2C8FA6' },
  bgImage: { width: '100%', height: '100%' },
  safe: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  logoWrap: { alignItems: 'center', marginTop: 2 },
  scene: { flex: 1, minHeight: 250 },
  badges: { position: 'absolute', left: 8, top: 4, gap: 8, zIndex: 2 },
  badge: { alignItems: 'center', width: 74 },
  badgeCircle: {
    width: 58, height: 58, borderRadius: 29, backgroundColor: '#1F5FA8', borderWidth: 3, borderColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
  },
  badgeReady: { borderColor: colors.gold, backgroundColor: '#2A78CF' },
  badgeGot: { backgroundColor: '#2E8B57' },
  badgeIcon: { width: 44, height: 44, resizeMode: 'contain' },
  badgeLabel: {
    marginTop: -8, fontFamily: fonts.bodyBlack, fontSize: 10.5, color: '#fff', backgroundColor: '#17457A',
    borderRadius: radii.pill, paddingHorizontal: 7, paddingVertical: 2, overflow: 'hidden', borderWidth: 1.5, borderColor: '#fff',
  },
  badgeLabelReady: { backgroundColor: colors.sunDark },
  riki: { position: 'absolute', right: -6, top: '22%', transform: [{ rotate: '-6deg' }] },
  sign: {
    position: 'absolute', right: 10, bottom: '12%', backgroundColor: '#B9824A', borderWidth: 3, borderColor: '#6B4220',
    borderRadius: 10, paddingHorizontal: 12, paddingVertical: 5, transform: [{ rotate: '4deg' }],
  },
  signText: { fontFamily: fonts.displayBold, fontSize: 17, color: '#3E2410', letterSpacing: 1 },
  stage: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  bubbleWrap: { flexDirection: 'row', width: '62%', marginLeft: '22%', marginBottom: 2 },
  prize: {
    alignSelf: 'center', fontFamily: fonts.bodyBlack, fontSize: 13, color: '#5A3B00', backgroundColor: colors.gold,
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: radii.pill, overflow: 'hidden', marginBottom: 6,
  },
  progress: { marginHorizontal: 16, backgroundColor: CREAM, borderRadius: radii.md, borderWidth: 3, borderColor: BROWN, padding: 10, gap: 6 },
  progressTitle: { fontFamily: fonts.displayBold, fontSize: 16, color: '#4A2E12' },
  track: { height: 14, backgroundColor: '#E2D3B8', borderRadius: radii.pill, overflow: 'hidden', borderWidth: 1.5, borderColor: '#C9B08A' },
  fill: { height: '100%', backgroundColor: colors.leaf },
  progressSub: { fontFamily: fonts.bodyBlack, fontSize: 12, color: '#7A5A3A' },
  play: { marginHorizontal: 34, marginTop: 10 },
  nav: {
    flexDirection: 'row', margin: 10, marginTop: 12, backgroundColor: CREAM, borderRadius: radii.md, borderWidth: 3,
    borderColor: BROWN, paddingVertical: 4,
  },
  navItem: { flex: 1, alignItems: 'center', paddingVertical: 2 },
  navIcon: { width: 46, height: 46, resizeMode: 'contain' },
  lock: { position: 'absolute', top: 0, right: '22%', fontSize: 14 },
  navLabel: { fontFamily: fonts.displayBold, fontSize: 12, color: '#4A2E12', ...outline, textShadowColor: 'transparent' },
});
