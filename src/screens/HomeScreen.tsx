// Početni ekran po konceptu (concept-art/home-screen-v1.png): scena rijeke, logo, Vaske na stijeni,
// Riki viri, dnevna staza kao okrugli bedževi lijevo, napredak regije, AVANTURA, donja navigacija.

import React, { useEffect } from 'react';
import { View, StyleSheet, Pressable, Image, ImageBackground, useWindowDimensions } from 'react-native';
import { Text } from '../components/AppText';
import { Logo } from '../components/Logo';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withSequence, withTiming, withDelay } from 'react-native-reanimated';
import { colors, fonts } from '../theme';
import { Vaske, SpeechBubble } from '../components/Vaske';
import { Lik } from '../components/Lik';
import { Plank, PlankButton, plankText, PLANK } from '../components/Plank';
import { TopHud } from '../components/TopHud';
import { UI, ICON, type IconName } from '../components/ui';
import { Surface } from '../components/Surface';
import type { TokenItem } from '../components/Token';
import { RewardFlow, type Reward } from '../components/three/RewardFlow';
import type { ChestKind } from '../components/three/ChestScene';
import { NameModal } from '../components/NameModal';
import { useGame } from '../state/game';
import { EPISODES, BOSS } from '../engine/levels';
import { dailyFor, readyCount, type DailyStep } from '../engine/daily';
import { DailyRewardsModal } from '../components/DailyRewardsModal';
import { dayKey } from '../engine/knowledge';

const ALL_LEVELS = [...EPISODES.flatMap((e) => e.levels.map((l) => l.id)), BOSS.id];
// koja škrinja se otvara za koji korak dnevne nagrade
const STEP_CHEST: Record<DailyStep, ChestKind> = { ulaz: 'drvena', skrinja: 'srebrna', bonus: 'zlatna' };

// Kamen u sredini rijeke na pozadini home-bg (688×1024): gdje mu je vrh, u dijelovima slike.
// Vaske stoji na njemu na svakoj veličini ekrana (pozadina je "cover", pa se računa isto kao ona).
const BG = { w: 688, h: 1024 };
const ROCK = { x: 0.49, y: 0.69 }; // sredina gornje ravni kamena
const VASKE_SIZE = 150; // širina; visina slike je 1.25× (stopala su na samom dnu slike)
const BUBBLE_MS = 3000; // balon se skloni poslije 3 s

export function HomeScreen({
  onAdventure,
  onAlbum,
  onHabitat,
  onPlayroom,
  onSettings,
  onProfile,
}: {
  onAdventure: () => void;
  onAlbum: () => void;
  onHabitat: () => void;
  onPlayroom: () => void;
  onSettings: () => void;
  onProfile: () => void;
}) {
  const nickname = useGame((s) => s.nickname);
  const daily = dailyFor(useGame((s) => s.daily), dayKey(Date.now()));
  const claimDaily = useGame((s) => s.claimDaily);
  const [reward, setReward] = React.useState<Reward | null>(null);
  const [dailyOpen, setDailyOpen] = React.useState(false);
  const claim = (step: DailyStep) => {
    const p = claimDaily(step);
    if (!p) return;
    setDailyOpen(false);
    const items: TokenItem[] = [{ n: p.shells, icon: 'skoljka' }];
    if (p.fish) items.push({ n: p.fish, icon: 'ribica' });
    if (p.pearls) items.push({ n: p.pearls, icon: 'biser' });
    setReward({ kind: STEP_CHEST[step], title: 'Tvoja nagrada je…', items, cards: p.card ? [p.card] : [] });
  };
  const levels = useGame((s) => s.levels);
  const reset = useGame((s) => s.reset);
  const habitatOpen = useGame((s) => s.chestsOpened.includes(EPISODES[0].id));
  const done = ALL_LEVELS.filter((id) => id in levels).length;
  const saved = BOSS.id in levels;
  const first = done === 0;
  const win = useWindowDimensions();
  // Stvarna veličina pozadine: na Androidu visina prozora nije ista kao visina ekrana na kojem se
  // crta pozadina, pa bi Vaske stajao na zadnjoj ivici kamena umjesto na sredini.
  const [bgSize, setBgSize] = React.useState<{ w: number; h: number } | null>(null);
  const winW = bgSize?.w ?? win.width;
  const winH = bgSize?.h ?? win.height;
  const bgScale = Math.max(winW / BG.w, winH / BG.h);
  const rockX = ROCK.x * BG.w * bgScale - (BG.w * bgScale - winW) / 2;
  const rockY = ROCK.y * BG.h * bgScale - (BG.h * bgScale - winH) / 2;
  const vaskeH = VASKE_SIZE * 1.25;
  const vaskeTop = rockY - vaskeH;
  const bubbleW = Math.min(200, winW * 0.52);
  // balon između bedževa lijevo i Rikija desno
  const bubbleLeft = Math.max(84, Math.min(rockX - bubbleW / 2 + 20, winW - bubbleW - 88));
  const logoW = Math.min(280, Math.min(winW, 520) * 0.58);

  return (
    <ImageBackground
      source={UI.homeBg}
      style={styles.bg}
      imageStyle={styles.bgImage}
      resizeMode="cover"
      onLayout={(e) => setBgSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <TopHud onSettings={onSettings} onProfile={onProfile} />

        <Pressable onLongPress={reset} delayLongPress={1500} style={styles.logoWrap}>
          <Logo width={logoW} />
        </Pressable>

        <View style={styles.scene}>
          <View style={styles.badges}>
            <Badge icon="skrinja" label={'Dnevne\nnagrade'} count={readyCount(daily)} onPress={() => setDailyOpen(true)} />
          </View>

          {!saved && (
            <View style={styles.riki} pointerEvents="none">
              <Lik who="riki" pose="riki-laze" size={96} />
            </View>
          )}

        </View>



        <PlankButton
          label="AVANTURA"
          onPress={onAdventure}
          shine
          style={styles.play}
        />

        <Plank radius={18} style={styles.nav}>
          <View style={styles.navRow}>
            <NavItem icon="album" label="ALBUM" onPress={onAlbum} />
            <NavItem icon="staniste" label="STANIŠTE" onPress={onHabitat} locked={!habitatOpen} />
            <NavItem icon="igraonica" label="IGRAONICA" onPress={onPlayroom} />
            <NavItem icon="trofej" label="ARENA" locked soon />
          </View>
        </Plank>
      </SafeAreaView>
      {/* Vaske na kamenu i njegov balon (pozicija prema pozadini, ne prema rasporedu ekrana) */}
      <View style={[styles.vaske, { left: rockX - VASKE_SIZE / 2, top: vaskeTop }]} pointerEvents="none">
        <Vaske mood={saved ? 'happy' : 'idle'} size={VASKE_SIZE} still />
      </View>
      <TalkBubble
        left={bubbleLeft}
        bottom={winH - vaskeTop + 30}
        width={bubbleW}
        dotsX={Math.min(Math.max(rockX + 18 - bubbleLeft, 24), bubbleW - 24)}
        text={
          first
            ? 'Zdravo! Ja sam Vaske. Riki je zamutio našu rijeku — hoćeš da mi pomogneš?'
            : saved
              ? 'Uspjeli smo! Balkan je opet živ. Hvala ti!'
              : 'Hej! Nastavljamo gdje smo stali?'
        }
      />
      {dailyOpen && <DailyRewardsModal daily={daily} onOpen={claim} onClose={() => setDailyOpen(false)} />}
      {!nickname && <NameModal />}
      <RewardFlow
        reward={reward}
        onDone={() => setReward(null)}
      />
    </ImageBackground>
  );
}

// Vaskeov balon: tri kružića od balona prema njemu; poslije 3 s se sam skloni.
function TalkBubble({ text, left, bottom, width, dotsX }: { text: string; left: number; bottom: number; width: number; dotsX: number }) {
  const opacity = useSharedValue(0);
  useEffect(() => {
    opacity.set(withSequence(withTiming(1, { duration: 300 }), withDelay(BUBBLE_MS, withTiming(0, { duration: 450 }))));
  }, [opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View style={[styles.talk, { left, bottom, width }, style]} pointerEvents="none">
      <SpeechBubble text={text} />
      <View style={[styles.dot, { width: 14, height: 14, left: dotsX, bottom: -18 }]} />
      <View style={[styles.dot, { width: 10, height: 10, left: dotsX - 9, bottom: -32 }]} />
      <View style={[styles.dot, { width: 7, height: 7, left: dotsX - 16, bottom: -43 }]} />
    </Animated.View>
  );
}

// Dugme "Dnevne nagrade" lijevo: škrinja sa natpisom u dva reda; crveni bedž broji koliko je
// škrinja spremno za otvaranje (dugme pulsira dok ih ima).
function Badge({ icon, label, count, onPress }: { icon: IconName; label: string; count: number; onPress: () => void }) {
  const ready = count > 0;
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = ready ? withRepeat(withSequence(withTiming(1.08, { duration: 600 }), withTiming(1, { duration: 600 })), -1) : withTiming(1);
  }, [ready, pulse]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  return (
    <Pressable onPress={onPress} accessibilityLabel="Dnevne nagrade">
      <Animated.View style={[styles.badge, style]}>
        <Plank radius={29} edge={ready ? colors.gold : undefined}>
          <View style={styles.badgeRing}>
            <Surface texture="parchmentGlow" style={styles.badgeCircle}>
              <Image source={ICON[icon]} style={styles.badgeIcon} />
            </Surface>
          </View>
        </Plank>
        <Plank radius={12} edge={ready ? colors.gold : undefined} style={styles.badgeLabelWrap}>
          <Text style={styles.badgeLabel} numberOfLines={2}>{label}</Text>
        </Plank>
        {ready && (
          <View style={styles.count}>
            <Text style={styles.countText}>{count}</Text>
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

function NavItem({ icon, label, onPress, locked, soon }: { icon: IconName; label: string; onPress?: () => void; locked?: boolean; soon?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={styles.navItem}>
      <PlankTile>
          <Image source={ICON[icon]} style={[styles.navIcon, locked && { opacity: 0.45 }]} />
        {locked && <Image source={ICON.lokot} style={styles.lock} />}
        <Text style={[styles.navLabel, locked && { color: colors.inkSoft }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
          {soon ? 'USKORO' : label}
        </Text>
      </PlankTile>
    </Pressable>
  );
}

// Pergament pločica unutar donje daske — između pločica se vidi daska.
function PlankTile({ children }: { children: React.ReactNode }) {
  return <Surface texture="parchmentCardFlat" style={styles.tile}>{children}</Surface>;
}


const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#2C8FA6' },
  bgImage: { width: '100%', height: '100%' },
  safe: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  logoWrap: { alignItems: 'center', marginTop: 2 },
  scene: { flex: 1, minHeight: 250 },
  badges: { position: 'absolute', left: 8, top: 4, gap: 8, zIndex: 2 },
  badge: { alignItems: 'center', width: 74 },
  badgeRing: { padding: 4 },
  badgeCircle: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(74,42,16,0.6)' },
  badgeIcon: { width: 36, height: 36, resizeMode: 'contain' },
  badgeLabelWrap: { marginTop: -10 },
  badgeLabel: { fontFamily: fonts.bodyBlack, fontSize: 10.5, lineHeight: 12, textAlign: 'center', paddingHorizontal: 8, paddingVertical: 3, ...plankText },
  count: {
    position: 'absolute', top: -4, right: 2, minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 5,
    backgroundColor: '#E53935', borderWidth: 2.5, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
  },
  countText: { fontFamily: fonts.bodyBlack, fontSize: 13, lineHeight: 15, color: '#FFFFFF' },
  riki: { position: 'absolute', right: -6, top: '22%', transform: [{ rotate: '-6deg' }] },
  vaske: { position: 'absolute', width: VASKE_SIZE },
  talk: { position: 'absolute' },
  dot: { position: 'absolute', borderRadius: 99, backgroundColor: '#fff', borderWidth: 2, borderColor: 'rgba(74,42,16,0.55)' },
  play: { marginHorizontal: 30, marginTop: 10 },
  nav: { margin: 10, marginTop: 12 },
  navRow: { flexDirection: 'row', gap: PLANK.inset, padding: PLANK.inset },
  navItem: { flex: 1 },
  tile: { alignItems: 'center', paddingVertical: 4, borderRadius: 10, borderWidth: 1.5, borderColor: 'rgba(74,42,16,0.55)' },
  navIcon: { width: 42, height: 42, resizeMode: 'contain' },
  lock: { position: 'absolute', top: 2, right: 6, width: 16, height: 16, resizeMode: 'contain' },
  navLabel: { fontFamily: fonts.displayBold, fontSize: 11, letterSpacing: -0.2, color: colors.plaque },
});
