// Upoznaj životinju: velika slika, činjenice jedna po jedna, jedno lako pitanje, karta u Atlas.
// Ne može se izgubiti — na netačan odgovor Vaske pokaže tačan i pita ponovo.

import { BgSafeArea } from '../components/BgSafeArea';
import { Plank, PlankCard, plankText } from '../components/Plank';
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { Text } from '../components/AppText';
import { colors, fonts, radii } from '../theme';
import { CARDS, EMOJI, RARITY_COLOR, RARITY_LABEL, BANK } from '../game/display';
import { fromBank } from '../engine/questions';
import { ChunkyButton } from '../components/ChunkyButton';
import { Confetti } from '../components/Confetti';
import { SPEAKER, type Line } from '../game/script';
import { useGame } from '../state/game';
import { Portret } from '../components/Portret';

export function MeetScreen({
  animal,
  question,
  intro,
  onExit,
  onDone,
  doneLabel = 'U Atlas!',
}: {
  animal: string;
  /** id pitanja iz data/balkan-pitanja.json (T/N ili Dopuni) */
  question?: string;
  intro?: Line;
  onExit: () => void;
  onDone: () => void;
  doneLabel?: string;
}) {
  const card = CARDS[animal];
  const facts = card.cinjenice.slice(0, 4);
  const item = BANK.find((b) => b.id === question && !b.provjeriti) ?? BANK.find((b) => b.zivotinja === animal && b.tip === 'tn' && !b.provjeriti);
  const q = item ? fromBank(item) : null;
  const [step, setStep] = useState(0); // 0..facts-1 činjenice, facts = pitanje, facts+1 = karta
  const [wrong, setWrong] = useState(false);
  const learn = useGame((s) => s.learn);
  const [burst, setBurst] = useState(0);

  const answer = (v: boolean | string) => {
    if (!q || v === (q.kind === 'tn' ? q.answer : q.correct)) {
      if (q && !wrong) learn([animal]);
      setWrong(false);
      setBurst(1);
      setStep(facts.length + 1);
    } else setWrong(true);
  };

  return (
    <BgSafeArea style={styles.safe} edges={['top', 'bottom']}>
      <Pressable onPress={onExit} style={styles.closeWrap}>
        <Plank radius={19}>
          <View style={styles.close}>
            <Ionicons name="close" size={22} style={plankText} />
          </View>
        </Plank>
      </Pressable>

      <View style={styles.hero}>
        <Portret id={animal} size={170} radius={28} style={{ borderWidth: 4, borderColor: RARITY_COLOR[card.rijetkost] }} />
        <PlankCard innerStyle={styles.namePlaque}>
          <Text style={styles.name}>{card.ime.bs}</Text>
          <Text style={[styles.rarity, { backgroundColor: RARITY_COLOR[card.rijetkost] }]}>{RARITY_LABEL[card.rijetkost]}</Text>
        </PlankCard>
      </View>

      <View style={styles.body}>
        {step === 0 && intro && (
          <Text style={styles.intro}>
            {SPEAKER[intro.who].name}: {intro.text}
          </Text>
        )}

        {step < facts.length && (
          <>
            <Text style={styles.counter}>Zanimljivost {step + 1} od {facts.length}</Text>
            <PlankCard innerStyle={styles.factBox}>
              <Text style={styles.fact}>{facts[step].bs}</Text>
            </PlankCard>
            <ChunkyButton label="Dalje" onPress={() => setStep(step + 1)} variant="sky" />
          </>
        )}

        {step === facts.length && q && (
          <>
            <Text style={styles.counter}>Vaske pita: {q.kind === 'tn' ? 'tačno ili netačno?' : 'šta fali?'}</Text>
            <PlankCard innerStyle={styles.factBox}>
              <Text style={styles.fact}>{q.kind === 'tn' ? `„${q.text}“` : q.text.replace('___', '_____')}</Text>
            </PlankCard>
            {wrong && <Text style={styles.wrong}>Skoro! Pogledaj ponovo šta smo upravo pročitali.</Text>}
            {q.kind === 'tn' ? (
              <View style={styles.row}>
                <ChunkyButton label="Tačno" onPress={() => answer(true)} variant="leaf" style={{ flex: 1 }} />
                <ChunkyButton label="Netačno" onPress={() => answer(false)} variant="coral" style={{ flex: 1 }} />
              </View>
            ) : (
              <View style={{ gap: 8 }}>
                {q.options.map((o) => (
                  <ChunkyButton key={o} label={o} onPress={() => answer(o)} variant="ghost" />
                ))}
              </View>
            )}
          </>
        )}

        {step === facts.length + 1 && (
          <>
            <Text style={styles.counter}>Tako je! {q?.why}</Text>
            <PlankCard innerStyle={styles.factBox}>
              <Text style={styles.fact}>Nova karta: {card.ime.bs} ulijeće u tvoj Atlas!</Text>
            </PlankCard>
            <ChunkyButton label={doneLabel} onPress={onDone} variant="sun" />
          </>
        )}
      </View>
      <Confetti burstKey={burst} />
    </BgSafeArea>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  closeWrap: { position: 'absolute', top: 12, left: 12, zIndex: 2 },
  close: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  closeText: { fontSize: 16, color: colors.plaque, fontFamily: fonts.bodyBlack },
  hero: { alignItems: 'center', paddingTop: 36, gap: 10 },
  emoji: { fontSize: 110 },
  namePlaque: { paddingHorizontal: 18, paddingVertical: 8, alignItems: 'center', gap: 4 },
  name: { fontFamily: fonts.displayBold, fontSize: 26, color: colors.plaque },
  rarity: { fontFamily: fonts.bodyBlack, fontSize: 11, color: '#fff', paddingHorizontal: 10, paddingVertical: 3, borderRadius: radii.pill, overflow: 'hidden' },
  body: { flex: 1, padding: 18, gap: 12, justifyContent: 'flex-end' },
  intro: { fontFamily: fonts.body, fontSize: 15, ...plankText, textAlign: 'center' },
  counter: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.woodText, textAlign: 'center' },
  factBox: { padding: 18, minHeight: 110, justifyContent: 'center' },
  fact: { fontFamily: fonts.body, fontSize: 18, lineHeight: 26, color: colors.ink, textAlign: 'center' },
  wrong: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.coral, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 10 },
});
