// Teksturisana podloga (pergament/drvo) za sve "pločice" i obavještenja umjesto ravne boje.
// Teksture su bešavne (tex-pergament.webp, tex-drvo.webp), prekrivaju cijelu površinu (resizeMode cover).

import React from 'react';
import { View, Image, ImageBackground, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

const TEX = {
  // Izgorjeli papir: sve izvan izgorjele ivice je providno, pa se ispod vidi samo daska.
  parchment: require('../../assets/ui/tex-pergament-izgorjeli.webp'),
  parchmentCard: require('../../assets/ui/tex-pergament-kartica.webp'),
  // Bez poderanog ruba — za uske/široke trake (plaketa, tabovi) gdje bi tamni rub pojeo tekst.
  parchmentFlat: require('../../assets/ui/tex-pergament-ravno.webp'),
  parchmentCardFlat: require('../../assets/ui/tex-pergament-kartica-ravno.webp'),
  wood: require('../../assets/ui/tex-drvo.webp'),
  // Bez poderanih ivica: svijetla sredina, tamnije prema ćoškovima. Rasteže se na oblik (stretch).
  parchmentGlow: require('../../assets/ui/tex-pergament-vinjeta.webp'),
};
const STRETCH: Partial<Record<keyof typeof TEX, true>> = { parchmentGlow: true, parchment: true };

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
      {texture === 'wood' ? (
        // Drvo u stvarnoj veličini (isto na webu i telefonu), pomjereno tako da dugmad pokazuju sredinu
        // gornje daske i to njen dio između dva spoja (x 350-930 u teksturi), pa nema uspravne linije.
        // Druga kopija desno (tekstura je bešavna) pokriva šire daske.
        <>
          <Image source={TEX.wood} style={styles.wood} />
          <Image source={TEX.wood} style={[styles.wood, { left: WOOD_X + 1024 }]} />
        </>
      ) : (
        <ImageBackground source={TEX[texture]} resizeMode={STRETCH[texture] ? 'stretch' : 'cover'} style={StyleSheet.absoluteFill} />
      )}
      {children}
    </View>
  );
}

const WOOD_X = -356;

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  wood: { position: 'absolute', top: -30, left: WOOD_X, width: 1024, height: 1024 },
});
