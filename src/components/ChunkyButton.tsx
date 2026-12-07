// Staro šareno dugme, sada na drvenoj dasci (vizuelni pravac: drvo i pergament, bez stranih boja).
// Zadržan isti API (variant), da ekrani ne moraju da se mijenjaju:
//  - ghost (sporedno dugme: "Nazad na mapu", ponuđeni odgovori) → daska sa pergamentom
//  - sve ostalo (sun, leaf, coral, sky, violet) → daska sa krem natpisom

import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { withIcons } from './IconText';
import { PlankButton, PLANK } from './Plank';

type Variant = 'leaf' | 'sun' | 'ghost' | 'coral' | 'sky' | 'violet';

export function ChunkyButton({
  label,
  onPress,
  variant = 'leaf',
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  /** zastarjelo: dugmad sa tekstom nemaju ikonu */
  icon?: string;
}) {
  const ghost = variant === 'ghost';
  return (
    <PlankButton
      label={withIcons(label, 18)}
      onPress={onPress}
      disabled={disabled}
      style={style}
      fill={ghost ? 'parchment' : undefined}
      labelColor={ghost ? PLANK.edge : undefined}
    />
  );
}
