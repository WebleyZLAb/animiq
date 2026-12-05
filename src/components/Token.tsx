// Token nagrade: broj pa ikona ("+25" i školjka), bez natpisa. Isti izgled svuda gdje igra
// pokazuje šta je dobijeno: daščice na ekranu rezultata i dugme za preuzimanje nagrade iz škrinje.

import React from 'react';
import { View, Image, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from './AppText';
import { Plank, PlankButton, plankText } from './Plank';
import { ICON, ICON_EXTRA } from './ui';
import { fonts } from '../theme';

export type TokenIcon = 'skoljka' | 'biser' | 'ribica' | 'zvijezda' | 'album';
export type TokenItem = { n: number; icon: TokenIcon };

const SRC: Record<TokenIcon, number> = {
  skoljka: ICON.skoljka,
  biser: ICON.biser,
  ribica: ICON.ribica,
  zvijezda: ICON_EXTRA.zvijezda,
  album: ICON.album,
};

/** "+25 [ikona]" — sadržaj tokena (bez podloge). */
export function TokenValue({ item, size = 24 }: { item: TokenItem; size?: number }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.value, { fontSize: size }]}>+{item.n}</Text>
      <Image source={SRC[item.icon]} style={{ width: size * 1.35, height: size * 1.35, resizeMode: 'contain' }} />
    </View>
  );
}

/** Jedan token na daščici (prikaz, ne dugme). */
export function Token({ item, style }: { item: TokenItem; style?: StyleProp<ViewStyle> }) {
  return (
    <Plank radius={14} style={[styles.chip, style]}>
      <View style={styles.chipInner}>
        <TokenValue item={item} />
      </View>
    </Plank>
  );
}

/** Dugme za preuzimanje nagrade: na dasci su tokeni umjesto natpisa. */
export function TokenButton({ items, onPress }: { items: TokenItem[]; onPress: () => void }) {
  return (
    <PlankButton
      label=""
      shine
      onPress={onPress}
      icon={
        <View style={styles.btnRow}>
          {items.map((it, i) => (
            <TokenValue key={i} item={it} size={24} />
          ))}
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  value: { fontFamily: fonts.displayBold, ...plankText },
  chip: { minWidth: 96 },
  chipInner: { alignItems: 'center', paddingVertical: 8, paddingHorizontal: 14 },
  btnRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
});
