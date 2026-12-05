// Rikijeva varka (vrste-igara.md, pitanja.md sekcija 3): Riki samouvjereno tvrdi nešto, dijete
// bira Istina ili Varka. Mješavina laži i istina, da dijete ne pogađa uvijek "varka".
// Zvjezdice po broju grešaka: 3★ bez greške · 2★ jedna · 1★ dvije.

import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { colors, fonts, radii } from '../theme';
import { EMOJI, TRICKS } from '../game/display';
import { trickStars } from '../engine/quiz';
import { makeRng, shuffled } from '../engine/rng';
import { ChunkyButton } from '../components/ChunkyButton';
import { Confetti } from '../components/Confetti';
import { REACT, SPEAKER, type Line } from '../game/script';
import { Lik } from '../components/Lik';
import { useGame } from '../state/game';
import { Portret } from '../components/Portret';
import { Surface } from '../components/Surface';

export function TrickScreen({
  statements,
  pipHint,
  intro,
  onExit,
  onFinish,
}: {
  statements: string[];
  pipHint?: string;
  intro?: Line;
  onExit: () => void;
  onFinish: (stars: 0 | 1 | 2 | 3, mistakes: number, total: number) => void;
}) {
  const items = useMemo(
    () => shuffled(statements.filter((id) => TRICKS[id]), makeRng(Date.now() & 0xffffffff)).map((id) => TRICKS[id]),
    [statements],
  );
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<boolean | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const learn = useGame((s) => s.learn);
  const [burst, setBurst] = useState(0);

  const t = items[i];
  if (!t) return null;
  const answered = picked !== null;
  const right = answered && picked === t.istina;

  const choose = (saysTrue: boolean) => {
    if (answered) return;
    setPicked(saysTrue);
    if (saysTrue === t.istina) {
      learn([t.zivotinja]);
      setBurst((b) => b + 1);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else {
      setMistakes((m) => m + 1);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    }
  };

  const next = () => {
    if (i + 1 >= items.length) {
      onFinish(trickStars(mistakes), mistakes, items.length);
      return;
    }
    setI(i + 1);
    setPicked(null);
  };

  // ko govori poslije odgovora
  let after: Line;
  if (!t.istina) after = right ? { who: 'vaske', text: `Uhvatili smo ga! ${t.odgovor}` } : { who: 'vaske', text: `I ja sam to mislio! Ali gledaj: ${t.odgovor}` };
  else after = { who: (t.govori as Line['who']) ?? 'riki', text: right ? t.odgovor : `${REACT.rikiFooled()} Ovo je bila istina!` };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.bar}>
        <Pressable onPress={onExit} style={styles.iconBtnWrap}>
          <Surface texture="parchment" style={styles.iconBtn}>
            <Text style={styles.iconBtnText}>✕</Text>
          </Surface>
        </Pressable>
        <Text style={styles.title}>Rikijeva varka · {i + 1}/{items.length}</Text>
        <Text style={styles.mistakes}>{'❌'.repeat(mistakes)}</Text>
      </View>

      {i === 0 && !answered && intro && (
        <Text style={styles.intro}>
          {SPEAKER[intro.who].emoji} {intro.text}
        </Text>
      )}

      <View style={styles.stage}>
        <Lik who="riki" pose={answered ? (right ? 'riki-ljut' : 'riki-moje') : 'riki-laze'} size={150} />
        <Surface texture="parchment" style={styles.claim}>
          <Text style={styles.claimWho}>Riki tvrdi:</Text>
          <Text style={styles.claimText}>„{t.bs}“</Text>
          <Portret id={t.zivotinja} size={84} style={{ alignSelf: 'center', marginTop: 6 }} />
        </Surface>
        {pipHint === t.id && !answered && (
          <Text style={styles.pip}>{SPEAKER.pip.emoji} Pip (sneno): „Mmm... mislim da je ovo stvarno tačno...“</Text>
        )}
      </View>

      {!answered ? (
        <View style={styles.row}>
          <ChunkyButton label="✓ Istina" onPress={() => choose(true)} variant="leaf" style={{ flex: 1 }} />
          <ChunkyButton label="🦝 Varka!" onPress={() => choose(false)} variant="coral" style={{ flex: 1 }} />
        </View>
      ) : (
        <View style={styles.footer}>
          <Surface texture="parchment" style={[styles.answer, { borderColor: right ? colors.leaf : colors.coral }]}>
            <Text style={styles.answerWho}>
              {SPEAKER[after.who].emoji} {SPEAKER[after.who].name}
            </Text>
            <Text style={styles.answerText}>{after.text}</Text>
            {!t.istina && right && <Text style={styles.rikiLine}>🦝 {REACT.rikiCaught()}</Text>}
          </Surface>
          <ChunkyButton label={i + 1 >= items.length ? 'Kraj' : 'Dalje'} onPress={next} variant="sun" />
        </View>
      )}
      <Confetti burstKey={burst} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingTop: 6 },
  iconBtnWrap: {},
  iconBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 2.5, borderColor: colors.wood, alignItems: 'center', justifyContent: 'center' },
  iconBtnText: { fontSize: 16, color: colors.plaque, fontFamily: fonts.bodyBlack },
  title: { flex: 1, textAlign: 'center', fontFamily: fonts.display, fontSize: 15, color: colors.woodText },
  mistakes: { width: 60, textAlign: 'right', fontSize: 12 },
  intro: { fontFamily: fonts.body, fontSize: 15, color: colors.woodText, textAlign: 'center', paddingHorizontal: 20, marginTop: 8 },
  stage: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, paddingHorizontal: 18 },
  riki: { alignSelf: 'center' },
  claim: { alignSelf: 'stretch', borderRadius: radii.lg, borderWidth: 3, borderColor: colors.sun, padding: 18, alignItems: 'center', gap: 6 },
  claimWho: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.sunDark },
  claimText: { fontFamily: fonts.display, fontSize: 22, lineHeight: 30, color: colors.ink, textAlign: 'center' },
  claimAnimal: { fontSize: 34 },
  pip: { fontFamily: fonts.body, fontSize: 14, color: colors.violetDark, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 10, padding: 18 },
  footer: { padding: 18, gap: 10 },
  answer: { borderRadius: radii.lg, borderWidth: 3, padding: 14, gap: 4 },
  answerWho: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.inkSoft },
  answerText: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, color: colors.ink },
  rikiLine: { fontFamily: fonts.body, fontSize: 14, color: colors.sunDark, marginTop: 4 },
});
