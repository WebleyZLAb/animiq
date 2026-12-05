import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from './AppText';
import { colors, fonts, radii } from '../theme';

export function HudChip({ icon, value }: { icon: string; value: number | string }) {
  return (
    <View style={styles.chip}>
      <Text style={styles.icon}>{icon}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

export function DailyGoal({ value, max }: { value: number; max: number }) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <View style={styles.goal}>
      <View style={styles.goalTop}>
        <Text style={styles.goalLabel}>Dnevni cilj</Text>
        <Text style={styles.goalValue}>{value} / {max} ⚡</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: colors.line,
    borderRadius: radii.sm,
    paddingVertical: 9,
  },
  icon: { fontSize: 16 },
  value: { fontFamily: fonts.bodyBlack, fontSize: 15, color: colors.ink },
  goal: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: colors.line,
    borderRadius: radii.lg,
    padding: 14,
  },
  goalTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 9,
  },
  goalLabel: { fontFamily: fonts.display, fontSize: 16, color: colors.ink },
  goalValue: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.inkSoft },
  track: {
    height: 14,
    backgroundColor: colors.line,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: colors.sun,
    borderRadius: radii.pill,
  },
});
