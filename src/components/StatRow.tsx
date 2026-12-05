import React from 'react';
import { Pressable, View, StyleSheet } from 'react-native';
import { Text } from './AppText';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { colors, fonts, radii } from '../theme';
import { fmt } from '../game/display';

export type StatRowOutcome = 'win' | 'lose' | null;

export function StatRow({
  icon,
  label,
  value,
  unit,
  outcome,
  dimmed,
  disabled,
  onPress,
}: {
  icon: string;
  label: string;
  value: number;
  unit: string;
  outcome: StatRowOutcome;
  dimmed?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const pressed = useSharedValue(0);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: pressed.value * 3 }],
  }));

  const bg = outcome === 'win' ? colors.leafPale : outcome === 'lose' ? '#FFECEC' : colors.paper;
  const border = outcome === 'win' ? colors.leaf : outcome === 'lose' ? colors.coral : colors.line;

  return (
    <Pressable
      disabled={disabled}
      onPressIn={() => (pressed.value = withTiming(1, { duration: 60 }))}
      onPressOut={() => (pressed.value = withTiming(0, { duration: 80 }))}
      onPress={onPress}
    >
      <Animated.View
        style={[
          styles.row,
          style,
          { backgroundColor: bg, borderColor: border, opacity: dimmed ? 0.35 : 1 },
        ]}
      >
        <Text style={styles.icon}>{icon}</Text>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>
          {fmt(value)}
          <Text style={styles.unit}> {unit}</Text>
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 2,
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 13,
  },
  icon: { fontSize: 18 },
  label: { flex: 1, fontFamily: fonts.body, fontSize: 15, color: colors.ink },
  value: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  unit: { fontFamily: fonts.bodyBlack, fontSize: 11, color: colors.inkSoft },
});
