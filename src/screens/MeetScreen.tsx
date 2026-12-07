// Upoznaj životinju: velika slika, činjenice jedna po jedna, jedno lako pitanje, karta u Atlas.
// Ne može se izgubiti — na netačan odgovor Vaske pokaže tačan i pita ponovo.

import { BgSafeArea } from '../components/BgSafeArea';
import { Plank, PlankCard, plankText } from '../components/Plank';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Pressable, Image } from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withRepeat, withSequence, withTiming, withDelay, Easing,
  FadeIn, FadeInDown, FadeOutUp, FlipInXDown, FlipOutXUp, SlideInLeft, ZoomIn, ZoomOut,
} from 'react-native-reanimated';
import { vibrate } from '../state/settings';
import { Text } from '../components/AppText';
import { colors, fonts, radii } from '../theme';
import { CARDS, EMOJI, RARITY_COLOR, RARITY_LABEL, BANK } from '../game/display';
import { fromBank } from '../engine/questions';
import { ChunkyButton } from '../components/ChunkyButton';
import { Confetti } from '../components/Confetti';
import { SpeakerBubble } from '../components/SpeakerBubble';
import { type Pose } from '../components/Lik';
import { type Line } from '../game/script';
import { useGame } from '../state/game';
import { Portret } from '../components/Portret';

export function MeetScreen({
  animal,
  question,
  intro,
  onExit,
  onDone,
  doneLabel = 'U Atlas!',
  gifts,
}: {
  animal: string;
  /** id pitanja iz data/balkan-pitanja.json (T/N ili Dopuni) */
  question?: string;
  intro?: Line;
  onExit: () => void;
  onDone: () => void;
  doneLabel?: string;
  /** nagrade u poklon kutiji (kraj epizode): tap na kutiju i iskaču jedna po jedna */
  gifts?: Gift[];
}) {
  const card = CARDS[animal];
  const facts = card.cinjenice.slice(0, 4);
  const item = BANK.find((b) => b.id === question && !b.provjeriti) ?? BANK.find((b) => b.zivotinja === animal && b.tip === 'tn' && !b.provjeriti);
  const q = item ? fromBank(item) : null;
  const [step, setStep] = useState(0); // 0..facts-1 činjenice, facts = pitanje, facts+1 = karta
  const [wrong, setWrong] = useState(false);
  const learn = useGame((s) => s.learn);
  const [burst, setBurst] = useState(0);
  const [giftOpened, setGiftOpened] = useState(false);
  const [giftGone, setGiftGone] = useState(!gifts?.length);

  const showIntro = step === 0 && !!intro && !giftOpened;
  // Vaske je na ekranu od pitanja do kraja; u istom balonu prvo pita, pa kaže da li je tačno
  const asking = !!q && step >= facts.length;
  const vaskeSays = step > facts.length
    ? `Tako je! ${q?.why ?? ''}`.trim()
    : wrong
      ? 'Skoro! Pogledaj ponovo šta smo upravo pročitali.'
      : q?.kind === 'tn' ? 'Tačno ili ne?' : 'Šta fali?';
  const vaskePose: Pose = step > facts.length ? 'vaske-slavi' : wrong ? 'vaske-razmislja' : 'vaske-pokazuje';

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
        {/* lik sa balonom (lijevo) i poklon kutija (desno) tik iznad daske. Na pitanju Vaske iskoči
            sa balonom "Tačno ili ne?", a u istom balonu kasnije kaže i da li je odgovor tačan. */}
        {(showIntro || asking || !giftGone) && (
          <View style={styles.speakRow}>
            {showIntro && intro ? (
              <SpeakerBubble line={intro} />
            ) : asking ? (
              <Animated.View key="pitanje" entering={SlideInLeft.springify().damping(14)} style={{ flex: 1, flexDirection: 'row' }}>
                <SpeakerBubble line={{ who: 'vaske', text: vaskeSays }} pose={vaskePose} size={110} lift={0.5} />
              </Animated.View>
            ) : (
              <View style={{ flex: 1 }} />
            )}
            {!giftGone && gifts && (
              <GiftBox
                gifts={gifts}
                onOpen={() => setGiftOpened(true)}
                onDone={() => setGiftGone(true)}
              />
            )}
          </View>
        )}

        {step < facts.length && (
          <>
            <View style={styles.factHead}>
              <Text style={styles.counter}>Zanimljivost</Text>
              <FactDots count={facts.length} at={step} />
            </View>
            <Animated.View key={step} entering={FadeIn.duration(300)} exiting={FlipOutXUp.duration(300)}>
              <PlankCard innerStyle={styles.factBox}>
                <Text style={styles.fact}>{facts[step].bs}</Text>
              </PlankCard>
            </Animated.View>
            <ChunkyButton label="Dalje" onPress={() => setStep(step + 1)} variant="sky" />
          </>
        )}

        {step === facts.length && q && (
          <>
            <Animated.View entering={FlipInXDown.delay(450).duration(500)}>
              <PlankCard innerStyle={styles.factBox}>
                <Text style={styles.fact}>{q.kind === 'tn' ? `„${q.text}“` : q.text.replace('___', '_____')}</Text>
              </PlankCard>
            </Animated.View>
            <Animated.View entering={FadeInDown.delay(850).duration(350)}>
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
            </Animated.View>
          </>
        )}

        {step === facts.length + 1 && (
          <>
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

export type Gift = { icon: React.ReactNode; text: string };

// Tačkice umjesto "2 od 4": pređene i trenutna su pune, a nova se popuni sa malim iskakanjem
function FactDots({ count, at }: { count: number; at: number }) {
  return (
    <View style={styles.dots}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={styles.dot}>
          {i <= at && <Animated.View entering={ZoomIn.springify().damping(10)} style={styles.dotFill} />}
        </View>
      ))}
    </View>
  );
}

const GIFT_IMG = require('../../assets/ui/poklon.webp');
const POP_MS = 1500;

// Poklon kutija se povremeno zatrese kao stari budilnik (lagano), da pozove na tap. Na tap iskaču
// nagrade jedna po jedna iznad kutije (pa izblijede), a na kraju nestane i kutija.
function GiftBox({ gifts, onOpen, onDone }: { gifts: Gift[]; onOpen: () => void; onDone: () => void }) {
  const [shown, setShown] = useState(-1);
  const shake = useSharedValue(0);
  useEffect(() => {
    if (shown >= 0) {
      shake.value = withTiming(0, { duration: 150 });
      return;
    }
    const e = { duration: 70, easing: Easing.inOut(Easing.sin) };
    shake.value = withRepeat(
      withSequence(
        withDelay(1300, withTiming(-7, e)),
        withTiming(7, e), withTiming(-6, e), withTiming(6, e), withTiming(-3, e), withTiming(0, e),
      ),
      -1,
    );
  }, [shown, shake]);
  useEffect(() => {
    if (shown < 0) return;
    const t = setTimeout(() => (shown + 1 < gifts.length ? setShown(shown + 1) : onDone()), POP_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${shake.value}deg` }, { scale: 1 + Math.abs(shake.value) * 0.006 }] }));
  const open = () => {
    if (shown >= 0) return;
    vibrate.success();
    onOpen();
    setShown(0);
  };
  return (
    <Animated.View exiting={ZoomOut.duration(300)} style={styles.giftWrap}>
      {shown >= 0 && shown < gifts.length && (
        <Animated.View key={shown} entering={ZoomIn.springify().damping(12)} exiting={FadeOutUp.duration(350)} style={styles.giftPop}>
          <Plank radius={14}>
            <View style={styles.giftPopInner}>
              {gifts[shown].icon}
              <Text style={[styles.giftPopText, plankText]}>{gifts[shown].text}</Text>
            </View>
          </Plank>
        </Animated.View>
      )}
      <Pressable onPress={open} hitSlop={10}>
        <Animated.View entering={FadeIn.duration(400)} style={style}>
          <Image source={GIFT_IMG} style={styles.giftImg} />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  speakRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, minHeight: 84, marginBottom: -4 },
  giftWrap: { width: 78, alignItems: 'center', justifyContent: 'flex-end', marginBottom: 6 },
  giftImg: { width: 74, height: 74, resizeMode: 'contain' },
  giftPop: { position: 'absolute', bottom: 82, right: -6, width: 280, alignItems: 'flex-end' },
  giftPopInner: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6 },
  giftPopText: { fontFamily: fonts.displayBold, fontSize: 15 },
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
  counter: { fontFamily: fonts.bodyBlack, fontSize: 14, ...plankText, textAlign: 'center' },
  factBox: { padding: 18, minHeight: 110, justifyContent: 'center' },
  fact: { fontFamily: fonts.body, fontSize: 18, lineHeight: 26, color: colors.ink, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 10 },
  factHead: { alignItems: 'center', gap: 6 },
  dots: { flexDirection: 'row', gap: 8 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: '#FFF3DC', backgroundColor: 'rgba(40,20,5,0.35)', alignItems: 'center', justifyContent: 'center' },
  dotFill: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFF3DC' },
});
