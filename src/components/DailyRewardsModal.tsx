// Prozor "Dnevne nagrade": tri škrinje dnevne staze (mala, srebrna, zlatna) jedna ispod druge.
// Red: slika škrinje, ikone onoga što može ispasti (koliko, vidi se tek kad se otvori), a desno "Otvori" (spremna) ili kad se otvara; uzeta samo "Preuzeta nagrada".

import React from 'react';
import { View, Image, Pressable, StyleSheet } from 'react-native';
import { Text } from './AppText';
import { PlankCard, PlankButton, PLANK } from './Plank';
import { ICON, CARD_BACK } from './ui';
import { CHEST_IMG, type ChestKind } from './three/ChestScene';
import { colors, fonts } from '../theme';
import { DAILY_STEPS, canClaim, type Daily, type DailyStep } from '../engine/daily';

const STEP_CHEST: Record<DailyStep, ChestKind> = { ulaz: 'drvena', skrinja: 'srebrna', bonus: 'zlatna' };

export function DailyRewardsModal({ daily, onOpen, onClose }: { daily: Daily; onOpen: (step: DailyStep) => void; onClose: () => void }) {
  return (
    <View style={styles.dim}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Zatvori" />
      <PlankCard style={styles.card} innerStyle={styles.inner}>
        <Text style={styles.title}>Dnevne nagrade</Text>
        <Text style={styles.sub}>Svaki dan nove škrinje!</Text>
        {DAILY_STEPS.map((st) => {
          const got = daily.claimed.includes(st.id);
          const ready = canClaim(daily, st.id);
          const p = st.preview;
          return (
            <View key={st.id} style={[styles.row, ready && styles.rowReady]}>
              <Image source={CHEST_IMG[STEP_CHEST[st.id]].zatvorena} style={[styles.chest, got && { opacity: 0.45 }]} />
              {got ? (
                <Text style={styles.got}>Preuzeta nagrada</Text>
              ) : (
                <>
                  <View style={styles.prize}>
                    <Image source={ICON.skoljka} style={styles.prizeIcon} />
                    {p.card && <Image source={CARD_BACK.obicna} style={styles.prizeCard} />}
                    {p.pearls && <Image source={ICON.biser} style={styles.prizeIcon} />}
                    {p.fish && <Image source={ICON.ribica} style={styles.prizeIcon} />}
                  </View>
                  <View style={styles.side}>
                    {ready ? (
                      <PlankButton label="Otvori" small onPress={() => onOpen(st.id)} />
                    ) : (
                      <Text style={styles.when}>{`Poslije\n${st.games}. igre`}</Text>
                    )}
                  </View>
                </>
              )}
            </View>
          );
        })}
        <PlankButton label="Zatvori" fill="parchment" labelColor={colors.plaque} onPress={onClose} />
      </PlankCard>
    </View>
  );
}

const styles = StyleSheet.create({
  dim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(20,10,0,0.55)', justifyContent: 'center', padding: 18, zIndex: 40 },
  card: { width: '100%', maxWidth: 420, alignSelf: 'center' },
  inner: { padding: 14, paddingTop: 16, gap: 10 },
  title: { fontFamily: fonts.displayBold, fontSize: 26, color: PLANK.edge, textAlign: 'center' },
  sub: { fontFamily: fonts.bodyBlack, fontSize: 14, color: '#7A5A3A', textAlign: 'center', marginTop: -8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, borderRadius: 12, borderWidth: 2, borderColor: 'rgba(74,42,16,0.25)' },
  rowReady: { borderColor: colors.gold, backgroundColor: 'rgba(255,214,107,0.18)' },
  chest: { width: 54, height: 54, resizeMode: 'contain' },
  prize: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 },
  prizeIcon: { width: 30, height: 30, resizeMode: 'contain' },
  prizeCard: { width: 22, height: 30, resizeMode: 'contain', marginHorizontal: 2 },
  side: { width: 84, alignItems: 'center' },
  when: { fontFamily: fonts.bodyBlack, fontSize: 13, lineHeight: 16, color: '#7A5A3A', textAlign: 'center' },
  got: { flex: 1, fontFamily: fonts.displayBold, fontSize: 16, color: '#7A5A3A' },
});
