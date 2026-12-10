// Gornji panel: nivo igrača, ribice (sa tajmerom), školjke, biseri — ikonice iz assets/ui.

import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Pressable, Image } from 'react-native';
import { Text } from './AppText';
import { ICON } from './ui';
import { Surface } from './Surface';
import { BadgeFrame } from './Badge';
import { Plank, plankText, PLANK } from './Plank';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { colors, fonts } from '../theme';
import { useGame } from '../state/game';
import { FISH_MAX, levelFromXp, msToNextFish } from '../engine/economy';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';

// Objašnjenja na dugi pritisak (djeca drže pilulu da saznaju šta je to).
type InfoKey = 'nivo' | 'ribice' | 'skoljke' | 'biseri';
const INFO: Record<InfoKey, { title: string; text: string }> = {
  nivo: { title: 'Tvoj nivo', text: 'Igraj nivoe i skupljaj zvjezdice. Zlatni prsten oko broja se puni, a kad se zatvori, dobiješ novi nivo. Za svaki novi nivo dobiješ nagradu, a ribice se napune. Dodirni da vidiš svoju stranicu.' },
  ribice: { title: 'Ribice', text: `Ribice su tvoja snaga za Avanturu. Svaki nivo troši ribice, a jedna se sama vrati svakih 30 minuta (najviše ${FISH_MAX}).` },
  skoljke: { title: 'Školjke', text: 'Školjke dobijaš kad pobijediš. Njima kupuješ i uređuješ stanište za svoje životinje.' },
  biseri: { title: 'Biseri', text: 'Biseri su rijetki i vrijedni. Čuvaj ih za teške trenutke, npr. da nastaviš borbu sa šefom.' },
};
const INFO_HOLD_MS = 2500; // koliko objašnjenje ostane poslije puštanja prsta

// Zajedničko stanje gornjih traka: resursi, tajmer ribica i objašnjenje na dugi pritisak.
function useHud() {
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

  return { energy, shells, pearls, lvl, ms, mm, ss, info, hold };
}

export function TopHud({ onBack, onSettings, onProfile }: { onBack?: () => void; onSettings?: () => void; onProfile?: () => void }) {
  const { energy, shells, pearls, lvl, ms, mm, ss, info, hold } = useHud();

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
        <LevelRing progress={lvl.into / lvl.need}>
          <Plank radius={20}>
            <View style={styles.levelIn}>
              <Text style={styles.levelNum}>{lvl.level}</Text>
            </View>
          </Plank>
        </LevelRing>
      </Pressable>
      <Pressable {...hold('ribice')} accessibilityLabel="Ribice" style={styles.pillHit}>
        <BadgeFrame style={styles.pill}>
          <Image source={ICON.ribica} style={styles.icon} />
          <View>
            <Text style={styles.value}>
              {energy.fish}/{FISH_MAX}
            </Text>
            {ms > 0 && <Text style={styles.timer}>{mm}:{String(ss).padStart(2, '0')}</Text>}
          </View>
        </BadgeFrame>
      </Pressable>
      <Pressable {...hold('skoljke')} accessibilityLabel="Školjke" style={styles.pillHit}>
        <BadgeFrame style={styles.pill}>
          <Image source={ICON.skoljka} style={styles.icon} />
          <Text style={styles.value}>{shells}</Text>
        </BadgeFrame>
      </Pressable>
      <Pressable {...hold('biseri')} accessibilityLabel="Biseri" style={styles.pillHit}>
        <BadgeFrame style={styles.pill}>
          <Image source={ICON.biser} style={styles.icon} />
          <Text style={styles.value}>{pearls}</Text>
        </BadgeFrame>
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

      {info && <InfoPopup info={info} />}
    </View>
  );
}

// Prsten oko kruga sa nivoom: puni se u krug (od vrha, u smjeru kazaljke) kako raste XP do sljedećeg nivoa.
const RING = 52;
const RING_W = 5;
function LevelRing({ progress, children }: { progress: number; children: React.ReactNode }) {
  const r = (RING - RING_W) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, progress));
  return (
    <View style={styles.ring}>
      <Svg width={RING} height={RING} style={StyleSheet.absoluteFill}>
        {/* tamni žlijeb sa svijetlim rubom, pa zlatno punjenje */}
        <Circle cx={RING / 2} cy={RING / 2} r={r} stroke={PLANK.edge} strokeWidth={RING_W + 2} fill="none" />
        <Circle cx={RING / 2} cy={RING / 2} r={r} stroke="#7A4A22" strokeWidth={RING_W - 1} fill="none" />
        {p > 0 && (
          <Circle
            cx={RING / 2}
            cy={RING / 2}
            r={r}
            stroke="#F6C343"
            strokeWidth={RING_W - 1}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${c * p} ${c}`}
            transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
          />
        )}
      </Svg>
      {children}
    </View>
  );
}

function InfoPopup({ info }: { info: InfoKey }) {
  return (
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
  );
}

/**
 * Gornja traka za mapu (Avantura): daska preko cijele širine sa izgorjelim papirom unutra. Papir ide do
 * samog vrha ekrana (gornja izgorjela ivica se ne vidi), a izgorjele ivice se vide lijevo, desno i dolje.
 * Mapa klizi ispod pune trake, pa nema vizuelnog šuma pri skrolovanju. Resursi su u zlatnim pilulama,
 * a medaljon u sredini pokazuje broj nivoa na kojem je igrač (redom kroz cijelu igru); tap vodi do njega.
 */
export function MapHud({ onBack, level, onLevel, topInset }: { onBack: () => void; level: number; onLevel: () => void; topInset: number }) {
  const { energy, shells, pearls, ms, mm, ss, info, hold } = useHud();
  // širina papira izmjerena, pa je slika tačno kvadrat te širine (inače desna ivica pobjegne van)
  const [paperW, setPaperW] = useState(0);
  return (
    <View style={styles.barWrap}>
      <View style={styles.barEdge}>
        <Surface texture="wood" style={[styles.bar, { paddingTop: topInset + 2 }]}>
          {/* izgorjeli papir: kvadratna slika poravnata uz dno, vrh joj ode iznad ekrana */}
          <View style={styles.paper} pointerEvents="none" onLayout={(e) => setPaperW(e.nativeEvent.layout.width)}>
            {paperW > 0 && <Image source={BURNT_PAPER} style={[styles.paperImg, { width: paperW, height: paperW }]} resizeMode="stretch" />}
          </View>
          <View style={styles.barRow}>
            {/* lijeva i desna polovina su iste širine, pa medaljon stoji tačno u sredini */}
            {/* lijevo: nazad i ribice centrirani, da ne izlaze sa papira */}
            <View style={[styles.half, styles.halfLeft]}>
              <Pressable onPress={onBack} accessibilityLabel="Nazad" hitSlop={8}>
                <Plank radius={18}>
                  <View style={styles.backBtn}>
                    <Ionicons name="chevron-back" size={24} style={plankText} />
                  </View>
                </Plank>
              </Pressable>
              <Pressable {...hold('ribice')} accessibilityLabel="Ribice" style={styles.fishHit}>
                <BadgeFrame style={styles.resPill}>
                  <Image source={ICON.ribica} style={styles.resIcon} />
                  <View>
                    <Text style={styles.resVal}>{energy.fish}/{FISH_MAX}</Text>
                    {ms > 0 && <Text style={styles.resTimer}>{mm}:{String(ss).padStart(2, '0')}</Text>}
                  </View>
                </BadgeFrame>
              </Pressable>
            </View>
            <View style={styles.medalSlot} />
            <View style={styles.half}>
              <Pressable {...hold('skoljke')} accessibilityLabel="Školjke" style={styles.res}>
                <BadgeFrame style={styles.resPill}>
                  <Image source={ICON.skoljka} style={styles.resIcon} />
                  <Text style={styles.resVal}>{shells}</Text>
                </BadgeFrame>
              </Pressable>
              <Pressable {...hold('biseri')} accessibilityLabel="Biseri" style={styles.res}>
                <BadgeFrame style={styles.resPill}>
                  <Image source={ICON.biser} style={styles.resIcon} />
                  <Text style={styles.resVal}>{pearls}</Text>
                </BadgeFrame>
              </Pressable>
            </View>
          </View>
        </Surface>
      </View>
      {/* medaljon: broj trenutnog nivoa; četvrtina viri ispod daske; tap = skrol do nivoa */}
      <View style={styles.medalWrap} pointerEvents="box-none">
        <Pressable onPress={onLevel} accessibilityLabel={`Nivo ${level}, idi na njega`} hitSlop={6}>
          <Plank radius={32}>
            <View style={styles.medalPad}>
              <Surface texture="parchmentGlow" style={styles.medal}>
                <Text style={styles.medalNum} numberOfLines={1} adjustsFontSizeToFit>{level}</Text>
              </Surface>
            </View>
          </Plank>
        </Pressable>
      </View>
      {info && <InfoPopup info={info} />}
    </View>
  );
}

const BURNT_PAPER = require('../../assets/ui/tex-pergament-izgorjeli.webp');
const MEDAL = 64; // spoljni prečnik medaljona (daska + pergament)

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 4, zIndex: 20 },
  pillHit: { flex: 1 },
  info: { position: 'absolute', top: '100%', left: 10, right: 10, marginTop: 4, zIndex: 30 },
  infoInner: { borderRadius: 10, borderWidth: 1.5, borderColor: 'rgba(74,42,16,0.55)', paddingHorizontal: 14, paddingVertical: 10, gap: 3 },
  infoTitle: { fontFamily: fonts.displayBold, fontSize: 17, color: PLANK.edge },
  infoText: { fontFamily: fonts.body, fontSize: 14.5, lineHeight: 20, color: colors.ink },
  backText: { fontSize: 34, lineHeight: 36, marginTop: -4, color: '#FFF3DC', fontFamily: fonts.displayBold, textShadowColor: 'rgba(40,18,0,0.9)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 2 },
  levelNum: { fontFamily: fonts.displayBold, fontSize: 19, ...plankText },
  ring: { width: RING, height: RING, alignItems: 'center', justifyContent: 'center' },
  levelIn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  // pilula-bedž (assets/ui/bedz), ista kao vrijednosti u duelu
  pill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, height: 44, paddingHorizontal: 9 },
  gearHit: { marginLeft: 2 },
  gear: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  // ista krem boja i tamni obrub kao natpis na tabli BALKAN
  gearIcon: { ...plankText },
  icon: { width: 28, height: 28, resizeMode: 'contain' },
  value: { fontFamily: fonts.bodyBlack, fontSize: 14, color: colors.ink },
  timer: { fontFamily: fonts.bodyBlack, fontSize: 10, color: colors.inkSoft },
  // MapHud
  barWrap: { zIndex: 20 },
  // tamni rub samo dole: spoljni sloj u boji ruba, drvo 3 px kraće
  barEdge: { backgroundColor: PLANK.edge, paddingBottom: 3, borderBottomLeftRadius: 20, borderBottomRightRadius: 20, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 6 },
  bar: { borderBottomLeftRadius: 18, borderBottomRightRadius: 18, paddingBottom: 20, paddingHorizontal: 12 },
  paper: { position: 'absolute', top: 0, left: 6, right: 6, bottom: 7, overflow: 'hidden' },
  paperImg: { position: 'absolute', left: 0, bottom: 0 },
  barRow: { flexDirection: 'row', alignItems: 'center', height: 42 },
  half: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 3 },
  backBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  res: { flex: 1 },
  halfLeft: { justifyContent: 'center', gap: 6, paddingLeft: 6 },
  fishHit: { width: 92 },
  resPill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, height: 40, paddingHorizontal: 4 },
  resIcon: { width: 24, height: 24, resizeMode: 'contain' },
  resVal: { fontFamily: fonts.bodyBlack, fontSize: 14, color: colors.ink },
  resTimer: { fontFamily: fonts.bodyBlack, fontSize: 10, marginTop: -2, color: colors.inkSoft },
  medalSlot: { width: MEDAL + 4 },
  medalWrap: { position: 'absolute', bottom: -MEDAL / 4, left: 0, right: 0, alignItems: 'center' },
  medalPad: { padding: 4 },
  medal: { width: MEDAL - 8, height: MEDAL - 8, borderRadius: (MEDAL - 8) / 2, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(74,42,16,0.55)' },
  medalNum: { fontFamily: fonts.displayBold, fontSize: 32, color: colors.plaque, paddingHorizontal: 4 },
});
