import React from 'react';
import { Pressable, View, StyleSheet } from 'react-native';
import { Text } from './AppText';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { colors, fonts, radii } from '../theme';

export function ModeCard({
  icon,
  title,
  subtitle,
  tag,
  locked,
  primary,
  onPress,
}: {
  icon: string;
  title: string;
  subtitle: string;
  tag: string;
  locked?: boolean;
  primary?: boolean;
  onPress?: () => void;
}) {
  const pressed = useSharedValue(0);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: pressed.value * 4 }],
    shadowOffset: { width: 0, height: 4 * (1 - pressed.value) },
    elevation: 4 * (1 - pressed.value),
  }));

  return (
    <Pressable
      disabled={locked}
      onPressIn={() => !locked && (pressed.value = withTiming(1, { duration: 70 }))}
      onPressOut={() => !locked && (pressed.value = withTiming(0, { duration: 90 }))}
      onPress={onPress}
    >
      <Animated.View
        style={[
          styles.card,
          style,
          primary && styles.primary,
          locked && styles.locked,
          { shadowColor: primary ? colors.leafDark : colors.line },
        ]}
      >
        <View style={[styles.iconWrap, primary && { backgroundColor: '#fff' }]}>
          <Text style={styles.iconText}>{icon}</Text>
        </View>
        <View style={styles.textWrap}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
        <View style={styles.tag}>
          <Text style={styles.tagText}>{tag}</Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: colors.line,
    borderRadius: radii.lg,
    padding: 14,
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  primary: { borderColor: colors.leaf, backgroundColor: colors.leafPale },
  locked: { opacity: 0.55 },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: { fontSize: 24 },
  textWrap: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.display, fontSize: 16, color: colors.ink },
  subtitle: { fontFamily: fonts.body, fontSize: 12.5, color: colors.inkSoft },
  tag: {
    backgroundColor: colors.paper,
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  tagText: { fontFamily: fonts.bodyBlack, fontSize: 10.5, color: colors.inkSoft },
});
