// Šef Balkana "Brana-matik 3000": tri faze uz traku brane (balkan/nivoi.md, skripta.md sekcija 5).
// Napredak se čuva — izgubljena faza se ponavlja sama, ne cijela borba.

import { MAP_BG } from '../components/ui';
import { BgSafeArea } from '../components/BgSafeArea';
import { PlankCard, plankText } from '../components/Plank';
import React, { useMemo, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from '../components/AppText';
import { colors, fonts, radii } from '../theme';
import { ChunkyButton } from '../components/ChunkyButton';
import { BattleScreen } from './BattleScreen';
import { QuizScreen } from './QuizScreen';
import { useGame } from '../state/game';
import { BALKAN_IDS, CARDS, EMOJI } from '../game/display';
import { BOSS_LINES, SPEAKER, withName, type Line } from '../game/script';
import { Lik, poseForLine } from '../components/Lik';
import { BOSS_QUICK } from '../engine/levels';
import { makeRng } from '../engine/rng';
import {
  DAM_MAX,
  DAM_PER_ROUND,
  QUICK_PASS,
  CONTINUE_PEARLS,
  afterDuelPhase,
  afterQuickPhase,
  withContinue,
  bossWon,
  bossStars,
  finalDecks,
  newBoss,
  type BossProgress,
} from '../engine/boss';

const ALL = ['brzina', 'tezina', 'duzina', 'zivot'] as const;

export function DamBar({ dam }: { dam: number }) {
  return (
    <View style={styles.damWrap}>
      <Text style={styles.damLabel}>Brana-matik 3000</Text>
      <View style={styles.damTrack}>
        <View style={[styles.damFill, { width: `${(dam / DAM_MAX) * 100}%` }]} />
      </View>
      <Text style={styles.damNum}>{dam}/{DAM_MAX}</Text>
    </View>
  );
}

export function BossScreen({
  owned,
  onExit,
  onWin,
}: {
  owned: string[];
  onExit: () => void;
  onWin: (stars: 0 | 1 | 2 | 3) => void;
}) {
  const stored = useGame((s) => s.boss);
  const setBoss = useGame((s) => s.setBoss);
  const pearls = useGame((s) => s.pearls);
  const spendPearls = useGame((s) => s.spendPearls);
  const nickname = useGame((s) => s.nickname);

  const [p, setP] = useState<BossProgress>(stored ?? newBoss());
  const [mode, setMode] = useState<'intro' | 'play' | 'lost'>('intro');
  const [attempt, setAttempt] = useState(0);
  const [liveDam, setLiveDam] = useState(p.dam);
  const final = useMemo(() => finalDecks(BALKAN_IDS, makeRng((Date.now() + attempt) & 0xffffffff)), [attempt]);

  const save = (next: BossProgress) => {
    setP(next);
    setBoss(next);
    setLiveDam(next.dam);
  };

  const finishPhase = (next: BossProgress) => {
    if (bossWon(next)) {
      setBoss(null);
      onWin(bossStars(next));
      return;
    }
    save(next);
    setAttempt((a) => a + 1);
    setMode(next.phase === p.phase ? 'lost' : 'intro');
  };

  const header = <DamBar dam={liveDam} />;

  if (mode === 'intro') {
    const line: Line =
      p.phase === 1
        ? { who: 'riki', text: 'Moja brana, moja pravila! Hajde, probaj!' }
        : p.phase === 2
          ? BOSS_LINES.quick
          : { who: 'riki', text: `${BOSS_LINES.final.text} Imam ${final.trumps.map((id) => `${EMOJI[id]} ${CARDS[id].ime.bs.toLowerCase()}`).join(' i ')}!` };
    const what =
      p.phase === 1
        ? `Faza 1 od 3 — duel, 8 karata. Svaka osvojena runda skida ${DAM_PER_ROUND} sa brane. Treba pobijediti.`
        : p.phase === 2
          ? `Faza 2 od 3 — brza runda: 6 pitanja, 10 sekundi za svako. Treba bar ${QUICK_PASS} tačna.`
          : 'Faza 3 od 3 — finalni duel. Riki pamti svaku kartu koja izađe. Pobjeda ruši branu!';
    return (
      <BgSafeArea source={MAP_BG[3]} style={styles.safe}>
        <DamBar dam={p.dam} />
        <PlankCard innerStyle={styles.card}>
          <Lik who={line.who} pose={poseForLine(line)} size={140} />
          <Text style={styles.who}>{SPEAKER[line.who].name}</Text>
          <Text style={styles.text}>„{withName(line.text, nickname)}“</Text>
        </PlankCard>
        <Text style={styles.what}>{what}</Text>
        <ChunkyButton label="Kreni!" onPress={() => setMode('play')} variant="sun" />
        <ChunkyButton label="Nazad na mapu" onPress={onExit} variant="ghost" />
      </BgSafeArea>
    );
  }

  if (mode === 'lost') {
    const canContinue = !p.usedContinue && pearls >= CONTINUE_PEARLS;
    return (
      <BgSafeArea source={MAP_BG[3]} style={styles.safe}>
        <DamBar dam={p.dam} />
        <PlankCard innerStyle={styles.card}>
          <Lik who="vaske" pose="vaske-ohrabruje" size={140} />
          <Text style={styles.text}>„{BOSS_LINES.lost.text}“</Text>
        </PlankCard>
        <Text style={styles.what}>Napredak je sačuvan — sljedeći put krećeš od faze {p.phase}, ne od početka.</Text>
        {canContinue && (
          <ChunkyButton
            label={`Nastavi odmah · ${CONTINUE_PEARLS} ⚪`}
            onPress={() => {
              if (!spendPearls(CONTINUE_PEARLS)) return;
              save(withContinue(p));
              setMode('play');
            }}
            variant="sky"
          />
        )}
        <ChunkyButton label="Pokušaću kasnije" onPress={onExit} variant="ghost" />
      </BgSafeArea>
    );
  }

  if (p.phase === 2) {
    return (
      <QuizScreen
        key={`q${attempt}`}
        owned={owned}
        slots={BOSS_QUICK}
        timer={10}
        title="Brza runda! Svaki tačan je pukotina u brani."
        header={header}
        onExit={onExit}
        onFinish={(_, correct) => finishPhase(afterQuickPhase(p, correct))}
      />
    );
  }

  return (
    <BattleScreen
      key={`d${p.phase}-${attempt}`}
      level={{ id: 'sef', cards: 8, stats: [...ALL], riki: p.phase === 1 ? 'srednje' : 'tesko' }}
      pool={BALKAN_IDS}
      decks={p.phase === 3 ? { player: final.player, riki: final.riki } : undefined}
      label={`Šef · faza ${p.phase}`}
      header={header}
      onRound={(r) => {
        if (p.phase === 1 && r.outcome === 'player') setLiveDam((d) => Math.max(1, d - DAM_PER_ROUND));
      }}
      onExit={onExit}
      onFinish={(o) => finishPhase(afterDuelPhase(p, o.won, Math.round(o.roundShare * o.rounds)))}
    />
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, padding: 20, gap: 14, justifyContent: 'center' },
  card: { padding: 20, alignItems: 'center', gap: 6 },
  who: { fontFamily: fonts.bodyBlack, fontSize: 14, color: colors.inkSoft },
  text: { fontFamily: fonts.body, fontSize: 18, lineHeight: 25, color: colors.ink, textAlign: 'center' },
  what: { fontFamily: fonts.bodyBlack, fontSize: 14, lineHeight: 20, ...plankText, textAlign: 'center' },
  damWrap: { marginHorizontal: 16, marginTop: 4, gap: 3 },
  damLabel: { fontFamily: fonts.bodyBlack, fontSize: 12, color: '#7A4E21', textAlign: 'center' },
  damTrack: { height: 16, backgroundColor: '#EADBC4', borderRadius: radii.pill, overflow: 'hidden', borderWidth: 2, borderColor: '#B98B55' },
  damFill: { height: '100%', backgroundColor: '#A0673A' },
  damNum: { fontFamily: fonts.bodyBlack, fontSize: 11, color: '#7A4E21', textAlign: 'center' },
});
