// Stanište Balkana, faze 1-3 (staniste.md). Faza n se otvara škrinjom epizode n. Elementi se kupuju školjkama;
// svaki postavljeni element pokaže činjenicu; životinja se useli kad su sve njene potrebe tu.

import { BgSafeArea } from '../components/BgSafeArea';
import { PlankCard, plankText } from '../components/Plank';
import React, { useState } from 'react';
import { View, StyleSheet, Pressable, ScrollView, Image } from 'react-native';
import { Text } from '../components/AppText';
import { ICON as UI_ICON, HABITAT_ICON, ICON_EXTRA } from '../components/ui';
import { colors, fonts, radii } from '../theme';
import { TopHud } from '../components/TopHud';
import { useGame } from '../state/game';
import { CARDS, EMOJI, HABITAT_PHASES, habitatPhaseOpen } from '../game/display';
import { SPEAKER, type Speaker } from '../game/script';
import { elementFact, needsFromData, phaseAnimals, phaseComplete, residents, type HabitatPhase } from '../engine/habitat';
import animals from '../data/animals.json';
import { Portret } from '../components/Portret';
import { Surface } from '../components/Surface';
import { Ionicons } from '@expo/vector-icons';
import { withIcons } from '../components/IconText';

const PHASES: HabitatPhase[] = HABITAT_PHASES.slice(0, 3);
const NEEDS = needsFromData(animals as any);
const NAME = Object.fromEntries(PHASES.flatMap((p) => p.elementi.map((e) => [e.id, e.bs])));
const HOST: Speaker[] = ['kata', 'vaske', 'misko'];

export function HabitatScreen({ onBack }: { onBack: () => void }) {
  const shells = useGame((s) => s.shells);
  const placed = useGame((s) => s.habitat);
  const cards = useGame((s) => s.cards);
  const chestsOpened = useGame((s) => s.chestsOpened);
  const buy = useGame((s) => s.buyHabitat);
  const [said, setSaid] = useState<{ who: Speaker; text: string } | null>(null);
  const firstOpen = (() => {
    const open = PHASES.filter((p) => habitatPhaseOpen(p.faza, chestsOpened));
    const unfinished = open.find((p) => !phaseComplete(p, placed));
    return (unfinished ?? open[open.length - 1] ?? PHASES[0]).faza - 1;
  })();
  const [tab, setTab] = useState(firstOpen);
  const PHASE = PHASES[tab];
  const ANIMALS = phaseAnimals(PHASE, NEEDS);
  const unlocked = habitatPhaseOpen(PHASE.faza, chestsOpened);
  const owned = Object.keys(cards).filter((id) => cards[id].status === 'imam');
  const living = residents(NEEDS, placed, owned).filter((a) => ANIMALS.includes(a));
  const placedHere = PHASE.elementi.filter((e) => placed.includes(e.id)).length;
  const done = phaseComplete(PHASE, placed);

  const onBuy = (id: string) => {
    const before = residents(NEEDS, placed, owned);
    if (!buy(PHASE, id)) return;
    const after = residents(NEEDS, [...placed, id], owned);
    const moved = after.filter((a) => !before.includes(a));
    const el = PHASE.elementi.find((e) => e.id === id)!;
    const fact = elementFact(el);
    const welcome = moved.length ? ` ${moved.map((a) => CARDS[a].ime.bs).join(' i ')} se useljava!` : '';
    setSaid({ who: (el.govori as Speaker) in SPEAKER ? (el.govori as Speaker) : HOST[tab], text: `${fact ?? `${el.bs} je na svom mjestu!`}${welcome}` });
  };

  const tabs = (
    <View style={styles.tabs}>
      {PHASES.map((p, i) => (
        <Pressable key={p.faza} onPress={() => { setTab(i); setSaid(null); }} style={styles.tabWrap}>
          <Surface texture={i === tab ? 'wood' : 'parchmentFlat'} style={styles.tab}>
            <Text style={[styles.tabText, i === tab && styles.tabTextOn]}>
              {habitatPhaseOpen(p.faza, chestsOpened) ? (phaseComplete(p, placed) ? <Ionicons name="checkmark-circle" size={12} color={colors.leaf} /> : null) : <Image source={UI_ICON.lokot} style={styles.tabLock} />}
              {habitatPhaseOpen(p.faza, chestsOpened) && !phaseComplete(p, placed) ? '' : ' '}
              {p.naziv.bs}
            </Text>
          </Surface>
        </Pressable>
      ))}
    </View>
  );

  if (!unlocked) {
    return (
      <BgSafeArea style={styles.safe} edges={['top', 'bottom']}>
        <TopHud onBack={onBack} />
        {tabs}
        <View style={styles.lockedWrap}>
          <PlankCard innerStyle={styles.locked}>
            <Image source={UI_ICON.lokot} style={styles.lockImg} />
            <Text style={styles.title}>Stanište · {PHASE.naziv.bs}</Text>
            <Text style={styles.hint}>
              Ova faza se otvara kad završiš Epizodu {PHASE.faza} i otvoriš njenu škrinju. {SPEAKER[HOST[tab]].name} te čeka!
            </Text>
          </PlankCard>
        </View>
      </BgSafeArea>
    );
  }

  return (
    <BgSafeArea style={styles.safe} edges={['top', 'bottom']}>
      <TopHud onBack={onBack} />
      {tabs}
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.title}>{PHASE.naziv.bs}</Text>

        {/* scena: rijeka sa postavljenim elementima i stanarima */}
        <View style={styles.scene}>
          <View style={styles.bankRow}>
            {PHASE.elementi.map((e) => (
              <View key={e.id} style={[styles.slot, placed.includes(e.id) ? styles.slotOn : styles.slotOff]}>
                <Image source={HABITAT_ICON[e.id] ?? ICON_EXTRA.klica} style={[styles.slotIcon, !placed.includes(e.id) && { opacity: 0.25 }]} />
              </View>
            ))}
          </View>
          <View style={styles.water}>
            <Text style={styles.residents}>{living.length ? living.map((a) => EMOJI[a]).join('  ') : '〰️ 〰️ 〰️'}</Text>
          </View>
          <Text style={styles.sceneSub}>
            {done ? `${PHASE.naziv.bs} — gotovo!` : `${placedHere}/${PHASE.elementi.length} postavljeno`}
          </Text>
        </View>

        {said && (
          <Pressable onPress={() => setSaid(null)}>
            <Surface texture="parchmentFlat" style={styles.say}>
              <Text style={styles.sayWho}>
                {SPEAKER[said.who].name}
              </Text>
              <Text style={styles.sayText}>{said.text}</Text>
            </Surface>
          </Pressable>
        )}

        {/* ko šta treba */}
        <Text style={styles.section}>Ko želi da živi ovdje?</Text>
        <View style={styles.needs}>
          {ANIMALS.map((a) => {
            const has = owned.includes(a);
            const lives = living.includes(a);
            return (
              <PlankCard key={a} style={styles.needWrap} edge={lives ? colors.leafDark : undefined} innerStyle={styles.need}>
                <Portret id={a} size={44} silhouette={!has} />
                <Text style={styles.needName}>{has ? CARDS[a].ime.bs : '???'}</Text>
                {NEEDS[a].map((el) => (
                  <Text key={el} style={styles.needItem}>
                    <Ionicons name={placed.includes(el) ? 'checkmark-circle' : 'ellipse-outline'} size={12} color={placed.includes(el) ? colors.leafDark : '#7A5A3A'} /> {NAME[el]}
                  </Text>
                ))}
                {lives && <Text style={styles.needLivesText}>Živi ovdje!</Text>}
                {!has && <Text style={styles.needItem}>Treba ti karta</Text>}
              </PlankCard>
            );
          })}
        </View>

        {/* prodavnica elemenata */}
        <Text style={styles.section}>Uredi stanište</Text>
        {PHASE.elementi.map((e) => {
          const isPlaced = placed.includes(e.id);
          const canPay = shells >= e.cijena;
          return (
            <Pressable key={e.id} disabled={isPlaced || !canPay} onPress={() => onBuy(e.id)}>
              <Surface texture="parchmentFlat" style={[styles.item, isPlaced && styles.itemPlaced, !isPlaced && !canPay && styles.itemPoor]}>
                <Image source={HABITAT_ICON[e.id] ?? ICON_EXTRA.klica} style={styles.itemIcon} />
                <Text style={styles.itemName}>{e.bs}</Text>
                <Text style={[styles.itemPrice, isPlaced && { color: colors.leafDark }]}>
                  {isPlaced ? 'Postavljeno' : withIcons(`${e.cijena} 🐚`, 14)}
                </Text>
              </Surface>
            </Pressable>
          );
        })}
        {!done && (
          <Text style={styles.hint}>{withIcons('Školjke 🐚 dobijaš')} za zvjezdice u nivoima i iz škrinja.</Text>
        )}
      </ScrollView>
    </BgSafeArea>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  tabs: { flexDirection: 'row', gap: 6, paddingHorizontal: 12, marginTop: 8 },
  tabWrap: { flex: 1 },
  tab: { paddingVertical: 7, paddingHorizontal: 4, borderRadius: radii.pill, borderWidth: 2.5, borderColor: colors.wood, alignItems: 'center' },
  tabText: { fontFamily: fonts.bodyBlack, fontSize: 11, color: colors.plaque, textAlign: 'center' },
  tabTextOn: { color: colors.paper },
  tabLock: { width: 12, height: 12, resizeMode: 'contain' },
  body: { padding: 14, gap: 10, paddingBottom: 30 },
  title: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink, textAlign: 'center' },
  lockedWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  locked: { alignItems: 'center', padding: 28, gap: 12 },
  lockImg: { width: 64, height: 64, resizeMode: 'contain' },
  lockIcon: { fontSize: 56 },
  hint: { fontFamily: fonts.body, fontSize: 14, color: colors.inkSoft, textAlign: 'center', lineHeight: 20 },
  scene: { backgroundColor: '#A8D97A', borderRadius: radii.lg, borderWidth: 3, borderColor: '#7DB656', overflow: 'hidden' },
  bankRow: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 12 },
  slot: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  slotOn: { backgroundColor: 'rgba(255,255,255,0.55)' },
  slotOff: { borderWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(14,42,36,0.3)' },
  slotIcon: { width: 36, height: 36, resizeMode: 'contain' },
  water: { backgroundColor: '#5BB8E8', paddingVertical: 18, alignItems: 'center' },
  residents: { fontSize: 34 },
  sceneSub: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.ink, textAlign: 'center', paddingVertical: 8, backgroundColor: 'rgba(255,255,255,0.5)' },
  say: { borderRadius: radii.md, borderWidth: 3, borderColor: colors.sun, padding: 12, gap: 4 },
  sayWho: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.sunDark },
  sayText: { fontFamily: fonts.body, fontSize: 14.5, color: colors.ink, lineHeight: 20 },
  section: { fontFamily: fonts.display, fontSize: 17, ...plankText, marginTop: 6 },
  needs: { flexDirection: 'row', gap: 8 },
  needWrap: { flex: 1 },
  need: { flexGrow: 1, padding: 8, alignItems: 'center', gap: 2 },
  needEmoji: { fontSize: 30 },
  needName: { fontFamily: fonts.display, fontSize: 14, color: colors.ink },
  needItem: { fontFamily: fonts.body, fontSize: 11, color: colors.inkSoft, textAlign: 'center' },
  needLivesText: { fontFamily: fonts.bodyBlack, fontSize: 11, color: colors.leafDark },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radii.md, borderWidth: 3, borderColor: colors.sun, padding: 12 },
  itemPlaced: { borderColor: colors.leafDark },
  itemPoor: { borderColor: colors.wood, opacity: 0.6 },
  itemIcon: { width: 40, height: 40, resizeMode: 'contain' },
  itemName: { flex: 1, fontFamily: fonts.display, fontSize: 16, color: colors.ink },
  itemPrice: { fontFamily: fonts.bodyBlack, fontSize: 15, color: colors.sunDark },
});
