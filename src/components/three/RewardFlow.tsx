// Tok nagrade u 3D: prvo se otvori škrinja (nagrada na dasci), pa ako u njoj ima nova karta,
// karta doleti i okrene se. Isti tok koriste dnevne škrinje i škrinje na kraju epizode.

import React, { Suspense, useState } from 'react';
import { Modal, View, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { popIn, EASE_OUT } from '../../theme/motion';
import { Text } from '../AppText';
import { PlankCard, PlankButton, PLANK } from '../Plank';
import { TokenButton, type TokenItem } from '../Token';
import { fonts } from '../../theme';
import { CARDS } from '../../game/display';
import { Canvas } from './Canvas3D';
import { ChestScene, type ChestKind } from './ChestScene';
import { CardScene } from './CardScene';

export type Reward = {
  kind: ChestKind;
  title: string;
  /** nagrada iz škrinje; prikazuje se kao tokeni na dugmetu kojim se preuzima */
  items: TokenItem[];
  /** nove karte koje se otkrivaju poslije škrinje, redom */
  cards?: string[];
  /** koje od tih karata su prvi put dobijene (bez ovoga se sve vode kao nove) */
  fresh?: string[];
};

export function RewardFlow({ reward, onDone }: { reward: Reward | null; onDone: () => void }) {
  return (
    <Modal visible={!!reward} transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={() => {}}>
      {reward && <Flow reward={reward} onDone={onDone} />}
    </Modal>
  );
}

// Koraci: 0 = škrinja, 1..n = karte. Svaki korak se pravi iznova (key), pa animacija kreće od početka.
function Flow({ reward, onDone }: { reward: Reward; onDone: () => void }) {
  const cards = reward.cards ?? [];
  const [step, setStep] = useState(0);
  const next = () => (step < cards.length ? setStep(step + 1) : onDone());
  return (
    <View style={styles.backdrop}>
      {step === 0 ? (
        <Stage
          key="chest"
          camera={[0, 1.5, 6.2]}
          target={1.15}
          action={<TokenButton items={reward.items} onPress={next} />}
          panel={<Text style={styles.title}>{reward.title}</Text>}
        >
          {(done) => <ChestScene kind={reward.kind} onOpened={done} />}
        </Stage>
      ) : (
        <CardStage key={cards[step - 1]} id={cards[step - 1]} isNew={!reward.fresh || reward.fresh.includes(cards[step - 1])} last={step === cards.length} onNext={next} />
      )}
    </View>
  );
}

function CardStage({ id, isNew, last, onNext }: { id: string; isNew: boolean; last: boolean; onNext: () => void }) {
  const c = CARDS[id];
  return (
    <Stage
      button={last ? 'SUPER!' : 'DALJE'}
      onNext={onNext}
      camera={[0, 0, 5.2]}
      target={0}
      panel={(
        <>
          <Text style={styles.title}>{isNew ? 'Nova karta!' : 'Karta!'}</Text>
          <Text style={styles.cardName}>{c.ime.bs}</Text>
        </>
      )}
    >
      {(done) => <CardScene id={id} onRevealed={done} />}
    </Stage>
  );
}

/** 3D scena gore, a kad se animacija završi ispod izađe daska sa tekstom i dugmetom. */
function Stage({
  children,
  panel,
  button,
  action,
  onNext,
  camera,
  target,
}: {
  children: (done: () => void) => React.ReactNode;
  panel: React.ReactNode;
  /** dugme ispod teksta: običan natpis ili gotovo dugme (npr. tokeni nagrade) */
  button?: string;
  action?: React.ReactNode;
  onNext?: () => void;
  camera: [number, number, number];
  target: number;
}) {
  const [ready, setReady] = useState(false);
  const { height } = useWindowDimensions();
  const sceneH = Math.min(440, height * 0.52);
  return (
    <>
      <View style={{ height: sceneH, alignSelf: 'stretch' }}>
        <Canvas
          flat
          camera={{ position: camera, fov: 36 }}
          onCreated={({ camera: cam }) => cam.lookAt(0, target, 0)}
        >
          <Suspense fallback={null}>{children(() => setReady(true))}</Suspense>
        </Canvas>
      </View>
      <View style={styles.panelSlot}>
        {ready && (
          <Animated.View entering={FadeInDown.duration(320).easing(EASE_OUT)} style={styles.panel}>
            <PlankCard innerStyle={styles.inner}>
              {panel}
              {/* dugme stiže poslije daske i teksta, da trenutak "tvoja nagrada je..." stigne da se pročita */}
              <Animated.View entering={popIn(ACTION_DELAY, 0.7, 320)}>
                {action ?? <PlankButton label={button ?? 'DALJE'} shine onPress={() => onNext?.()} />}
              </Animated.View>
            </PlankCard>
          </Animated.View>
        )}
      </View>
    </>
  );
}

// koliko poslije daske izađe dugme sa nagradom (ms)
const ACTION_DELAY = 650;

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(12,6,0,0.88)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  panelSlot: { alignSelf: 'stretch', alignItems: 'center', minHeight: 190 },
  panel: { alignSelf: 'stretch', maxWidth: 420, width: '100%', marginTop: -10 },
  inner: { alignItems: 'center', gap: 10, padding: 16 },
  title: { fontFamily: fonts.displayBold, fontSize: 22, color: PLANK.edge, textAlign: 'center' },
  cardName: { fontFamily: fonts.displayBold, fontSize: 26, color: PLANK.edge },
});
