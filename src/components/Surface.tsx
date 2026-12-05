// Teksturisana podloga (pergament/drvo) za sve "pločice" i obavještenja umjesto ravne boje.
// Teksture su bešavne (tex-pergament.webp, tex-drvo.webp), prekrivaju cijelu površinu (resizeMode cover).

import React from 'react';
import { View, ImageBackground, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

const TEX = {
  parchment: require('../../assets/ui/tex-pergament.webp'),
  parchmentCard: require('../../assets/ui/tex-pergament-kartica.webp'),
  // Bez poderanog ruba — za uske/široke trake (plaketa, tabovi) gdje bi tamni rub pojeo tekst.
  parchmentFlat: require('../../assets/ui/tex-pergament-ravno.webp'),
  parchmentCardFlat: require('../../assets/ui/tex-pergament-kartica-ravno.webp'),
  wood: require('../../assets/ui/tex-drvo.webp'),
  // Bez poderanih ivica: svijetla sredina, tamnije prema ćoškovima. Rasteže se na oblik (stretch).
  parchmentGlow: require('../../assets/ui/tex-pergament-vinjeta.webp'),
};
const STRETCH: Partial<Record<keyof typeof TEX, true>> = { parchmentGlow: true };

export function Surface({
  texture = 'parchment',
  style,
  children,
}: {
  texture?: keyof typeof TEX;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}) {
  return (
    <View style={[style, styles.clip]}>
      <ImageBackground source={TEX[texture]} resizeMode={STRETCH[texture] ? 'stretch' : 'cover'} style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ clip: { overflow: 'hidden' } });
