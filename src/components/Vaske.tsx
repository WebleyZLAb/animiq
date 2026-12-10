import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from './AppText';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { colors } from '../theme';
import { EASE_OUT, EASE_IN_OUT } from '../theme/motion';
import { Lik, type Pose } from './Lik';

export type VaskeMood = 'idle' | 'happy' | 'sad' | 'surprised';

const FACE: Record<VaskeMood, Pose> = {
  idle: 'vaske-mase',
  happy: 'vaske-slavi',
  sad: 'vaske-tuzan',
  surprised: 'vaske-iznenadjen',
};

export function Vaske({ mood = 'idle', size = 76, still = false }: { mood?: VaskeMood; size?: number; still?: boolean }) {
  const bob = useSharedValue(0);
  const kick = useSharedValue(1);

  useEffect(() => {
    if (still) return; // stoji mirno (npr. na kamenu na početnoj)
    bob.value = withRepeat(
      withSequence(
        withTiming(-7, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [bob, still]);

  useEffect(() => {
    if (mood === 'happy') {
      kick.value = withSequence(
        withTiming(1.1, { duration: 140, easing: EASE_OUT }),
        withTiming(1, { duration: 220, easing: EASE_IN_OUT }),
      );
    } else if (mood === 'sad') {
      kick.value = withSequence(withTiming(0.92, { duration: 120 }), withTiming(1, { duration: 220, easing: EASE_IN_OUT }));
    } else if (mood === 'surprised') {
      kick.value = withSequence(
        withTiming(1.1, { duration: 90 }),
        withTiming(0.96, { duration: 90 }),
        withTiming(1, { duration: 160, easing: EASE_IN_OUT }),
      );
    }
  }, [mood, kick]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: bob.value }, { scale: kick.value }],
  }));

  return (
    <Animated.View style={[styles.face, style, { width: size, height: size * 1.25 }]}>
      <Lik who="vaske" pose={FACE[mood]} size={size * 1.25} />
    </Animated.View>
  );
}

export function SpeechBubble({ text }: { text: string }) {
  return (
    <View style={styles.bubble}>
      <Text style={styles.bubbleText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  face: {
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  bubble: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: 'rgba(74,42,16,0.55)', // tamniji rub da se balon i kružići vide i na bijeloj vodi
    borderRadius: 18,
    padding: 13,
  },
  bubbleText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 14.5,
    lineHeight: 20,
    color: colors.ink,
  },
});
