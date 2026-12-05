// Stranica igrača (tap na nivo u gornjoj traci): avatar, ime, nivo i napredak do sljedećeg,
// statistika, izbor avatara (od karata koje igrač ima) i okvira ("skinovi" koji se otključavaju nivoom).
// Stil igre: zamućena pozadina, daske, unutra pergament (gore poderan, dolje ravan).

import React from 'react';
import { View, StyleSheet, ScrollView, ImageBackground, Pressable } from 'react-native';
import { Text } from '../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TopHud } from '../components/TopHud';
import { Plank, PlankCard, PlankTitle, PLANK, plankText } from '../components/Plank';
import { Surface } from '../components/Surface';
import { Portret } from '../components/Portret';
import { withIcons } from '../components/IconText';
import { UI } from '../components/ui';
import { colors, fonts } from '../theme';
import { useGame } from '../state/game';
import { vibrate } from '../state/settings';
import { levelFromXp } from '../engine/economy';
import { EPISODES, BOSS } from '../engine/levels';
import { CARDS } from '../game/display';
import { FRAMES, frameOf } from '../game/profile';

const ALL_LEVELS = [...EPISODES.flatMap((e) => e.levels.map((l) => l.id)), BOSS.id];

export function PlayerScreen({ onBack }: { onBack: () => void }) {
  const nickname = useGame((s) => s.nickname);
  const xp = useGame((s) => s.xp);
  const cards = useGame((s) => s.cards);
  const levels = useGame((s) => s.levels);
  const avatar = useGame((s) => s.avatar) ?? 'vidra';
  const frameId = useGame((s) => s.frame) ?? 'drvo';
  const setAvatar = useGame((s) => s.setAvatar);
  const setFrame = useGame((s) => s.setFrame);

  const lvl = levelFromXp(xp);
  const frame = frameOf(frameId);
  const owned = Object.entries(cards)
    .filter(([, c]) => c.status === 'imam')
    .map(([id]) => id);
  const avatars = ['vidra', ...owned.filter((id) => id !== 'vidra')];
  const done = ALL_LEVELS.filter((id) => id in levels).length;
  const stars = Object.values(levels).reduce<number>((a, b) => a + b, 0);

  return (
    <ImageBackground source={UI.homeBg} style={styles.bg} imageStyle={styles.bgImage} resizeMode="cover" blurRadius={8}>
      <View style={styles.shade} />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <TopHud />
        <ScrollView contentContainerStyle={styles.list}>
          <PlankTitle title="IGRAČ" onBack={onBack} />

          {/* glavna kartica: pergament sa poderanim ivicama na dasci */}
          <Plank radius={18}>
            <View style={{ padding: PLANK.inset }}>
              <Surface texture="parchment" style={styles.hero}>
                <Plank radius={64} edge={frame.edge} style={styles.avatarRing}>
                  <View style={styles.avatarPad}>
                    <Portret id={avatar} size={112} radius={56} />
                  </View>
                </Plank>
                <Text style={styles.name} numberOfLines={1}>{nickname || 'Istraživač'}</Text>
                <Plank radius={10}>
                  <Text style={styles.levelTag}>NIVO {lvl.level}</Text>
                </Plank>
                <View style={styles.xpTrack}>
                  <View style={[styles.xpFill, { width: `${Math.max(4, (lvl.into / lvl.need) * 100)}%` }]} />
                </View>
                <Text style={styles.xpText}>
                  {withIcons(`Još ${lvl.need - lvl.into} ⭐ do nivoa ${lvl.level + 1}`, 14)}
                </Text>
              </Surface>
            </View>
          </Plank>

          <Plank radius={16}>
            <View style={styles.statsRow}>
              <Stat value={`${owned.length}`} label="KARTE" />
              <Stat value={`${done}/${ALL_LEVELS.length}`} label="NIVOI" />
              <Stat value={`${stars}`} label="ZVJEZDICE" />
            </View>
          </Plank>

          <PlankCard innerStyle={styles.inner}>
            <Text style={styles.title}>Avatar</Text>
            <View style={styles.grid}>
              {avatars.map((id) => {
                const on = id === avatar;
                return (
                  <Pressable
                    key={id}
                    accessibilityLabel={CARDS[id]?.ime.bs ?? id}
                    onPress={() => {
                      vibrate.tap();
                      setAvatar(id);
                    }}
                    style={styles.pick}
                  >
                    <Plank radius={34} edge={on ? colors.gold : undefined} style={styles.pickRing}>
                      <View style={styles.pickPad}>
                        <Portret id={id} size={56} radius={28} />
                      </View>
                    </Plank>
                    <Text style={[styles.pickLabel, on && styles.pickOn]} numberOfLines={1}>
                      {id === 'vidra' ? 'Vaske' : CARDS[id]?.ime.bs ?? id}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.hint}>Nove avatare dobijaš sa novim kartama u Atlasu.</Text>
          </PlankCard>

          <PlankCard innerStyle={styles.inner}>
            <Text style={styles.title}>Okvir</Text>
            <View style={styles.grid}>
              {FRAMES.map((f) => {
                const locked = lvl.level < f.level;
                const on = f.id === frame.id;
                return (
                  <Pressable
                    key={f.id}
                    disabled={locked}
                    accessibilityLabel={locked ? `${f.name}, otključava se na nivou ${f.level}` : f.name}
                    onPress={() => {
                      vibrate.tap();
                      setFrame(f.id);
                    }}
                    style={[styles.pick, locked && styles.locked]}
                  >
                    <Plank radius={34} edge={f.edge} style={[styles.pickRing, on && styles.frameOn]}>
                      <View style={styles.pickPad}>
                        <Portret id={avatar} size={56} radius={28} />
                      </View>
                    </Plank>
                    <Text style={[styles.pickLabel, on && styles.pickOn]} numberOfLines={1}>
                      {locked ? `Nivo ${f.level}` : f.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.hint}>Novi okviri se otključavaju kako rasteš u nivou.</Text>
          </PlankCard>
        </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <Surface texture="parchmentCardFlat" style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Surface>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#2C8FA6' },
  bgImage: { width: '100%', height: '100%' },
  shade: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(10,20,15,0.18)' },
  safe: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  list: { padding: 14, gap: 14, paddingBottom: 30 },
  hero: { alignItems: 'center', paddingTop: 22, paddingBottom: 18, paddingHorizontal: 16, gap: 8 },
  avatarRing: { marginBottom: 2 },
  avatarPad: { padding: 6 },
  name: { fontFamily: fonts.displayBold, fontSize: 26, color: PLANK.edge },
  levelTag: { fontFamily: fonts.displayBold, fontSize: 15, letterSpacing: 1, paddingHorizontal: 14, paddingVertical: 4, ...plankText },
  xpTrack: { alignSelf: 'stretch', marginHorizontal: 18, height: 12, borderRadius: 6, backgroundColor: 'rgba(74,42,16,0.25)', borderWidth: 1.5, borderColor: 'rgba(74,42,16,0.55)', overflow: 'hidden', marginTop: 4 },
  xpFill: { height: '100%', backgroundColor: colors.sun, borderRadius: 6 },
  xpText: { fontFamily: fonts.bodyBlack, fontSize: 13, color: '#7A5A3A' },
  statsRow: { flexDirection: 'row', gap: PLANK.inset, padding: PLANK.inset },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 10, borderWidth: 1.5, borderColor: 'rgba(74,42,16,0.55)' },
  statValue: { fontFamily: fonts.displayBold, fontSize: 22, color: PLANK.edge },
  statLabel: { fontFamily: fonts.displayBold, fontSize: 11, letterSpacing: 0.5, color: colors.plaque },
  inner: { padding: 14, gap: 10 },
  title: { fontFamily: fonts.displayBold, fontSize: 20, color: PLANK.edge },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pick: { width: 64, alignItems: 'center', gap: 4 },
  pickRing: {},
  pickPad: { padding: 4 },
  frameOn: { transform: [{ scale: 1.08 }] },
  pickLabel: { fontFamily: fonts.bodyBlack, fontSize: 11.5, color: '#7A5A3A' },
  pickOn: { color: PLANK.edge, textDecorationLine: 'underline' },
  locked: { opacity: 0.45 },
  hint: { fontFamily: fonts.bodyBlack, fontSize: 12.5, color: '#7A5A3A' },
});
