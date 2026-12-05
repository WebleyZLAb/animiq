// Pozadina ekrana u stilu igre: slika (podrazumijevano početna) zamućena i malo zatamnjena,
// a preko nje SafeAreaView. Koristi se umjesto ravne boje na ekranima bez svoje scene.

import React from 'react';
import { View, ImageBackground, StyleSheet, type StyleProp, type ViewStyle, type ImageSourcePropType } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { UI } from './ui';

export function BgSafeArea({
  source = UI.homeBg,
  blur = 8,
  style,
  edges,
  children,
}: {
  source?: ImageSourcePropType;
  blur?: number;
  style?: StyleProp<ViewStyle>;
  edges?: Edge[];
  children?: React.ReactNode;
}) {
  return (
    <ImageBackground source={source} style={styles.bg} imageStyle={styles.image} resizeMode="cover" blurRadius={blur}>
      <View style={styles.shade} pointerEvents="none" />
      <SafeAreaView style={[style, styles.clear]} edges={edges}>
        {children}
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#2C8FA6' },
  image: { width: '100%', height: '100%' },
  shade: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(10,20,15,0.18)' },
  clear: { backgroundColor: 'transparent' },
});
