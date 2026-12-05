// Album (kolekcije.md): setovi Priča / Skriveni / Početne. Karta: imam · viđena (silueta) · nepoznata.
// Izgled po konceptu (concept-art/album-v1.png): drveno-pergamentni "atlas", ukupan napredak gore,
// tabovi setova, mreža karata sa okvirom po rijetkosti na stranici pergamenta.

import { Ionicons } from '@expo/vector-icons';
import { BgSafeArea } from '../components/BgSafeArea';
import React, { useState } from 'react';
import { View, StyleSheet, Pressable, ScrollView, Modal, Image } from 'react-native';
import { Text } from '../components/AppText';
import { colors, fonts, radii } from '../theme';
import { Plank, PlankCard, PlankButton, PLANK } from '../components/Plank';
import { TopHud } from '../components/TopHud';
import { ICON, ICON_EXTRA, CARD_BACK } from '../components/ui';
import { useGame } from '../state/game';
import { knowLevel, KNOWN_AT, MASTERED_AT, MASTERED_DAYS } from '../engine/knowledge';
import { STAT_KEYS, type Card } from '../engine/cards';
import { CARDS, ALL_IDS, EMOJI, STAT_INFO, RARITY_LABEL, RARITY_COLOR, SET_LABEL, fmt, endangeredNote } from '../game/display';
import { Portret } from '../components/Portret';
import { Surface } from '../components/Surface';

const GRID_GAP = 10;
const GRID_PAD = 10;

const SETS: Card['set'][] = ['prica', 'skriveni', 'pocetni'];

function idsOf(set: Card['set']) {
  return ALL_IDS.filter((id) => CARDS[id].set === set && (set === 'pocetni' || CARDS[id].regija === 'balkan')).sort(
    (a, b) => (CARDS[a].epizoda ?? 9) - (CARDS[b].epizoda ?? 9),
  );
}

const ALL_BALKAN_IDS = SETS.flatMap(idsOf);

export function AlbumScreen({ onBack }: { onBack: () => void }) {
  const cards = useGame((s) => s.cards);
  const knowledge = useGame((s) => s.knowledge);
  const [set, setSet] = useState<Card['set']>('prica');
  const [open, setOpen] = useState<string | null>(null);
  const ids = idsOf(set);
  const have = ids.filter((id) => cards[id]?.status === 'imam').length;
  const totalHave = ALL_BALKAN_IDS.filter((id) => cards[id]?.status === 'imam').length;
  // Veličina karte: 3 kolone preko cijele širine, a po visini stanu 3 reda i trećina četvrtog,
  // da se vidi da ima još karata ispod (skrol).
  const [area, setArea] = useState({ w: 0, h: 0 });
  const colW = Math.max(60, Math.floor((area.w - GRID_PAD * 2 - GRID_GAP * 2 - 2) / 3));
  const cellH = area.h ? Math.max(colW * 1.1, Math.floor((area.h - GRID_PAD - GRID_GAP * 3) / (3 + 1 / 3))) : colW / 0.74;
  const portrait = Math.floor(Math.min(colW - 22, cellH - 64));

  return (
    <BgSafeArea style={styles.safe} edges={['top', 'bottom']}>
      <TopHud onBack={onBack} />

      <PlankCard style={styles.plaqueWrap} innerStyle={styles.plaque}>
        <Image source={ICON.album} style={styles.plaqueIcon} />
        <Text style={styles.plaqueTitle}>ALBUM · BALKAN</Text>
        <View style={styles.plaqueRow}>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${(totalHave / ALL_BALKAN_IDS.length) * 100}%` }]} />
          </View>
          <Text style={styles.plaqueNum}>
            {totalHave}/{ALL_BALKAN_IDS.length}
          </Text>
        </View>
      </PlankCard>

      <View style={styles.tabs}>
        {SETS.map((s) => {
          const n = idsOf(s).filter((id) => cards[id]?.status === 'imam').length;
          return (
            <Pressable key={s} onPress={() => setSet(s)} style={styles.tabWrap}>
              <Surface texture={s === set ? 'wood' : 'parchmentFlat'} style={styles.tab}>
                <Text style={[styles.tabText, s === set && styles.tabTextOn]}>
                  {SET_LABEL[s]} {n}/{idsOf(s).length}
                </Text>
              </Surface>
            </Pressable>
          );
        })}
      </View>

      <Plank radius={18} style={styles.page}>
        <Surface texture="parchmentFlat" style={styles.pageInner}>
        <Text style={styles.pageNote}>
          {have === ids.length ? 'Set je kompletan!' : `Skupljeno ${have} od ${ids.length}`}
        </Text>

        <View style={styles.gridArea} onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        <ScrollView style={StyleSheet.absoluteFill} contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
          {ids.map((id) => {
            const c = CARDS[id];
            const st = cards[id]?.status;
            const known = st === 'imam';
            const mastered = known && knowLevel(knowledge[id]) === 'savladana';
            return (
              <Pressable key={id} onPress={() => setOpen(id)} style={{ width: colW, height: cellH }}>
                {!st ? (
                  <View style={styles.cardBack} accessibilityLabel="Nepoznata karta">
                    <Image source={CARD_BACK[c.rijetkost]} style={styles.cardBackImg} resizeMode="contain" />
                  </View>
                ) : (
                <Plank radius={12} style={styles.cardPlank} edge={mastered ? colors.gold : known ? RARITY_COLOR[c.rijetkost] : undefined}>
                  <Surface texture="parchmentGlow" style={styles.card}>
                    {!known && <View style={styles.unknownTint} pointerEvents="none" />}
                    {mastered && <View style={styles.masteredTint} pointerEvents="none" />}
                    <Portret id={id} size={portrait} silhouette={!known} />
                    <Text style={[styles.name, !known && styles.nameUnknown]} numberOfLines={1}>
                      {c.ime.bs}
                    </Text>
                    {known && (
                      <Text style={[styles.rarity, { color: RARITY_COLOR[c.rijetkost] }]}>{RARITY_LABEL[c.rijetkost]}</Text>
                    )}
                    {known && (cards[id]?.count ?? 0) > 1 && <Text style={styles.count}>×{cards[id].count}</Text>}
                    {known && endangeredNote(id) && (
                      <Ionicons name="shield-checkmark" size={14} color={colors.coralDark} style={styles.badgeMini} />
                    )}
                    {known && knowLevel(knowledge[id]) !== 'nova' && (
                      <Ionicons
                        name={knowLevel(knowledge[id]) === 'savladana' ? 'medal' : 'star'}
                        size={14}
                        color={colors.sunDark}
                        style={styles.know}
                      />
                    )}
                  </Surface>
                </Plank>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
        </View>
        </Surface>
      </Plank>

      <Modal visible={!!open} transparent animationType="fade" onRequestClose={() => setOpen(null)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(null)}>
          {open && <CardDetail id={open} status={cards[open]?.status} onClose={() => setOpen(null)} />}
        </Pressable>
      </Modal>
    </BgSafeArea>
  );
}

function CardDetail({ id, status, onClose }: { id: string; status?: 'imam' | 'vidjena'; onClose: () => void }) {
  const c = CARDS[id];
  const note = endangeredNote(id);

  if (status !== 'imam') {
    return (
      <Pressable>
        <Plank radius={22} style={styles.sheetWrap}>
        <Surface texture="parchmentGlow" style={styles.sheet}>
          {status ? <Portret id={id} size={150} silhouette style={{ alignSelf: 'center' }} /> : <Image source={CARD_BACK[c.rijetkost]} style={styles.bigBack} />}
          <Text style={styles.sheetName}>{status ? c.ime.bs : 'Nepoznata životinja'}</Text>
          <Text style={styles.hint}>
            {status
              ? 'Vidio si je u duelu, ali je još nemaš. Igraj dalje i možda je dobiješ!'
              : c.set === 'skriveni'
                ? 'Skrivena karta — pojavljuje se u škrinjama i posebnim izazovima.'
                : `Čeka te u ${c.epizoda ? `epizodi ${c.epizoda}` : 'avanturi'}.`}
          </Text>
          <PlankButton label="ZATVORI" small onPress={onClose} />
        </Surface>
        </Plank>
      </Pressable>
    );
  }

  return (
    <Pressable>
      <Plank radius={22} edge={RARITY_COLOR[c.rijetkost]} style={styles.sheetWrap}>
      <Surface texture="parchmentGlow" style={styles.sheet}>
        <ScrollView contentContainerStyle={{ gap: 10, alignItems: 'stretch' }}>
          <Portret id={id} size={200} style={{ alignSelf: 'center', borderWidth: 4, borderColor: RARITY_COLOR[c.rijetkost] }} />
          <Text style={styles.sheetName}>{c.ime.bs}</Text>
          <Text style={[styles.rarityBig, { backgroundColor: RARITY_COLOR[c.rijetkost] }]}>{RARITY_LABEL[c.rijetkost]}</Text>
          <KnowLine id={id} />
          {note && (
            <View style={styles.badge}>
              <Text style={styles.badgeTitle}><Ionicons name="shield" size={14} /> Ugrožena vrsta</Text>
              <Text style={styles.badgeText}>{note}</Text>
            </View>
          )}
          <View style={styles.stats}>
            {STAT_KEYS.map((k) => (
              <View key={k} style={styles.statRow}>
                <Text style={styles.statLabel}>
                  <Ionicons name={STAT_INFO[k].icon} size={14} /> {STAT_INFO[k].label}
                </Text>
                <Text style={styles.statValue}>
                  {c.procjena[k] ? '~' : ''}
                  {fmt(c.stats[k])} {STAT_INFO[k].unit}
                </Text>
              </View>
            ))}
          </View>
          {c.cinjenice.map((f, i) => (
            <Text key={i} style={styles.fact}>
              <Ionicons name="bulb" size={15} color={colors.sunDark} /> {f.bs}
            </Text>
          ))}
          <PlankButton label="ZATVORI" small onPress={onClose} />
        </ScrollView>
      </Surface>
      </Plank>
    </Pressable>
  );
}

function KnowLine({ id }: { id: string }) {
  const k = useGame((s) => s.knowledge[id]);
  const lvl = knowLevel(k);
  const ok = k?.ok ?? 0;
  const text =
    lvl === 'savladana'
      ? 'Savladana — zlatni okvir!'
      : lvl === 'poznata'
        ? `Poznata · do savladane: ${Math.max(0, MASTERED_AT - ok)} tačna${(k?.days.length ?? 0) < MASTERED_DAYS ? ', i jedan drugi dan' : ''}`
        : `Tačnih odgovora: ${ok}/${KNOWN_AT} do "poznata"`;
  return (
    <Text style={styles.knowLine}>
      {lvl === 'savladana' ? <Ionicons name="medal" size={15} /> : lvl === 'poznata' ? <Image source={ICON_EXTRA.zvijezda} style={{ width: 15, height: 15 }} /> : null}
      {lvl !== 'nova' ? ' ' : ''}
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  plaqueWrap: { marginHorizontal: 14, marginTop: 4 },
  plaque: { paddingHorizontal: 12, paddingVertical: 8, gap: 4, alignItems: 'center' },
  plaqueIcon: { position: 'absolute', left: 8, top: 6, width: 32, height: 32, resizeMode: 'contain' },
  plaqueTitle: { fontFamily: fonts.displayBold, fontSize: 20, color: colors.plaque, letterSpacing: 0.5 },
  plaqueRow: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'stretch' },
  track: { flex: 1, height: 12, backgroundColor: '#E2D3B8', borderRadius: radii.pill, overflow: 'hidden', borderWidth: 1.5, borderColor: '#C9B08A' },
  fill: { height: '100%', backgroundColor: colors.leaf },
  plaqueNum: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.plaque },
  tabs: { flexDirection: 'row', gap: 6, paddingHorizontal: 12, marginTop: 10 },
  tabWrap: { flex: 1 },
  tab: { paddingVertical: 8, borderRadius: radii.pill, borderWidth: 2.5, borderColor: colors.wood, alignItems: 'center' },
  tabText: { fontFamily: fonts.bodyBlack, fontSize: 12, color: colors.plaque },
  tabTextOn: { color: colors.paper },
  page: { flex: 1, marginHorizontal: 12, marginTop: 10, marginBottom: 10 },
  pageInner: { flex: 1, margin: PLANK.inset, borderRadius: 12, borderWidth: 1.5, borderColor: 'rgba(74,42,16,0.55)', paddingTop: 8 },
  pageNote: { fontFamily: fonts.bodyBlack, fontSize: 12, color: colors.sunDark, textAlign: 'center' },
  know: { position: 'absolute', top: 4, left: 6, fontSize: 13 },
  knowLine: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.sunDark, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GRID_GAP, padding: GRID_PAD, justifyContent: 'flex-start' },
  gridArea: { flex: 1 },
  cardPlank: { flex: 1 },
  cardBack: { flex: 1 },
  cardBackImg: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  card: { flex: 1, margin: 4, borderRadius: 8, borderWidth: 1.5, borderColor: 'rgba(74,42,16,0.45)', alignItems: 'center', justifyContent: 'center', padding: 6, gap: 2 },
  unknownTint: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: 'rgba(74,42,16,0.12)' },
  masteredTint: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,214,107,0.35)' },
  emoji: { fontSize: 40 },
  name: { fontFamily: fonts.display, fontSize: 14, color: PLANK.edge },
  nameUnknown: { color: 'rgba(74,42,16,0.5)' },
  rarity: { fontFamily: fonts.bodyBlack, fontSize: 10 },
  count: { position: 'absolute', top: 4, right: 6, fontFamily: fonts.bodyBlack, fontSize: 11, color: colors.inkSoft },
  badgeMini: { position: 'absolute', top: 4, left: 6, fontSize: 12 },
  backdrop: { flex: 1, backgroundColor: 'rgba(14,42,36,0.55)', justifyContent: 'center', padding: 20 },
  sheetWrap: { maxHeight: '88%' },
  sheet: { flexShrink: 1, margin: PLANK.inset, borderRadius: 16, borderWidth: 1.5, borderColor: 'rgba(74,42,16,0.55)', padding: 18, gap: 10, alignItems: 'stretch' },
  bigBack: { width: 150, height: 202, alignSelf: 'center', resizeMode: 'contain' },
  sheetName: { fontFamily: fonts.displayBold, fontSize: 24, color: colors.plaque, textAlign: 'center' },
  rarityBig: { alignSelf: 'center', fontFamily: fonts.bodyBlack, fontSize: 11, color: '#fff', paddingHorizontal: 10, paddingVertical: 3, borderRadius: radii.pill, overflow: 'hidden' },
  hint: { fontFamily: fonts.body, fontSize: 14, color: colors.inkSoft, textAlign: 'center', lineHeight: 20 },
  badge: { backgroundColor: '#FFF0F0', borderRadius: radii.sm, borderWidth: 2, borderColor: colors.coral, padding: 10, gap: 2 },
  badgeTitle: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.coralDark },
  badgeText: { fontFamily: fonts.body, fontSize: 13, color: colors.ink, lineHeight: 18 },
  stats: { backgroundColor: colors.paper, borderRadius: radii.sm, padding: 10, gap: 6 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between' },
  statLabel: { fontFamily: fonts.body, fontSize: 14, color: colors.inkSoft },
  statValue: { fontFamily: fonts.bodyBlack, fontSize: 14, color: colors.ink },
  fact: { fontFamily: fonts.body, fontSize: 14, color: colors.ink, lineHeight: 20 },
});
