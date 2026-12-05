// Gornji panel: nivo igrača, ribice (sa tajmerom), školjke, biseri — ikonice iz assets/ui.

import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Pressable, Image } from 'react-native';
import { Text } from './AppText';
import { ICON } from './ui';
import { Surface } from './Surface';
import { Plank, plankText, PLANK } from './Plank';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { colors, fonts, radii } from '../theme';
import { useGame } from '../state/game';
import { FISH_MAX, levelFromXp, msToNextFish } from '../engine/economy';
import { Ionicons } from '@expo/vector-icons';

// Objašnjenja na dugi pritisak (djeca drže pilulu da saznaju šta je to).
type InfoKey = 'nivo' | 'ribice' | 'skoljke' | 'biseri';
const INFO: Record<InfoKey, { title: string; text: string }> = {
  nivo: { title: 'Tvoj nivo', text: 'Igraj nivoe i skupljaj zvjezdice. Za svaki novi nivo dobiješ nagradu, a ribice se napune. Dodirni da vidiš svoju stranicu.' },
  ribice: { title: 'Ribice', text: `Ribice su tvoja snaga za Avanturu. Svaki nivo troši ribice, a jedna se sama vrati svakih 30 minuta (najviše ${FISH_MAX}).` },
  skoljke: { title: 'Školjke', text: 'Školjke dobijaš kad pobijediš. Njima kupuješ i uređuješ stanište za svoje životinje.' },
  biseri: { title: 'Biseri', text: 'Biseri su rijetki i vrijedni. Čuvaj ih za teške trenutke, npr. da nastaviš borbu sa šefom.' },
};
const INFO_HOLD_MS = 2500; // koliko objašnjenje ostane poslije puštanja prsta

export function TopHud({ onBack, onSettings, onProfile }: { onBack?: () => void; onSettings?: () => void; onProfile?: () => void }) {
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

  const [info, setInfo] = useState<InfoKey | null>(null);
  const hideT = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (hideT.current) clearTimeout(hideT.current);
  }, []);
  // dugi pritisak pokaže objašnjenje; kad se prst pusti, ostane još malo pa nestane
  const hold = (key: InfoKey) => ({
    onLongPress: () => {
      if (hideT.current) clearTimeout(hideT.current);
      setInfo(key);
    },
    onPressOut: () => {
      if (hideT.current) clearTimeout(hideT.current);
      hideT.current = setTimeout(() => setInfo(null), INFO_HOLD_MS);
    },
    delayLongPress: 350,
    accessibilityHint: 'Drži za objašnjenje',
  });

  const lvl = levelFromXp(xp);
  const ms = msToNextFish(energy, now);
  const mm = Math.floor(ms / 60000);
  const ss = Math.floor((ms % 60000) / 1000);

  return (
    <View style={styles.row}>
      {onBack ? (
        <Pressable onPress={onBack} accessibilityLabel="Nazad" style={styles.gearHit}>
          <Plank radius={22}>
            <View style={styles.gear}>
              <Text style={styles.backText}>‹</Text>
            </View>
          </Plank>
        </Pressable>
      ) : null}
      {/* nivo: drveni krug (tap = stranica igrača, dugo drži = objašnjenje) */}
      <Pressable {...hold('nivo')} onPress={onProfile} accessibilityLabel={`Nivo ${lvl.level}`}>
        <Plank radius={22}>
          <View style={styles.gear}>
            <Text style={styles.levelNum}>{lvl.level}</Text>
          </View>
        </Plank>
      </Pressable>
      <Pressable {...hold('ribice')} accessibilityLabel="Ribice" style={styles.pillHit}>
        <Surface texture="parchmentGlow" style={styles.pill}>
          <Image source={ICON.ribica} style={styles.icon} />
          <View>
            <Text style={styles.value}>
              {energy.fish}/{FISH_MAX}
            </Text>
            {ms > 0 && <Text style={styles.timer}>{mm}:{String(ss).padStart(2, '0')}</Text>}
          </View>
        </Surface>
      </Pressable>
      <Pressable {...hold('skoljke')} accessibilityLabel="Školjke" style={styles.pillHit}>
        <Surface texture="parchmentGlow" style={styles.pill}>
          <Image source={ICON.skoljka} style={styles.icon} />
          <Text style={styles.value}>{shells}</Text>
        </Surface>
      </Pressable>
      <Pressable {...hold('biseri')} accessibilityLabel="Biseri" style={styles.pillHit}>
        <Surface texture="parchmentGlow" style={styles.pill}>
          <Image source={ICON.biser} style={styles.icon} />
          <Text style={styles.value}>{pearls}</Text>
        </Surface>
      </Pressable>
      {onSettings ? (
        <Pressable onPress={onSettings} accessibilityLabel="Podešavanja" style={styles.gearHit}>
          <Plank radius={22}>
            <View style={styles.gear}>
              <Ionicons name="settings-sharp" size={22} style={styles.gearIcon} />
            </View>
          </Plank>
        </Pressable>
      ) : null}

      {info && (
        <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(200)} style={styles.info} pointerEvents="none">
          <Plank radius={14}>
            <View style={{ padding: PLANK.inset }}>
              <Surface texture="parchmentGlow" style={styles.infoInner}>
                <Text style={styles.infoTitle}>{INFO[info].title}</Text>
                <Text style={styles.infoText}>{INFO[info].text}</Text>
              </Surface>
            </View>
          </Plank>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 4, zIndex: 20 },
  pillHit: { flex: 1 },
  info: { position: 'absolute', top: '100%', left: 10, right: 10, marginTop: 4, zIndex: 30 },
  infoInner: { borderRadius: 10, borderWidth: 1.5, borderColor: 'rgba(74,42,16,0.55)', paddingHorizontal: 14, paddingVertical: 10, gap: 3 },
  infoTitle: { fontFamily: fonts.displayBold, fontSize: 17, color: PLANK.edge },
  infoText: { fontFamily: fonts.body, fontSize: 14.5, lineHeight: 20, color: colors.ink },
  backText: { fontSize: 34, lineHeight: 36, marginTop: -4, color: '#FFF3DC', fontFamily: fonts.displayBold, textShadowColor: 'rgba(40,18,0,0.9)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 2 },
  levelNum: { fontFamily: fonts.displayBold, fontSize: 19, ...plankText },
  pill: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, minHeight: 44,
    borderRadius: radii.pill, borderWidth: 2.5, borderColor: colors.wood, paddingHorizontal: 6,
  },
  gearHit: { marginLeft: 2 },
  gear: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  // ista krem boja i tamni obrub kao natpis na tabli BALKAN
  gearIcon: { ...plankText },
  icon: { width: 28, height: 28, resizeMode: 'contain' },
  value: { fontFamily: fonts.bodyBlack, fontSize: 14, color: colors.ink },
  timer: { fontFamily: fonts.bodyBlack, fontSize: 10, color: colors.inkSoft },
});
