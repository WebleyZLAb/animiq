import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
  withSpring,
} from 'react-native-reanimated';
import { colors } from '../theme';
import { Lik, type Pose } from './Lik';

export type VaskeMood = 'idle' | 'happy' | 'sad' | 'surprised';

const FACE: Record<VaskeMood, Pose> = {
  idle: 'vaske-mase',
  happy: 'vaske-slavi',
  sad: 'vaske-tuzan',
  surprised: 'vaske-iznenadjen',
};

export function Vaske({ mood = 'idle', size = 76 }: { mood?: VaskeMood; size?: number }) {
  const bob = useSharedValue(0);
  const kick = useSharedValue(1);

  useEffect(() => {
    bob.value = withRepeat(
      withSequence(
        withTiming(-7, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [bob]);

  useEffect(() => {
    if (mood === 'happy') {
      kick.value = withSequence(withSpring(1.18, { damping: 4 }), withSpring(1));
    } else if (mood === 'sad') {
      kick.value = withSequence(withTiming(0.92, { duration: 120 }), withSpring(1));
    } else if (mood === 'surprised') {
      kick.value = withSequence(
        withTiming(1.1, { duration: 90 }),
        withTiming(0.96, { duration: 90 }),
        withSpring(1),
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
      <View style={styles.tail} />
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
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: colors.line,
    borderRadius: 18,
    padding: 13,
  },
  bubbleText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 14.5,
    lineHeight: 20,
    color: colors.ink,
  },
  tail: {
    position: 'absolute',
    left: -9,
    bottom: 14,
    width: 14,
    height: 14,
    backgroundColor: '#fff',
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.line,
    transform: [{ rotate: '45deg' }],
  },
});
