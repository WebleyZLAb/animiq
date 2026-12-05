// Album (kolekcije.md): setovi Priča / Skriveni / Početne. Karta: imam · viđena (silueta) · nepoznata.

import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, radii } from '../theme';
import { TopHud } from '../components/TopHud';
import { ChunkyButton } from '../components/ChunkyButton';
import { useGame } from '../state/game';
import { knowLevel, KNOWN_AT, MASTERED_AT, MASTERED_DAYS } from '../engine/knowledge';
import { STAT_KEYS, type Card } from '../engine/cards';
import { CARDS, ALL_IDS, EMOJI, STAT_INFO, RARITY_LABEL, RARITY_COLOR, SET_LABEL, fmt, endangeredNote } from '../game/display';
import { Portret } from '../components/Portret';

const SETS: Card['set'][] = ['prica', 'skriveni', 'pocetni'];

function idsOf(set: Card['set']) {
  return ALL_IDS.filter((id) => CARDS[id].set === set && (set === 'pocetni' || CARDS[id].regija === 'balkan')).sort(
    (a, b) => (CARDS[a].epizoda ?? 9) - (CARDS[b].epizoda ?? 9),
  );
}

export function AlbumScreen({ onBack }: { onBack: () => void }) {
  const cards = useGame((s) => s.cards);
  const knowledge = useGame((s) => s.knowledge);
  const [set, setSet] = useState<Card['set']>('prica');
  const [open, setOpen] = useState<string | null>(null);
  const ids = idsOf(set);
  const have = ids.filter((id) => cards[id]?.status === 'imam').length;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <TopHud onBack={onBack} />
      <Text style={styles.title}>📒 Album · Balkan</Text>

      <View style={styles.tabs}>
        {SETS.map((s) => {
          const n = idsOf(s).filter((id) => cards[id]?.status === 'imam').length;
          return (
            <Pressable key={s} onPress={() => setSet(s)} style={[styles.tab, s === set && styles.tabOn]}>
              <Text style={[styles.tabText, s === set && styles.tabTextOn]}>
                {SET_LABEL[s]} {n}/{idsOf(s).length}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.progress}>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${(have / ids.length) * 100}%` }]} />
        </View>
        <Text style={styles.progressText}>
          {have === ids.length ? 'Set je kompletan! 🎉' : `Skupljeno ${have} od ${ids.length}`}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.grid}>
        {ids.map((id) => {
          const c = CARDS[id];
          const st = cards[id]?.status;
          const known = st === 'imam';
          return (
            <Pressable
              key={id}
              onPress={() => setOpen(id)}
              style={[styles.card, { borderColor: known ? RARITY_COLOR[c.rijetkost] : colors.line }, !st && styles.cardUnknown, known && knowLevel(knowledge[id]) === 'savladana' && styles.cardMastered]}
            >
              {st ? <Portret id={id} size={64} silhouette={!known} /> : <Text style={styles.emoji}>❔</Text>}
              <Text style={styles.name} numberOfLines={1}>
                {st ? c.ime.bs : '???'}
              </Text>
              {known && (
                <Text style={[styles.rarity, { color: RARITY_COLOR[c.rijetkost] }]}>{RARITY_LABEL[c.rijetkost]}</Text>
              )}
              {known && (cards[id]?.count ?? 0) > 1 && <Text style={styles.count}>×{cards[id].count}</Text>}
              {known && endangeredNote(id) && <Text style={styles.badgeMini}>🛡️</Text>}
              {known && knowLevel(knowledge[id]) !== 'nova' && <Text style={styles.know}>{knowLevel(knowledge[id]) === 'savladana' ? '🏅' : '⭐'}</Text>}
            </Pressable>
          );
        })}
      </ScrollView>

      <Modal visible={!!open} transparent animationType="fade" onRequestClose={() => setOpen(null)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(null)}>
          {open && <CardDetail id={open} status={cards[open]?.status} onClose={() => setOpen(null)} />}
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function CardDetail({ id, status, onClose }: { id: string; status?: 'imam' | 'vidjena'; onClose: () => void }) {
  const c = CARDS[id];
  const note = endangeredNote(id);

  if (status !== 'imam') {
    return (
      <Pressable style={styles.sheet}>
        {status ? <Portret id={id} size={150} silhouette style={{ alignSelf: 'center' }} /> : <Text style={styles.bigEmoji}>❔</Text>}
        <Text style={styles.sheetName}>{status ? c.ime.bs : 'Nepoznata životinja'}</Text>
        <Text style={styles.hint}>
          {status
            ? 'Vidio si je u duelu, ali je još nemaš. Igraj dalje i možda je dobiješ!'
            : c.set === 'skriveni'
              ? 'Skrivena karta — pojavljuje se u škrinjama i posebnim izazovima.'
              : `Čeka te u ${c.epizoda ? `epizodi ${c.epizoda}` : 'avanturi'}.`}
        </Text>
        <ChunkyButton label="Zatvori" variant="ghost" onPress={onClose} />
      </Pressable>
    );
  }

  return (
    <Pressable style={[styles.sheet, { borderColor: RARITY_COLOR[c.rijetkost] }]}>
      <ScrollView contentContainerStyle={{ gap: 10, alignItems: 'stretch' }}>
        <Portret id={id} size={200} style={{ alignSelf: 'center', borderWidth: 4, borderColor: RARITY_COLOR[c.rijetkost] }} />
        <Text style={styles.sheetName}>{c.ime.bs}</Text>
        <Text style={[styles.rarityBig, { backgroundColor: RARITY_COLOR[c.rijetkost] }]}>{RARITY_LABEL[c.rijetkost]}</Text>
        <KnowLine id={id} />
        {note && (
          <View style={styles.badge}>
            <Text style={styles.badgeTitle}>🛡️ Ugrožena vrsta</Text>
            <Text style={styles.badgeText}>{note}</Text>
          </View>
        )}
        <View style={styles.stats}>
          {STAT_KEYS.map((k) => (
            <View key={k} style={styles.statRow}>
              <Text style={styles.statLabel}>
                {STAT_INFO[k].icon} {STAT_INFO[k].label}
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
            💡 {f.bs}
          </Text>
        ))}
        <ChunkyButton label="Zatvori" variant="ghost" onPress={onClose} />
      </ScrollView>
    </Pressable>
  );
}

function KnowLine({ id }: { id: string }) {
  const k = useGame((s) => s.knowledge[id]);
  const lvl = knowLevel(k);
  const ok = k?.ok ?? 0;
  const text =
    lvl === 'savladana'
      ? '🏅 Savladana — zlatni okvir!'
      : lvl === 'poznata'
        ? `⭐ Poznata · do savladane: ${Math.max(0, MASTERED_AT - ok)} tačna${(k?.days.length ?? 0) < MASTERED_DAYS ? ', i jedan drugi dan' : ''}`
        : `Tačnih odgovora: ${ok}/${KNOWN_AT} do "poznata"`;
  return <Text style={styles.knowLine}>{text}</Text>;
}

const styles = StyleSheet.create({
  cardMastered: { borderColor: colors.gold, backgroundColor: '#FFF8DC', borderWidth: 4 },
  know: { position: 'absolute', top: 4, left: 6, fontSize: 13 },
  knowLine: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.sunDark, textAlign: 'center' },
  safe: { flex: 1, backgroundColor: colors.paper },
  title: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink, textAlign: 'center', marginTop: 6 },
  tabs: { flexDirection: 'row', gap: 6, paddingHorizontal: 12, marginTop: 10 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: radii.pill, backgroundColor: '#fff', borderWidth: 2, borderColor: colors.line, alignItems: 'center' },
  tabOn: { backgroundColor: colors.sky, borderColor: colors.skyDark },
  tabText: { fontFamily: fonts.bodyBlack, fontSize: 12, color: colors.inkSoft },
  tabTextOn: { color: '#fff' },
  progress: { paddingHorizontal: 16, marginTop: 10, gap: 4 },
  track: { height: 12, backgroundColor: colors.line, borderRadius: radii.pill, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.leaf },
  progressText: { fontFamily: fonts.bodyBlack, fontSize: 12, color: colors.inkSoft, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, padding: 12, justifyContent: 'center' },
  card: { width: '30%', aspectRatio: 0.78, backgroundColor: '#fff', borderRadius: radii.md, borderWidth: 3, alignItems: 'center', justifyContent: 'center', padding: 6, gap: 2 },
  cardUnknown: { backgroundColor: '#EFE9DC' },
  emoji: { fontSize: 40 },
  silhouette: { opacity: 0.18 },
  name: { fontFamily: fonts.display, fontSize: 13, color: colors.ink },
  rarity: { fontFamily: fonts.bodyBlack, fontSize: 9 },
  count: { position: 'absolute', top: 4, right: 6, fontFamily: fonts.bodyBlack, fontSize: 11, color: colors.inkSoft },
  badgeMini: { position: 'absolute', top: 4, left: 6, fontSize: 12 },
  backdrop: { flex: 1, backgroundColor: 'rgba(14,42,36,0.55)', justifyContent: 'center', padding: 20 },
  sheet: { maxHeight: '88%', backgroundColor: '#fff', borderRadius: radii.lg, borderWidth: 4, borderColor: colors.line, padding: 18, gap: 10, alignItems: 'stretch' },
  bigEmoji: { fontSize: 72, textAlign: 'center' },
  sheetName: { fontFamily: fonts.displayBold, fontSize: 24, color: colors.ink, textAlign: 'center' },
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
