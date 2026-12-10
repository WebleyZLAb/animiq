// Pomoć iza dugmeta "?": djeca ne čitaju uputstva na ekranu, pa sva objašnjenja stoje ovdje.
// Ekran pokazuje samo ikone i brojeve; ko želi da zna više, tapne "?" (PlankIconButton name="help").
// Prikazuje se u korijenu ekrana (preko svega).

import React from 'react';
import { View, StyleSheet, Pressable, Image, type ImageSourcePropType } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, SlideInDown } from 'react-native-reanimated';
import { Text } from './AppText';
import { colors, fonts } from '../theme';
import { Plank, PlankButton, PLANK } from './Plank';
import { Surface } from './Surface';
import { withIcons } from './IconText';

export type HelpItem = { icon?: ImageSourcePropType; text: string };

// `action`: dodatno dugme iznad "Razumijem" (npr. PRIČA na mapi), da ekran ne nosi još jedno dugme.
export function HelpSheet({ title, items, onClose, action }: { title: string; items: HelpItem[]; onClose: () => void; action?: { label: string; onPress: () => void } }) {
  return (
    <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(150)} style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      <Animated.View entering={SlideInDown.duration(240).easing(Easing.out(Easing.cubic))} style={styles.wrap}>
        <Plank radius={22}>
          <View style={{ padding: PLANK.inset }}>
            <Surface texture="parchmentGlow" style={styles.sheet}>
              <Text style={styles.title}>{title}</Text>
              {items.map((it, i) => (
                <View key={i} style={styles.row}>
                  {it.icon ? <Image source={it.icon} style={styles.icon} /> : <View style={styles.dot} />}
                  <Text style={styles.text}>{withIcons(it.text)}</Text>
                </View>
              ))}
              {action && <PlankButton label={action.label} onPress={action.onPress} small />}
              <PlankButton label="Razumijem" fill="parchment" labelColor={colors.plaque} onPress={onClose} small />
            </Surface>
          </View>
        </Plank>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(12,6,0,0.85)', justifyContent: 'flex-end', zIndex: 50 },
  wrap: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 8, paddingBottom: 12 },
  sheet: { borderRadius: 16, borderWidth: 1.5, borderColor: 'rgba(74,42,16,0.55)', padding: 18, paddingBottom: 20, gap: 12 },
  title: { fontFamily: fonts.displayBold, fontSize: 20, color: colors.plaque, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 34, height: 34, resizeMode: 'contain' },
  dot: { width: 34, alignItems: 'center' },
  text: { flex: 1, fontFamily: fonts.bodyBlack, fontSize: 14.5, lineHeight: 20, color: '#5A3A1A' },
});
