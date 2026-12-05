import React from 'react';
import { Pressable, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { Text } from './AppText';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { vibrate } from '../state/settings';
import { withIcons } from './IconText';
import { colors, fonts, radii } from '../theme';

type Variant = 'leaf' | 'sun' | 'ghost' | 'coral' | 'sky' | 'violet';

const PALETTE: Record<Variant, { bg: string; dark: string; fg: string }> = {
  leaf: { bg: colors.leaf, dark: colors.leafDark, fg: '#fff' },
  sun: { bg: colors.sun, dark: colors.sunDark, fg: '#5A3B00' },
  coral: { bg: colors.coral, dark: colors.coralDark, fg: '#fff' },
  sky: { bg: colors.sky, dark: colors.skyDark, fg: '#fff' },
  violet: { bg: colors.violet, dark: colors.violetDark, fg: '#fff' },
  ghost: { bg: '#fff', dark: colors.line, fg: colors.ink },
};

const DEPTH = 5;

export function ChunkyButton({
  label,
  onPress,
  variant = 'leaf',
  disabled,
  style,
  icon,
}: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  icon?: string;
}) {
  const pressed = useSharedValue(0);
  const p = PALETTE[variant];

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pressed.value * DEPTH }],
    shadowOffset: { width: 0, height: DEPTH * (1 - pressed.value) },
    elevation: DEPTH * (1 - pressed.value),
  }));

  return (
    <Pressable
      disabled={disabled}
      onPressIn={() => {
        pressed.value = withTiming(1, { duration: 70 });
      }}
      onPressOut={() => {
        pressed.value = withTiming(0, { duration: 90 });
      }}
      onPress={() => {
        vibrate.tap();
        onPress();
      }}
      style={style}
    >
      <Animated.View
        style={[
          styles.base,
          animStyle,
          {
            backgroundColor: disabled ? '#CFCBC0' : p.bg,
            shadowColor: disabled ? '#B9B4A7' : p.dark,
          },
        ]}
      >
        {icon ? <Text style={styles.icon}>{icon}</Text> : null}
        <Text style={[styles.label, { color: disabled ? '#8A8578' : p.fg }]}>{withIcons(label, 18)}</Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.md,
    paddingVertical: 15,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  icon: { fontSize: 18 },
  label: {
    fontFamily: fonts.display,
    fontSize: 17,
    letterSpacing: 0.3,
  },
});
