// Gornji panel: nivo igrača, ribice (sa tajmerom), školjke, biseri — ikonice iz assets/ui.

import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Image } from 'react-native';
import { ICON } from './ui';
import { colors, fonts, radii } from '../theme';
import { useGame } from '../state/game';
import { FISH_MAX, levelFromXp, msToNextFish } from '../engine/economy';

export function TopHud({ onBack }: { onBack?: () => void }) {
  const energy = useGame((s) => s.energy);
  const xp = useGame((s) => s.xp);
  const shells = useGame((s) => s.shells);
  const pearls = useGame((s) => s.pearls);
  const tick = useGame((s) => s.tick);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    tick();
    const t = setInterval(() => {
      tick();
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(t);
  }, [tick]);

  const lvl = levelFromXp(xp);
  const ms = msToNextFish(energy, now);
  const mm = Math.floor(ms / 60000);
  const ss = Math.floor((ms % 60000) / 1000);

  return (
    <View style={styles.row}>
      {onBack ? (
        <Pressable onPress={onBack} style={styles.back}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
      ) : null}
      <View style={styles.level}>
        <Text style={styles.levelNum}>{lvl.level}</Text>
        <View style={styles.xpTrack}>
          <View style={[styles.xpFill, { width: `${(lvl.into / lvl.need) * 100}%` }]} />
        </View>
      </View>
      <View style={styles.pill}>
        <Image source={ICON.ribica} style={styles.icon} />
        <View>
          <Text style={styles.value}>
            {energy.fish}/{FISH_MAX}
          </Text>
          {ms > 0 && <Text style={styles.timer}>{mm}:{String(ss).padStart(2, '0')}</Text>}
        </View>
      </View>
      <View style={styles.pill}>
        <Image source={ICON.skoljka} style={styles.icon} />
        <Text style={styles.value}>{shells}</Text>
      </View>
      <View style={styles.pill}>
        <Image source={ICON.biser} style={styles.icon} />
        <Text style={styles.value}>{pearls}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 4 },
  back: { width: 32, height: 40, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 34, color: colors.inkSoft, lineHeight: 36 },
  level: { alignItems: 'center', gap: 3 },
  levelNum: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: colors.sky, color: '#fff', textAlign: 'center',
    textAlignVertical: 'center', lineHeight: 38, fontFamily: fonts.displayBold, fontSize: 18, overflow: 'hidden',
  },
  xpTrack: { width: 38, height: 5, backgroundColor: colors.line, borderRadius: 3, overflow: 'hidden' },
  xpFill: { height: '100%', backgroundColor: colors.sun },
  pill: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, minHeight: 44,
    backgroundColor: colors.paper, borderRadius: radii.pill, borderWidth: 2.5, borderColor: colors.wood, paddingHorizontal: 6,
  },
  icon: { width: 28, height: 28, resizeMode: 'contain' },
  value: { fontFamily: fonts.bodyBlack, fontSize: 14, color: colors.ink },
  timer: { fontFamily: fonts.bodyBlack, fontSize: 10, color: colors.inkSoft },
});
