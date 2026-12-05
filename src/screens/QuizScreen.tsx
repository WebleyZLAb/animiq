// Sovin kviz: poređenje, Tačno/Netačno, Dopuni, Gdje živi i Poredaj (balkan/pitanja.md).
// Brza runda šefa koristi isti ekran sa tajmerom od 10 s po pitanju.

import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, ImageBackground } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { colors, fonts } from '../theme';
import { CARDS, STAT_INFO, fmt, BANK, ZONE_OF, ZONE_LABEL } from '../game/display';
import { COMPARE_QUESTION, quizStars } from '../engine/quiz';
import { buildQuiz, isCorrect, questionAnimals, pipRemovable, shuffleOptions, type Answer, type Question, type QuizSlot } from '../engine/questions';
import { makeRng } from '../engine/rng';
import { ChunkyButton } from '../components/ChunkyButton';
import { Confetti } from '../components/Confetti';
import { REACT, SPEAKER, type Line } from '../game/script';
import { Lik } from '../components/Lik';
import { useGame } from '../state/game';
import { Portret } from '../components/Portret';
import { UI } from '../components/ui';

const ORDER_TITLE: Record<string, string> = {
  tezina: 'Poredaj od najlakšeg do najtežeg',
  brzina: 'Poredaj od najsporijeg do najbržeg',
  duzina: 'Poredaj od najkraćeg do najdužeg',
  zivot: 'Poredaj od najkraćeg do najdužeg života',
};

export function QuizScreen({
  owned,
  slots,
  intro,
  timer,
  title,
  header,
  onExit,
  onFinish,
}: {
  owned: string[];
  slots: QuizSlot[];
  intro?: Line;
  /** sekundi po pitanju (brza runda šefa) */
  timer?: number;
  title?: string;
  header?: React.ReactNode;
  onExit: () => void;
  onFinish: (stars: 0 | 1 | 2 | 3, correct: number, total: number) => void;
}) {
  const rng = useMemo(() => makeRng(Date.now() & 0xffffffff), []);
  const questions = useMemo(
    () => buildQuiz(slots, { owned, cards: CARDS, bank: BANK, zones: ZONE_OF as any, rng }).map((q) => shuffleOptions(q, rng)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const pipHints = useGame((s) => s.pipHints);
  const usePip = useGame((s) => s.usePipHint);
  const learn = useGame((s) => s.learn);

  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [order, setOrder] = useState<string[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [correct, setCorrect] = useState(0);
  const [streak, setStreak] = useState(0);
  const [burst, setBurst] = useState(0);
  const [line, setLine] = useState(intro?.text ?? '');
  const [left, setLeft] = useState(timer ?? 0);

  const q: Question | undefined = questions[i];
  const answered = answer !== null;

  // tajmer brze runde: kad istekne, pitanje se računa kao netačno
  useEffect(() => {
    if (!timer || answered || !q) return;
    setLeft(timer);
    const t = setInterval(() => setLeft((v) => v - 1), 1000);
    return () => clearInterval(t);
  }, [i, timer, answered, q]);
  useEffect(() => {
    if (timer && !answered && left <= 0 && q) submit('__vrijeme__');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  if (!q) return null;

  function submit(a: Answer) {
    if (answered || !q) return;
    setAnswer(a);
    const ok = isCorrect(q, a);
    if (ok) {
      learn(questionAnimals(q));
      setCorrect((c) => c + 1);
      const s = streak + 1;
      setStreak(s);
      setBurst((b) => b + 1);
      setLine(s >= 3 ? `${REACT.sofijaCorrect()} Tri zaredom — combo! ✨` : REACT.sofijaCorrect());
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else {
      setStreak(0);
      setLine(a === '__vrijeme__' ? 'Vrijeme je isteklo! Idemo dalje.' : REACT.sofijaWrong());
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    }
  }

  function next() {
    if (i + 1 >= questions.length) {
      onFinish(quizStars(correct, questions.length), correct, questions.length);
      return;
    }
    setI(i + 1);
    setAnswer(null);
    setOrder([]);
    setRemoved([]);
    setLine('');
  }

  function pip() {
    if (!q) return;
    const gone = pipRemovable(q, removed, rng);
    if (!gone || !usePip()) return;
    setRemoved([...removed, gone]);
    setLine(`${SPEAKER.pip.emoji} ${REACT.pipHint()}`);
  }

  function tapOrder(id: string) {
    if (answered || !q || q.kind !== 'poredaj') return;
    const nextOrder = order.includes(id) ? order.filter((x) => x !== id) : [...order, id];
    setOrder(nextOrder);
    if (nextOrder.length === q.options.length) submit(nextOrder);
  }

  const ok = answered && isCorrect(q, answer!);
  const canPip = !answered && pipHints > 0 && (q.kind === 'dop' || q.kind === 'gdje') && removed.length === 0;

  const pick = (isRight: boolean, isMine: boolean): OptState => (!answered ? 'idle' : isRight ? 'right' : isMine ? 'wrong' : 'idle');

  return (
    <ImageBackground source={UI.quizBg} style={styles.bg} imageStyle={styles.bgImage} resizeMode="cover">
      <View style={styles.dim} pointerEvents="none" />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.bar}>
          <Pressable onPress={onExit} style={styles.exit}>
            <Text style={styles.exitText}>✕</Text>
          </Pressable>
          <View style={styles.countPill}>
            <Text style={styles.countText}>
              {i + 1} / {questions.length}
            </Text>
          </View>
          <View style={{ flex: 1 }} />
          {!!timer && !answered && (
            <View style={[styles.streakPill, left <= 3 && { backgroundColor: colors.coral }]}>
              <Text style={styles.streakText}>⏱️ {Math.max(0, left)}</Text>
            </View>
          )}
          {streak >= 2 && (
            <View style={styles.streakPill}>
              <Text style={styles.streakText}>🔥 x{streak}</Text>
            </View>
          )}
        </View>
        {header}

        <ScrollView contentContainerStyle={styles.body}>
          <View style={styles.sofija}>
            <Lik who="sofija" size={134} />
            <View style={styles.bubble}>
              <Text style={styles.bubbleText}>{line || title || 'Sova Sofija pita:'}</Text>
            </View>
          </View>

          <View style={styles.board}>
            <View style={[styles.leaf, { left: 10 }]} />
            <View style={[styles.leaf, { right: 10 }]} />

            {q.kind === 'compare' && (
              <>
                <Text style={styles.question}>{COMPARE_QUESTION[q.stat].bs}</Text>
                <View style={styles.pair}>
                  {q.options.map((id) => (
                    <Pressable key={id} onPress={() => submit(id)} style={styles.pairItem} disabled={answered}>
                      <Portret id={id} size={128} radius={16} style={styles.pic} />
                      {answered && <Text style={styles.picVal}>{fmt(CARDS[id].stats[q.stat])} {STAT_INFO[q.stat].unit}</Text>}
                    </Pressable>
                  ))}
                </View>
              </>
            )}

            {(q.kind === 'tn' || q.kind === 'dop') && (
              <>
                <Text style={styles.small}>{q.kind === 'tn' ? 'Tačno ili netačno?' : 'Dopuni rečenicu'}</Text>
                <Portret id={q.animal} size={104} radius={16} style={[styles.pic, { alignSelf: 'center' }]} />
                <Text style={styles.statementText}>
                  {q.kind === 'tn' ? `„${q.text}“` : q.text.replace('___', answered ? q.correct.toUpperCase() : '_____')}
                </Text>
              </>
            )}

            {q.kind === 'gdje' && (
              <>
                <Text style={styles.question}>Gdje živi {CARDS[q.animal].ime.bs.toLowerCase()}?</Text>
                <Portret id={q.animal} size={150} radius={18} style={[styles.pic, { alignSelf: 'center' }]} />
              </>
            )}

            {q.kind === 'poredaj' && (
              <>
                <Text style={styles.question}>{ORDER_TITLE[q.stat]}</Text>
                <Text style={styles.small}>Tapni životinje redom: prvo {q.stat === 'tezina' ? 'najlakšu' : 'najmanju'}.</Text>
                <View style={styles.pair}>
                  {q.options.map((id) => {
                    const pos = order.indexOf(id);
                    const right = answered && q.correct[pos] === id;
                    return (
                      <AnimalOption
                        key={id}
                        id={id}
                        badge={pos >= 0 ? String(pos + 1) : undefined}
                        state={!answered ? (pos >= 0 ? 'chosen' : 'idle') : right ? 'right' : 'wrong'}
                        sub={answered ? `${fmt(CARDS[id].stats[q.stat])} ${STAT_INFO[q.stat].unit}` : undefined}
                        onPress={() => tapOrder(id)}
                      />
                    );
                  })}
                </View>
              </>
            )}
          </View>

          <View style={styles.answers}>
            {q.kind === 'compare' &&
              q.options.map((id) => (
                <AnswerPill key={id} label={CARDS[id].ime.bs} animal={id} state={pick(id === q.correct, id === answer)} onPress={() => submit(id)} />
              ))}
            {q.kind === 'tn' && (
              <View style={styles.twoCol}>
                {[true, false].map((v) => (
                  <View key={String(v)} style={{ flex: 1 }}>
                    <AnswerPill compact label={v ? 'Tačno' : 'Netačno'} state={pick(v === q.answer, v === answer)} onPress={() => submit(v)} />
                  </View>
                ))}
              </View>
            )}
            {q.kind === 'dop' &&
              q.options
                .filter((o) => !removed.includes(o))
                .map((o) => <AnswerPill key={o} label={o} state={pick(o === q.correct, o === answer)} onPress={() => submit(o)} />)}
            {q.kind === 'gdje' &&
              q.options
                .filter((z) => !removed.includes(z))
                .map((z) => (
                  <AnswerPill key={z} label={`${ZONE_LABEL[z].icon}  ${ZONE_LABEL[z].bs}`} state={pick(z === q.correct, z === answer)} onPress={() => submit(z)} />
                ))}
          </View>

          {answered && (
            <View style={styles.footer}>
              <View style={[styles.explainBox, { borderColor: ok ? colors.leaf : colors.coral }]}>
                <Text style={[styles.explain, { color: ok ? colors.leafDark : colors.coralDark }]}>{explain(q)}</Text>
              </View>
              <ChunkyButton label={i + 1 >= questions.length ? 'Kraj' : 'Dalje'} onPress={next} variant="leaf" />
            </View>
          )}
        </ScrollView>

        {canPip && (
          <Pressable onPress={pip} style={styles.pip}>
            <Lik who="pip" size={74} />
            <View style={styles.pipBtn}>
              <Text style={styles.pipIcon}>💡</Text>
              <View style={styles.pipCount}>
                <Text style={styles.pipCountText}>{pipHints}</Text>
              </View>
            </View>
          </Pressable>
        )}
      </SafeAreaView>
      <Confetti burstKey={burst} />
    </ImageBackground>
  );
}

function explain(q: Question): string {
  switch (q.kind) {
    case 'compare': {
      const [a, b] = q.options;
      const u = STAT_INFO[q.stat].unit;
      return `${CARDS[a].ime.bs}: ${fmt(CARDS[a].stats[q.stat])} ${u} · ${CARDS[b].ime.bs}: ${fmt(CARDS[b].stats[q.stat])} ${u}`;
    }
    case 'tn':
      return `${q.answer ? 'Tačno!' : 'Netačno!'} ${q.why}`;
    case 'dop':
      return `„${q.correct}“ — ${q.why}`;
    case 'gdje':
      return `${CARDS[q.animal].ime.bs} živi: ${ZONE_LABEL[q.correct].icon} ${ZONE_LABEL[q.correct].bs.toLowerCase()}.`;
    case 'poredaj':
      return `Redom: ${q.correct.map((id) => CARDS[id].ime.bs).join(' → ')}`;
  }
}

type OptState = 'idle' | 'right' | 'wrong' | 'chosen';

function AnswerPill({ label, animal, state, compact, onPress }: { label: string; animal?: string; state: OptState; compact?: boolean; onPress: () => void }) {
  const right = state === 'right';
  const wrong = state === 'wrong';
  return (
    <Pressable onPress={onPress} style={[styles.pill, right && styles.pillRight, wrong && styles.pillWrong]}>
      {animal && <Portret id={animal} size={46} radius={23} style={styles.pillPic} />}
      <Text style={[styles.pillText, { paddingLeft: animal ? 46 : 4, paddingRight: animal || ((right || wrong) && !compact) ? 46 : 4 }, (right || wrong) && { color: '#fff' }]} numberOfLines={2}>
        {label.toUpperCase()}
      </Text>
      {(right || wrong) && (
        <View style={[styles.pillMark, compact && styles.pillMarkCompact, { backgroundColor: right ? colors.leafDark : colors.coralDark }]}>
          <Text style={styles.pillMarkText}>{right ? '✓' : '✗'}</Text>
        </View>
      )}
    </Pressable>
  );
}

function AnimalOption({ id, state, sub, badge, onPress }: { id: string; state: OptState; sub?: string; badge?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.option, optStyle(state)]}>
      <Portret id={id} size={76} radius={12} />
      <Text style={styles.optName} numberOfLines={1}>{CARDS[id].ime.bs}</Text>
      {sub && <Text style={styles.optVal}>{sub}</Text>}
      {badge && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      )}
    </Pressable>
  );
}

function optStyle(s: OptState) {
  return s === 'right' ? styles.right : s === 'wrong' ? styles.wrongOpt : s === 'chosen' ? styles.chosen : null;
}

const outline = { textShadowColor: 'rgba(0,0,0,0.4)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 2 };

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#3B2414' },
  bgImage: { width: '100%', height: '100%' },
  dim: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: 'rgba(30,15,5,0.15)' },
  safe: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingTop: 6 },
  exit: {
    width: 42, height: 42, borderRadius: 12, backgroundColor: colors.coral, borderWidth: 3, borderColor: '#fff',
    alignItems: 'center', justifyContent: 'center', shadowColor: colors.coralDark, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 1, shadowRadius: 0,
  },
  exitText: { fontFamily: fonts.displayBold, fontSize: 20, color: '#fff' },
  countPill: { backgroundColor: colors.leaf, borderRadius: 999, borderWidth: 3, borderColor: colors.gold, paddingHorizontal: 16, paddingVertical: 4 },
  countText: { fontFamily: fonts.displayBold, fontSize: 18, color: '#fff', ...outline },
  streakPill: { backgroundColor: '#5A2A0E', borderRadius: 999, borderWidth: 3, borderColor: colors.gold, paddingHorizontal: 12, paddingVertical: 4 },
  streakText: { fontFamily: fonts.displayBold, fontSize: 17, color: colors.gold },
  body: { paddingBottom: 110, paddingHorizontal: 16 },
  sofija: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 4, marginBottom: -14, zIndex: 2, paddingLeft: 6 },
  bubble: {
    flex: 1, backgroundColor: '#fff', borderRadius: 16, borderWidth: 3, borderColor: colors.wood, paddingVertical: 8, paddingHorizontal: 12, marginBottom: 26, marginLeft: -6,
  },
  bubbleText: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: colors.ink },
  board: {
    backgroundColor: '#FFF3D6', borderRadius: 20, borderWidth: 5, borderColor: colors.wood, paddingTop: 20, paddingBottom: 14, paddingHorizontal: 12, gap: 10,
    shadowColor: 'rgba(40,20,5,0.55)', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 1, shadowRadius: 0, elevation: 6,
  },
  leaf: { position: 'absolute', top: -10, width: 22, height: 14, borderRadius: 10, backgroundColor: '#5DAE3A', borderWidth: 2, borderColor: '#2F7A1E' },
  question: { fontFamily: fonts.displayBold, fontSize: 26, lineHeight: 31, color: colors.plaque, textAlign: 'center' },
  small: { fontFamily: fonts.bodyBlack, fontSize: 14, color: colors.wood, textAlign: 'center' },
  pair: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  pairItem: { alignItems: 'center', gap: 4 },
  pic: { borderWidth: 3, borderColor: '#fff' },
  picVal: { fontFamily: fonts.displayBold, fontSize: 16, color: colors.plaque },
  statementText: { fontFamily: fonts.display, fontSize: 20, lineHeight: 27, color: '#3A2410', textAlign: 'center', paddingHorizontal: 4 },
  answers: { gap: 10, marginTop: 14 },
  twoCol: { flexDirection: 'row', gap: 10 },
  pill: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 62, backgroundColor: '#FFF3D6', borderRadius: 999,
    borderWidth: 4, borderColor: colors.wood, paddingHorizontal: 12, paddingVertical: 6,
    shadowColor: '#5A3510', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 1, shadowRadius: 0, elevation: 4,
  },
  pillRight: { backgroundColor: colors.leaf, borderColor: '#D9FFC9' },
  pillWrong: { backgroundColor: colors.coral, borderColor: '#FFD9D9' },
  pillPic: { position: 'absolute', left: 8, borderWidth: 2, borderColor: '#fff' },
  pillText: { fontFamily: fonts.displayBold, fontSize: 21, color: colors.plaque, textAlign: 'center' },
  pillMark: { position: 'absolute', right: 8, width: 42, height: 42, borderRadius: 21, borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  pillMarkCompact: { top: -12, right: -8, width: 34, height: 34 },
  pillMarkText: { fontFamily: fonts.displayBold, fontSize: 22, color: '#fff' },
  option: { flex: 1, maxWidth: 110, backgroundColor: '#fff', borderRadius: 16, borderWidth: 3, borderColor: '#E8C987', alignItems: 'center', padding: 6, gap: 3 },
  right: { borderColor: colors.leaf, backgroundColor: colors.leafPale },
  wrongOpt: { borderColor: colors.coral, backgroundColor: '#FFECEC' },
  chosen: { borderColor: colors.violet, backgroundColor: '#F7F0FF' },
  badge: { position: 'absolute', top: -8, right: -8, width: 30, height: 30, borderRadius: 15, backgroundColor: colors.violet, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontFamily: fonts.displayBold, fontSize: 16, color: '#fff' },
  optName: { fontFamily: fonts.display, fontSize: 14, color: colors.ink, textAlign: 'center' },
  optVal: { fontFamily: fonts.bodyBlack, fontSize: 12, color: colors.inkSoft },
  pip: { position: 'absolute', right: 8, bottom: 8, flexDirection: 'row', alignItems: 'flex-end' },
  pipBtn: {
    width: 62, height: 62, borderRadius: 18, backgroundColor: colors.sun, borderWidth: 3, borderColor: '#FFF1B8', alignItems: 'center', justifyContent: 'center',
    marginLeft: -14, shadowColor: colors.sunDark, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 1, shadowRadius: 0,
  },
  pipIcon: { fontSize: 28 },
  pipCount: { position: 'absolute', right: -6, bottom: -6, width: 26, height: 26, borderRadius: 13, backgroundColor: '#3A2410', borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  pipCountText: { fontFamily: fonts.displayBold, fontSize: 13, color: '#fff' },
  footer: { gap: 10, marginTop: 14 },
  explainBox: { backgroundColor: '#FFF8EC', borderRadius: 16, borderWidth: 3, padding: 10 },
  explain: { fontFamily: fonts.bodyBlack, fontSize: 15, lineHeight: 21, textAlign: 'center' },
});
