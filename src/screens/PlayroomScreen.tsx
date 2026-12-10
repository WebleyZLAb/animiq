// Igraonica (vrste-igara.md 8b): mini igre bez ribica, sa kartama koje je dijete skupilo.
// Prve 3 igre svake mini igre dnevno daju školjke i XP. Memorija, Složi ime i Razvrstaj su ovdje;
// Brzi kviz koristi QuizScreen. Čišćenje rijeke, Slagalica i Šta jede? čekaju slike i prevlačenje.

import { BgSafeArea } from '../components/BgSafeArea';
import { Plank, PlankCard, PlankButton, PLANK, plankText } from '../components/Plank';
import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { View, StyleSheet, Pressable, ScrollView, Image, Modal } from 'react-native';
import { Text } from '../components/AppText';
import { ICON, ICON_EXTRA, GAME_ICON, ZONE_ICON, CARD_BACK } from '../components/ui';
import { vibrate, useSettings } from '../state/settings';
import { inPismo } from '../engine/pismo';
import { colors, fonts } from '../theme';
import { TopHud } from '../components/TopHud';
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

export const PLAY_GAMES: { id: PlayGame; icon: keyof typeof GAME_ICON; name: string; what: string }[] = [
  { id: 'memorija', icon: 'memorija', name: 'Memorija', what: 'Nađi parove: životinja i njeno ime.' },
  { id: 'kviz', icon: 'kviz', name: 'Brzi kviz', what: '10 pitanja o tvojim kartama.' },
  { id: 'ime', icon: 'ime', name: 'Složi ime', what: 'Tapni slova redom i složi ime životinje.' },
  { id: 'razvrstaj', icon: 'razvrstaj', name: 'Razvrstaj', what: 'Gdje živi: rijeka, planina ili šuma?' },
];

const SOON: { icon: keyof typeof GAME_ICON; name: string }[] = [
  { icon: 'ciscenje', name: 'Čišćenje rijeke' },
  { icon: 'slagalica', name: 'Slagalica' },
  { icon: 'hrana', name: 'Šta jede?' },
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
    <BgSafeArea style={styles.safe} edges={['top', 'bottom']}>
      <TopHud onBack={onBack} />
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.title}>Igraonica</Text>
        <Text style={styles.hint}>
          Besplatno, bez ribica. Prve {REWARDED_PER_DAY} igre svake igre danas daju <Image source={ICON.skoljka} style={styles.inlineIcon} /> i{' '}
          <Image source={ICON_EXTRA.zvijezda} style={styles.inlineIcon} />.
        </Text>
        {PLAY_GAMES.map((g) => {
          const left = rewardedLeft(today, g.id);
          return (
            <Pressable key={g.id} onPress={() => onPlay(g.id)}>
              <PlankCard innerStyle={styles.tile}>
                <Image source={GAME_ICON[g.icon]} style={styles.tileIcon} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.tileName}>{g.name}</Text>
                  <Text style={styles.tileWhat}>{g.what}</Text>
                </View>
                <View style={styles.tileLeftRow}>
                  {left > 0 && <Ionicons name="gift" size={15} color={colors.sunDark} />}
                  <Text style={[styles.tileLeft, !left && { color: colors.inkSoft }]}>
                    {left ? `${left}/${REWARDED_PER_DAY}` : 'za zabavu'}
                  </Text>
                </View>
              </PlankCard>
            </Pressable>
          );
        })}
        <Text style={styles.section}>Uskoro</Text>
        <View style={styles.soonRow}>
          {SOON.map((g) => (
            <PlankCard key={g.name} style={styles.soonWrap} innerStyle={styles.soon}>
              <Image source={GAME_ICON[g.icon]} style={styles.soonIcon} />
              <Text style={styles.soonName}>{g.name}</Text>
            </PlankCard>
          ))}
        </View>
      </ScrollView>
    </BgSafeArea>
  );
}

// ---------- zajedničko ----------

function GameFrame({ title, icon, sub, help, onExit, children }: { title: string; icon: keyof typeof GAME_ICON; sub?: string; help?: string; onExit: () => void; children: React.ReactNode }) {
  const [showHelp, setShowHelp] = useState(false);
  return (
    <BgSafeArea style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.bar}>
        <Pressable onPress={onExit} accessibilityLabel="Izađi">
          <Plank radius={19}>
            <View style={styles.iconBtn}>
              <Ionicons name="close" size={22} style={plankText} />
            </View>
          </Plank>
        </Pressable>
        <Image source={GAME_ICON[icon]} style={styles.barIcon} />
        <Text style={styles.barTitle}>{title}</Text>
        {sub ? <Text style={styles.barSub}>{sub}</Text> : null}
        {help ? (
          <Pressable onPress={() => setShowHelp(true)} accessibilityLabel="Kako se igra">
            <Plank radius={19}>
              <View style={styles.iconBtn}>
                <Ionicons name="help" size={24} style={plankText} />
              </View>
            </Plank>
          </Pressable>
        ) : null}
      </View>
      {children}
      {help ? (
        <Modal visible={showHelp} transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={() => setShowHelp(false)}>
          <Pressable style={styles.helpBackdrop} onPress={() => setShowHelp(false)}>
            <Pressable style={styles.helpWrap}>
              <Plank radius={22}>
                <View style={{ padding: PLANK.inset }}>
                  <Surface texture="parchmentGlow" style={styles.helpSheet}>
                    <Image source={GAME_ICON[icon]} style={styles.helpIcon} />
                    <Text style={styles.helpTitle}>{title}</Text>
                    <Text style={styles.helpText}>{help}</Text>
                    <PlankButton label="RAZUMIJEM" small onPress={() => setShowHelp(false)} />
                  </Surface>
                </View>
              </Plank>
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}
    </BgSafeArea>
  );
}

const ownedPool = (owned: string[], min: number, extra: string[] = BALKAN_IDS) =>
  owned.length >= min ? owned : [...owned, ...extra.filter((id) => !owned.includes(id))];

// ---------- Memorija ----------

type Tile = { key: string; animal: string; face: 'emoji' | 'ime' };

const HEARTS = 6; // promašaji: svaki gasi jedno srce (igra se nastavlja i kad se sva ugase)
const MEM_GAP = 10;
const MEM_PAD = 12;
const MEM_RATIO = 0.74; // širina/visina poleđine karte
const MEMORY_HELP =
  'Okreni dvije karte. Par čine slika životinje i njeno ime.\n\nAko se slažu, ostaju otvorene. Ako ne, okreću se nazad i gasi se jedno srce.\n\nNađi svih 6 parova. Što manje promašaja, to više zvjezdica!'

// veličina slova za ime na karti: najduža riječ mora stati u jedan red (riječi se ne lome)
const nameSize = (name: string, cardW: number) => {
  const longest = Math.max(...name.split(/\s+/).map((w) => w.length));
  return Math.max(9, Math.min(20, Math.floor((cardW - 34) / (longest * 0.68))));
};

export function MemoryGame({ owned, onExit, onFinish }: { owned: string[]; onExit: () => void; onFinish: (s: Stars) => void }) {
  const rng = useMemo(() => makeRng(Date.now() & 0xffffffff), []);
  // Izvlači se jednom, na početku igre: `owned` je nov niz pri svakom crtanju App-a (npr. kad learn() upiše znanje),
  // pa bi useMemo([owned]) usred igre izvukao druge životinje.
  const [tiles] = useState<Tile[]>(() => {
    const six = sample(ownedPool(owned, 6), 6, rng);
    return shuffled(six.flatMap((a) => [{ key: `${a}-e`, animal: a, face: 'emoji' as const }, { key: `${a}-i`, animal: a, face: 'ime' as const }]), rng);
  });
  const [open, setOpen] = useState<string[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [burst, setBurst] = useState(0);
  const [area, setArea] = useState({ w: 0, h: 0 });
  // 3 kolone x 4 reda preko cijelog prostora, u odnosu poleđine (0.74)
  const colW = (area.w - MEM_PAD * 2 - MEM_GAP * 2) / 3;
  const rowH = (area.h - MEM_PAD * 2 - MEM_GAP * 3) / 4;
  const cardW = Math.floor(Math.min(colW, rowH * MEM_RATIO));
  const cardH = Math.floor(cardW / MEM_RATIO);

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
      vibrate.success();
      if (f.length === 6) setTimeout(() => onFinish(mistakes <= 3 ? 3 : mistakes <= 7 ? 2 : 1), 700);
    } else {
      setMistakes((m) => m + 1);
      setTimeout(() => setOpen([]), 800);
    }
  };

  return (
    <GameFrame title="Memorija" icon="memorija" help={MEMORY_HELP} onExit={onExit}>
      <Confetti burstKey={burst} />
      <Plank radius={16} style={styles.lifeBar}>
        <View style={styles.lifeRow}>
          {Array.from({ length: HEARTS }, (_, i) => (
            <Ionicons
              key={i}
              name={i < HEARTS - mistakes ? 'heart' : 'heart-outline'}
              size={24}
              color={i < HEARTS - mistakes ? colors.coral : 'rgba(255,243,220,0.55)'}
            />
          ))}
          <Text style={styles.lifePairs}>Parovi {found.length}/6</Text>
        </View>
      </Plank>
      <View style={styles.memArea} onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {area.w > 0 && (
          <View style={styles.memGrid}>
            {tiles.map((t) => {
              const shown = open.includes(t.key) || found.includes(t.animal);
              const isFound = found.includes(t.animal);
              return (
                <Pressable key={t.key} onPress={() => tap(t)} style={{ width: cardW, height: cardH }}>
                  {shown ? (
                    <Plank radius={12} edge={isFound ? colors.leaf : colors.gold} style={styles.memFace}>
                      <View style={styles.memPad}>
                        <Surface texture="parchmentGlow" style={styles.memInner}>
                          {t.face === 'emoji' ? (
                            <Portret id={t.animal} size={Math.floor(cardW - 26)} />
                          ) : (
                            <Text style={[styles.memName, { fontSize: nameSize(CARDS[t.animal].ime.bs, cardW) }]} numberOfLines={3} adjustsFontSizeToFit>
                              {CARDS[t.animal].ime.bs}
                            </Text>
                          )}
                        </Surface>
                      </View>
                    </Plank>
                  ) : (
                    <Image source={CARD_BACK.obicna} style={styles.memBack} />
                  )}
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    </GameFrame>
  );
}

// ---------- Složi ime ----------

const ROUNDS = 4;

export function NameGame({ owned, onExit, onFinish }: { owned: string[]; onExit: () => void; onFinish: (s: Stars) => void }) {
  const rng = useMemo(() => makeRng(Date.now() & 0xffffffff), []);
  // Izvlači se jednom, na početku igre: `owned` je nov niz pri svakom crtanju App-a (npr. kad learn() upiše znanje),
  // pa bi useMemo([owned]) usred igre izvukao druge životinje.
  const [animals] = useState(() => {
    const pool = ownedPool(owned, ROUNDS).filter((id) => CARDS[id].ime.bs.replace(/\s/g, '').length <= 10);
    return sample(pool, ROUNDS, rng);
  });
  const [round, setRound] = useState(0);
  const [typed, setTyped] = useState(0);
  const [used, setUsed] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [wrongTile, setWrongTile] = useState<number | null>(null);
  const [burst, setBurst] = useState(0);

  const animal = animals[round];
  const pismo = useSettings((s) => s.pismo);
  // u ćirilici su lj/nj/dž jedno slovo, pa se riječ slaže od ćiriličnih slova
  const word = inPismo(CARDS[animal].ime.bs, pismo).toLocaleUpperCase('sr');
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
        vibrate.success();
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
    <GameFrame title="Složi ime" icon="ime" sub={`${round + 1}/${animals.length} · greške ${mistakes}`} onExit={onExit}>
      <Confetti burstKey={burst} />
      <View style={styles.center}>
        <Portret id={animal} size={140} />
        <Text style={styles.word}>{shown.join(' ')}</Text>
        <View style={styles.letters}>
          {tiles.map((t, idx) => (
            <Pressable key={idx} onPress={() => tap(idx)}>
              <Plank radius={12} edge={wrongTile === idx ? colors.coral : undefined} style={used.includes(idx) && styles.letterUsed}>
                <View style={styles.letterPad}>
                  <Surface texture="parchmentGlow" style={styles.letter}>
                    <Text style={styles.letterText}>{t.c}</Text>
                  </Surface>
                </View>
              </Plank>
            </Pressable>
          ))}
        </View>
        {done && <PlankButton label={round + 1 >= animals.length ? 'KRAJ' : 'DALJE'} onPress={next} shine />}
      </View>
    </GameFrame>
  );
}

// ---------- Razvrstaj ----------

const SORT_COUNT = 8;

export function SortGame({ owned, onExit, onFinish }: { owned: string[]; onExit: () => void; onFinish: (s: Stars) => void }) {
  const rng = useMemo(() => makeRng(Date.now() & 0xffffffff), []);
  // Izvlači se jednom, na početku igre: `owned` je nov niz pri svakom crtanju App-a (npr. kad learn() upiše znanje),
  // pa bi useMemo([owned]) usred igre izvukao druge životinje.
  const [animals] = useState(() => {
    const withZone = (ids: string[]) => ids.filter((id) => ZONE_OF[id]);
    const mine = withZone(owned);
    const pool = mine.length >= SORT_COUNT ? mine : [...mine, ...withZone(BALKAN_IDS).filter((id) => !mine.includes(id))];
    return sample(pool, SORT_COUNT, rng);
  });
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
    <GameFrame title="Razvrstaj" icon="razvrstaj" sub={`${i + 1}/${animals.length} · tačno ${right}`} onExit={onExit}>
      <Confetti burstKey={burst} />
      <View style={styles.center}>
        <Portret id={animal} size={140} />
        <Text style={styles.word}>{CARDS[animal].ime.bs}</Text>
        <Text style={styles.hint}>Gdje živi?</Text>
        <View style={styles.zones}>
          {ZONES.map((z) => (
            <Pressable key={z} onPress={() => pick(z)}>
              <PlankCard
                style={styles.zoneWrap}
                edge={picked && z === correct ? colors.leaf : picked === z && z !== correct ? colors.coral : undefined}
                innerStyle={styles.zone}
              >
                <Image source={ZONE_ICON[z]} style={styles.zoneIcon} />
                <Text style={styles.zoneText}>{ZONE_LABEL[z].bs}</Text>
              </PlankCard>
            </Pressable>
          ))}
        </View>
        {picked && (
          <>
            <Text style={styles.hint}>
              {picked === correct ? 'Tako je!' : `Ne baš — ${CARDS[animal].ime.bs} živi: ${ZONE_LABEL[correct].bs.toLowerCase()}.`}
            </Text>
            <PlankButton label={i + 1 >= animals.length ? 'KRAJ' : 'DALJE'} onPress={next} shine />
          </>
        )}
      </View>
    </GameFrame>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  body: { padding: 16, gap: 10, paddingBottom: 30 },
  title: { fontFamily: fonts.displayBold, fontSize: 24, ...plankText, textAlign: 'center' },
  hint: { fontFamily: fonts.body, fontSize: 14, ...plankText, textAlign: 'center', lineHeight: 20, paddingHorizontal: 16 },
  section: { fontFamily: fonts.display, fontSize: 17, ...plankText, marginTop: 8 },
  tile: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  tileLeftRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  tileIcon: { width: 48, height: 48, resizeMode: 'contain' },
  soonIcon: { width: 36, height: 36, resizeMode: 'contain', opacity: 0.6 },
  inlineIcon: { width: 16, height: 16, resizeMode: 'contain' },
  barIcon: { width: 30, height: 30, resizeMode: 'contain' },
  memBack: { width: '100%', height: '100%', resizeMode: 'contain' },
  zoneIcon: { width: 48, height: 48, resizeMode: 'contain' },
  tileName: { fontFamily: fonts.display, fontSize: 17, color: colors.ink },
  tileWhat: { fontFamily: fonts.body, fontSize: 12.5, color: colors.inkSoft },
  tileLeft: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.sunDark },
  soonRow: { flexDirection: 'row', gap: 8 },
  soonWrap: { flex: 1, opacity: 0.75 },
  soon: { flexGrow: 1, alignItems: 'center', padding: 10, gap: 4 },
  soonName: { fontFamily: fonts.bodyBlack, fontSize: 11, color: colors.inkSoft, textAlign: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 8 },
  iconBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  iconBtnText: { fontFamily: fonts.bodyBlack, fontSize: 16, color: colors.plaque },
  barTitle: { flex: 1, fontFamily: fonts.display, fontSize: 18, ...plankText },
  barSub: { fontFamily: fonts.bodyBlack, fontSize: 12, ...plankText },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, padding: 12 },
  memArea: { flex: 1 },
  memGrid: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center', justifyContent: 'center', gap: MEM_GAP, padding: MEM_PAD },
  memFace: { flex: 1 },
  memPad: { flex: 1, padding: 5 },
  memInner: { flex: 1, borderRadius: 8, borderWidth: 1.5, borderColor: 'rgba(74,42,16,0.55)', alignItems: 'center', justifyContent: 'center', padding: 4, overflow: 'hidden' },
  memName: { fontFamily: fonts.displayBold, fontSize: 20, color: PLANK.edge, textAlign: 'center' },
  lifeBar: { alignSelf: 'center', marginTop: 2 },
  lifeRow: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6 },
  lifePairs: { fontFamily: fonts.bodyBlack, fontSize: 14, marginLeft: 10, ...plankText },
  helpBackdrop: { flex: 1, backgroundColor: 'rgba(20,10,0,0.55)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  helpWrap: { width: '100%', maxWidth: 420 },
  helpSheet: { alignItems: 'center', gap: 10, padding: 18, borderRadius: 14, borderWidth: 1.5, borderColor: 'rgba(74,42,16,0.55)' },
  helpIcon: { width: 56, height: 56, resizeMode: 'contain' },
  helpTitle: { fontFamily: fonts.displayBold, fontSize: 22, color: PLANK.edge },
  helpText: { fontFamily: fonts.bodyBlack, fontSize: 15, lineHeight: 22, color: '#5A3A1A', textAlign: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, gap: 14 },
  word: { fontFamily: fonts.displayBold, fontSize: 24, ...plankText, letterSpacing: 1, textAlign: 'center' },
  letters: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  letterPad: { padding: 4 },
  letter: { width: 38, height: 44, borderRadius: 8, borderWidth: 1.5, borderColor: 'rgba(74,42,16,0.55)', alignItems: 'center', justifyContent: 'center' },
  letterUsed: { opacity: 0.25 },
  letterText: { fontFamily: fonts.displayBold, fontSize: 22, color: PLANK.edge },
  zones: { flexDirection: 'row', gap: 10 },
  zoneWrap: { width: 100 },
  zone: { paddingVertical: 10, alignItems: 'center', gap: 4 },
  zoneText: { fontFamily: fonts.bodyBlack, fontSize: 13, color: PLANK.edge },
});
