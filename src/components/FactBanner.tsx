import React, { useEffect } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { Text } from './AppText';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing } from 'react-native-reanimated';
import { colors, fonts, radii } from '../theme';
import { ChunkyButton } from './ChunkyButton';
import { Ionicons } from '@expo/vector-icons';

export function FactBanner({
  visible,
  badgeText,
  badgeColor,
  scoreText,
  whyText,
  factText,
  nextLabel,
  onNext,
}: {
  visible: boolean;
  badgeText: string;
  badgeColor: string;
  scoreText: string;
  whyText: string;
  factText: string;
  nextLabel: string;
  onNext: () => void;
}) {
  const { height } = useWindowDimensions();
  const show = useSharedValue(0);

  useEffect(() => {
    show.value = withTiming(visible ? 1 : 0, {
      duration: 320,
      easing: Easing.out(Easing.cubic),
    });
  }, [visible, show]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - show.value) * height }],
    opacity: show.value > 0.01 ? 1 : 0,
  }));

  return (
    <Animated.View style={[styles.banner, style]} pointerEvents={visible ? 'auto' : 'none'}>
      <View style={styles.top}>
        <View style={[styles.badge, { backgroundColor: badgeColor }]}>
          <Text style={styles.badgeText}>{badgeText}</Text>
        </View>
        <Text style={styles.score}>{scoreText}</Text>
      </View>
      <View style={styles.whyBox}>
        <Ionicons name="locate" size={18} color={colors.ink} style={styles.whyIcon} />
        <Text style={styles.whyText}>{whyText}</Text>
      </View>
      <View style={styles.fact}>
        <Ionicons name="bulb" size={18} color={colors.sunDark} style={styles.factIcon} />
        <Text style={styles.factText}>{factText}</Text>
      </View>
      <ChunkyButton label={nextLabel} onPress={onNext} variant="leaf" />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.paper,
    borderWidth: 4,
    borderBottomWidth: 0,
    borderColor: colors.wood,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    width: '100%',
    maxWidth: 520,
    marginHorizontal: 'auto',
    padding: 18,
    gap: 11,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  badge: { borderRadius: 12, paddingVertical: 7, paddingHorizontal: 13 },
  badgeText: { fontFamily: fonts.display, fontSize: 15, color: '#fff' },
  score: { fontFamily: fonts.display, fontSize: 14, color: colors.inkSoft },
  whyBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#FFEFC9',
    borderWidth: 2,
    borderColor: '#E8C987',
    borderRadius: 14,
    padding: 11,
    alignItems: 'flex-start',
  },
  whyIcon: { marginTop: 1 },
  whyText: { flex: 1, fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.ink },
  fact: {
    flexDirection: 'row',
    gap: 9,
    backgroundColor: colors.leafPale,
    borderWidth: 2,
    borderColor: '#BFE8CC',
    borderRadius: 14,
    padding: 12,
    alignItems: 'flex-start',
  },
  factIcon: { marginTop: 1 },
  factText: { flex: 1, fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19, color: colors.ink },
});
