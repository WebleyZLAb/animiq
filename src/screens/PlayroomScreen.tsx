// Igraonica (vrste-igara.md 8b): mini igre bez ribica, sa kartama koje je dijete skupilo.
// Prve 3 igre svake mini igre dnevno daju školjke i XP. Memorija, Složi ime i Razvrstaj su ovdje;
// Brzi kviz koristi QuizScreen. Čišćenje rijeke, Slagalica i Šta jede? čekaju slike i prevlačenje.

import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { colors, fonts, radii, woodPanel } from '../theme';
import { TopHud } from '../components/TopHud';
import { ChunkyButton } from '../components/ChunkyButton';
import { Confetti } from '../components/Confetti';
import { useGame } from '../state/game';
import { CARDS, EMOJI, ZONE_OF, ZONE_LABEL, BALKAN_IDS } from '../game/display';
import { ZONES, type QuizSlot, type Zone } from '../engine/questions';
import { makeRng, sample, shuffled } from '../engine/rng';
import { dayKey } from '../engine/knowledge';
import { playDayFor, rewardedLeft, REWARDED_PER_DAY, type PlayGame } from '../engine/playroom';
import { Portret } from '../components/Portret';
import { Surface } from '../components/Surface';

type Stars = 0 | 1 | 2 | 3;

export const PLAY_GAMES: { id: PlayGame; icon: string; name: string; what: string }[] = [
  { id: 'memorija', icon: '🧠', name: 'Memorija', what: 'Nađi parove: životinja i njeno ime.' },
  { id: 'kviz', icon: '🦉', name: 'Brzi kviz', what: '10 pitanja o tvojim kartama.' },
  { id: 'ime', icon: '🔤', name: 'Složi ime', what: 'Tapni slova redom i složi ime životinje.' },
  { id: 'razvrstaj', icon: '🏞️', name: 'Razvrstaj', what: 'Gdje živi: rijeka, planina ili šuma?' },
];

const SOON = [
  { icon: '🌊', name: 'Čišćenje rijeke' },
  { icon: '🧩', name: 'Slagalica' },
  { icon: '🍓', name: 'Šta jede?' },
];

export const PLAY_QUIZ: QuizSlot[] = [
  { kind: 'compare', count: 4, stats: ['brzina', 'tezina', 'duzina', 'zivot'] },
  { kind: 'tn', count: 3 },
  { kind: 'dop', count: 2 },
  { kind: 'gdje', count: 1 },
];

export function PlayroomScreen({ onBack, onPlay }: { onBack: () => void; onPlay: (g: PlayGame) => void }) {
  const play = useGame((s) => s.play);
  const today = playDayFor(play, dayKey(Date.now()));
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <TopHud onBack={onBack} />
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.title}>🎪 Igraonica</Text>
        <Text style={styles.hint}>
          Besplatno, bez ribica. Prve {REWARDED_PER_DAY} igre svake igre danas daju 🐚 i ⭐.
        </Text>
        {PLAY_GAMES.map((g) => {
          const left = rewardedLeft(today, g.id);
          return (
            <Pressable key={g.id} onPress={() => onPlay(g.id)}>
              <Surface texture="parchmentCardFlat" style={styles.tile}>
                <Text style={styles.tileIcon}>{g.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.tileName}>{g.name}</Text>
                  <Text style={styles.tileWhat}>{g.what}</Text>
                </View>
                <Text style={[styles.tileLeft, !left && { color: colors.inkSoft }]}>
                  {left ? `🎁 ${left}/${REWARDED_PER_DAY}` : 'za zabavu'}
                </Text>
              </Surface>
            </Pressable>
          );
        })}
        <Text style={styles.section}>Uskoro</Text>
        <View style={styles.soonRow}>
          {SOON.map((g) => (
            <Surface key={g.name} texture="parchmentCardFlat" style={styles.soon}>
              <Text style={{ fontSize: 26, opacity: 0.5 }}>{g.icon}</Text>
              <Text style={styles.soonName}>{g.name}</Text>
            </Surface>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ---------- zajedničko ----------

function GameFrame({ title, sub, onExit, children }: { title: string; sub: string; onExit: () => void; children: React.ReactNode }) {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.bar}>
        <Pressable onPress={onExit}>
          <Surface texture="parchment" style={styles.iconBtn}>
            <Text style={styles.iconBtnText}>✕</Text>
          </Surface>
        </Pressable>
        <Text style={styles.barTitle}>{title}</Text>
        <Text style={styles.barSub}>{sub}</Text>
      </View>
      {children}
    </SafeAreaView>
  );
}

const ownedPool = (owned: string[], min: number, extra: string[] = BALKAN_IDS) =>
  owned.length >= min ? owned : [...owned, ...extra.filter((id) => !owned.includes(id))];

// ---------- 🧠 Memorija ----------

type Tile = { key: string; animal: string; face: 'emoji' | 'ime' };

export function MemoryGame({ owned, onExit, onFinish }: { owned: string[]; onExit: () => void; onFinish: (s: Stars) => void }) {
  const rng = useMemo(() => makeRng(Date.now() & 0xffffffff), []);
  const tiles = useMemo<Tile[]>(() => {
    const six = sample(ownedPool(owned, 6), 6, rng);
    return shuffled(six.flatMap((a) => [{ key: `${a}-e`, animal: a, face: 'emoji' as const }, { key: `${a}-i`, animal: a, face: 'ime' as const }]), rng);
  }, [owned, rng]);
  const [open, setOpen] = useState<string[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [burst, setBurst] = useState(0);

  const tap = (t: Tile) => {
    if (open.length >= 2 || open.includes(t.key) || found.includes(t.animal)) return;
    const now = [...open, t.key];
    setOpen(now);
    if (now.length < 2) return;
    const [a, b] = now.map((k) => tiles.find((x) => x.key === k)!);
    if (a.animal === b.animal) {
      const f = [...found, a.animal];
      setFound(f);
      setOpen([]);
      setBurst((x) => x + 1);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      if (f.length === 6) setTimeout(() => onFinish(mistakes <= 3 ? 3 : mistakes <= 7 ? 2 : 1), 700);
    } else {
      setMistakes((m) => m + 1);
      setTimeout(() => setOpen([]), 800);
    }
  };

  return (
    <GameFrame title="🧠 Memorija" sub={`${found.length}/6 · promašaji ${mistakes}`} onExit={onExit}>
      <Confetti burstKey={burst} />
      <View style={styles.grid}>
        {tiles.map((t) => {
          const shown = open.includes(t.key) || found.includes(t.animal);
          return (
            <Pressable key={t.key} onPress={() => tap(t)} style={styles.memWrap}>
              <Surface
                texture={shown ? 'parchmentCard' : 'wood'}
                style={[styles.mem, shown ? styles.memOpen : styles.memClosed, found.includes(t.animal) && styles.memFound]}
              >
                {shown ? (
                  t.face === 'emoji' ? <Portret id={t.animal} size={58} /> : <Text style={styles.memName}>{CARDS[t.animal].ime.bs}</Text>
                ) : (
                  <Text style={{ fontSize: 26 }}>❓</Text>
                )}
              </Surface>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.hint}>Okreni dvije kartice. Par je slika i ime iste životinje.</Text>
    </GameFrame>
  );
}

// ---------- 🔤 Složi ime ----------

const ROUNDS = 4;

export function NameGame({ owned, onExit, onFinish }: { owned: string[]; onExit: () => void; onFinish: (s: Stars) => void }) {
  const rng = useMemo(() => makeRng(Date.now() & 0xffffffff), []);
  const animals = useMemo(() => {
    const pool = ownedPool(owned, ROUNDS).filter((id) => CARDS[id].ime.bs.replace(/\s/g, '').length <= 10);
    return sample(pool, ROUNDS, rng);
  }, [owned, rng]);
  const [round, setRound] = useState(0);
  const [typed, setTyped] = useState(0);
  const [used, setUsed] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [wrongTile, setWrongTile] = useState<number | null>(null);
  const [burst, setBurst] = useState(0);

  const animal = animals[round];
  const word = CARDS[animal].ime.bs.toUpperCase();
  const letters = useMemo(() => [...word].filter((c) => c !== ' '), [word]);
  const tiles = useMemo(() => shuffled(letters.map((c, i) => ({ c, i })), rng), [letters, rng]);
  const done = typed >= letters.length;

  const tap = (idx: number) => {
    if (done || used.includes(idx)) return;
    if (tiles[idx].c === letters[typed]) {
      setUsed([...used, idx]);
      setTyped(typed + 1);
      setWrongTile(null);
      if (typed + 1 >= letters.length) {
        setBurst((b) => b + 1);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
    } else {
      setMistakes((m) => m + 1);
      setWrongTile(idx);
    }
  };

  const next = () => {
    if (round + 1 >= animals.length) {
      onFinish(mistakes <= 1 ? 3 : mistakes <= 4 ? 2 : 1);
      return;
    }
    setRound(round + 1);
    setTyped(0);
    setUsed([]);
    setWrongTile(null);
  };

  // prikaz: slova koja su složena, razmak ostaje razmak
  let k = 0;
  const shown = [...word].map((c) => (c === ' ' ? ' ' : k++ < typed ? c : '_'));

  return (
    <GameFrame title="🔤 Složi ime" sub={`${round + 1}/${animals.length} · greške ${mistakes}`} onExit={onExit}>
      <Confetti burstKey={burst} />
      <View style={styles.center}>
        <Portret id={animal} size={140} />
        <Text style={styles.word}>{shown.join(' ')}</Text>
        <View style={styles.letters}>
          {tiles.map((t, idx) => (
            <Pressable key={idx} onPress={() => tap(idx)}>
              <Surface
                texture="parchmentCard"
                style={[styles.letter, used.includes(idx) && styles.letterUsed, wrongTile === idx && styles.letterWrong]}
              >
                <Text style={styles.letterText}>{t.c}</Text>
              </Surface>
            </Pressable>
          ))}
        </View>
        {done && <ChunkyButton label={round + 1 >= animals.length ? 'Kraj' : 'Dalje'} onPress={next} variant="sun" />}
      </View>
    </GameFrame>
  );
}

// ---------- 🏞️ Razvrstaj ----------

const SORT_COUNT = 8;

export function SortGame({ owned, onExit, onFinish }: { owned: string[]; onExit: () => void; onFinish: (s: Stars) => void }) {
  const rng = useMemo(() => makeRng(Date.now() & 0xffffffff), []);
  const animals = useMemo(() => {
    const withZone = (ids: string[]) => ids.filter((id) => ZONE_OF[id]);
    const mine = withZone(owned);
    const pool = mine.length >= SORT_COUNT ? mine : [...mine, ...withZone(BALKAN_IDS).filter((id) => !mine.includes(id))];
    return sample(pool, SORT_COUNT, rng);
  }, [owned, rng]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<Zone | null>(null);
  const [right, setRight] = useState(0);
  const [burst, setBurst] = useState(0);
  const learn = useGame((s) => s.learn);

  const animal = animals[i];
  const correct = ZONE_OF[animal] as Zone;

  const pick = (z: Zone) => {
    if (picked) return;
    setPicked(z);
    if (z === correct) {
      learn([animal]);
      setRight((r) => r + 1);
      setBurst((b) => b + 1);
    }
  };
  const next = () => {
    if (i + 1 >= animals.length) {
      const r = right;
      onFinish(r >= animals.length ? 3 : r >= animals.length - 2 ? 2 : r >= animals.length / 2 ? 1 : 0);
      return;
    }
    setI(i + 1);
    setPicked(null);
  };

  return (
    <GameFrame title="🏞️ Razvrstaj" sub={`${i + 1}/${animals.length} · tačno ${right}`} onExit={onExit}>
      <Confetti burstKey={burst} />
      <View style={styles.center}>
        <Portret id={animal} size={140} />
        <Text style={styles.word}>{CARDS[animal].ime.bs}</Text>
        <Text style={styles.hint}>Gdje živi?</Text>
        <View style={styles.zones}>
          {ZONES.map((z) => (
            <Pressable key={z} onPress={() => pick(z)}>
              <Surface
                texture="parchmentCard"
                style={[styles.zone, picked && z === correct && styles.zoneOk, picked === z && z !== correct && styles.zoneBad]}
              >
                <Text style={{ fontSize: 34 }}>{ZONE_LABEL[z].icon}</Text>
                <Text style={styles.zoneText}>{ZONE_LABEL[z].bs}</Text>
              </Surface>
            </Pressable>
          ))}
        </View>
        {picked && (
          <>
            <Text style={styles.hint}>
              {picked === correct ? 'Tako je!' : `Ne baš — ${CARDS[animal].ime.bs} živi: ${ZONE_LABEL[correct].bs.toLowerCase()}.`}
            </Text>
            <ChunkyButton label={i + 1 >= animals.length ? 'Kraj' : 'Dalje'} onPress={next} variant="sun" />
          </>
        )}
      </View>
    </GameFrame>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 16, gap: 10, paddingBottom: 30 },
  title: { fontFamily: fonts.displayBold, fontSize: 24, color: colors.plaque, textAlign: 'center' },
  hint: { fontFamily: fonts.body, fontSize: 14, color: colors.woodText, textAlign: 'center', lineHeight: 20, paddingHorizontal: 16 },
  section: { fontFamily: fonts.display, fontSize: 17, color: colors.woodText, marginTop: 8 },
  tile: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radii.md, borderWidth: 3, borderColor: colors.sun, padding: 14 },
  tileIcon: { fontSize: 34 },
  tileName: { fontFamily: fonts.display, fontSize: 17, color: colors.ink },
  tileWhat: { fontFamily: fonts.body, fontSize: 12.5, color: colors.inkSoft },
  tileLeft: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.sunDark },
  soonRow: { flexDirection: 'row', gap: 8 },
  soon: { flex: 1, alignItems: 'center', borderRadius: radii.md, borderWidth: 2, borderColor: colors.wood, borderStyle: 'dashed', padding: 10, gap: 4 },
  soonName: { fontFamily: fonts.bodyBlack, fontSize: 11, color: colors.inkSoft, textAlign: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 8 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 2.5, borderColor: colors.wood, alignItems: 'center', justifyContent: 'center' },
  iconBtnText: { fontFamily: fonts.bodyBlack, fontSize: 16, color: colors.plaque },
  barTitle: { flex: 1, fontFamily: fonts.display, fontSize: 18, color: colors.woodText },
  barSub: { fontFamily: fonts.bodyBlack, fontSize: 12, color: colors.woodText },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, padding: 12 },
  memWrap: { width: '30%', aspectRatio: 1 },
  mem: { width: '100%', height: '100%', borderRadius: radii.md, alignItems: 'center', justifyContent: 'center', borderWidth: 3, padding: 4 },
  memClosed: { borderColor: colors.wood },
  memOpen: { borderColor: colors.sun },
  memFound: { borderColor: colors.leaf },
  memName: { fontFamily: fonts.display, fontSize: 14, color: colors.ink, textAlign: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, gap: 14 },
  word: { fontFamily: fonts.displayBold, fontSize: 24, color: colors.plaque, letterSpacing: 1, textAlign: 'center' },
  letters: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  letter: { width: 46, height: 52, borderRadius: radii.sm, borderWidth: 3, borderColor: colors.sun, alignItems: 'center', justifyContent: 'center' },
  letterUsed: { opacity: 0.25 },
  letterWrong: { borderColor: colors.coral },
  letterText: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink },
  zones: { flexDirection: 'row', gap: 10 },
  zone: { width: 96, paddingVertical: 12, ...woodPanel('md'), alignItems: 'center', gap: 4 },
  zoneOk: { borderColor: colors.leaf },
  zoneBad: { borderColor: colors.coral },
  zoneText: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.ink },
});
