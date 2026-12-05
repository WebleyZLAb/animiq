// Strip: niz replika likova, jedna po jedna (početak i kraj epizode, šef).

import React, { useState } from 'react';
import { Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, radii, woodPanel } from '../theme';
import { ChunkyButton } from '../components/ChunkyButton';
import { SPEAKER, withName, type Line } from '../game/script';
import { useGame } from '../state/game';
import { Lik, poseForLine } from '../components/Lik';
import { Surface } from '../components/Surface';

export function ComicScreen({
  title,
  lines,
  doneLabel = 'Krenimo!',
  onDone,
}: {
  title: string;
  lines: Line[];
  doneLabel?: string;
  onDone: () => void;
}) {
  const nickname = useGame((s) => s.nickname);
  const [step, setStep] = useState(0);
  const line = lines[step];
  if (!line) return null;
  const last = step + 1 >= lines.length;

  return (
    <SafeAreaView style={styles.safe}>
      <Text style={styles.title}>{title}</Text>
      <Surface texture="parchment" style={styles.panel}>
        <Lik key={step} who={line.who} pose={poseForLine(line)} size={170} />
        <Text style={styles.who}>{SPEAKER[line.who].name}</Text>
        <Text style={styles.text}>„{withName(line.text, nickname)}“</Text>
      </Surface>
      <Text style={styles.dots}>{lines.map((_, k) => (k === step ? '●' : '○')).join(' ')}</Text>
      <ChunkyButton label={last ? doneLabel : 'Dalje'} onPress={() => (last ? onDone() : setStep(step + 1))} variant="sun" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', padding: 24, gap: 18 },
  title: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.plaque, textAlign: 'center' },
  panel: { ...woodPanel('lg'), padding: 24, alignItems: 'center', gap: 8 },
  who: { fontFamily: fonts.bodyBlack, fontSize: 14, color: colors.inkSoft },
  text: { fontFamily: fonts.body, fontSize: 19, lineHeight: 27, color: colors.ink, textAlign: 'center' },
  dots: { fontSize: 12, color: colors.woodText, textAlign: 'center' },
});
