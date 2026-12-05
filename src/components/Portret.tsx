// Portreti životinja za karte (art/karte → assets/karte, 360 px, kvadrat sa staništem).
// silhouette: karta viđena u duelu, a još nije tvoja — zamućena i zatamnjena.

import React from 'react';
import { Image, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from './AppText';
import { EMOJI } from '../game/display';

export const PORTRAIT_IMG: Record<string, ImageSourcePropType> = {
  buljina: require('../../assets/karte/buljina.webp'),
  caplja: require('../../assets/karte/caplja.webp'),
  dabar: require('../../assets/karte/dabar.webp'),
  divlja_svinja: require('../../assets/karte/divlja_svinja.webp'),
  divokoza: require('../../assets/karte/divokoza.webp'),
  gepard: require('../../assets/karte/gepard.webp'),
  grbavi_kit: require('../../assets/karte/grbavi_kit.webp'),
  jelen: require('../../assets/karte/jelen.webp'),
  jez: require('../../assets/karte/jez.webp'),
  klokan: require('../../assets/karte/klokan.webp'),
  kornjaca: require('../../assets/karte/kornjaca.webp'),
  krokodil: require('../../assets/karte/krokodil.webp'),
  lav: require('../../assets/karte/lav.webp'),
  lisica: require('../../assets/karte/lisica.webp'),
  medvjed: require('../../assets/karte/medvjed.webp'),
  nilski_konj: require('../../assets/karte/nilski_konj.webp'),
  orao: require('../../assets/karte/orao.webp'),
  polarni_medvjed: require('../../assets/karte/polarni_medvjed.webp'),
  poskok: require('../../assets/karte/poskok.webp'),
  puh: require('../../assets/karte/puh.webp'),
  ris: require('../../assets/karte/ris.webp'),
  slon: require('../../assets/karte/slon.webp'),
  srna: require('../../assets/karte/srna.webp'),
  sup: require('../../assets/karte/sup.webp'),
  tigar: require('../../assets/karte/tigar.webp'),
  vidra: require('../../assets/karte/vidra.webp'),
  vuk: require('../../assets/karte/vuk.webp'),
  zirafa: require('../../assets/karte/zirafa.webp'),
};

export function Portret({
  id,
  size = 72,
  radius,
  height,
  silhouette,
  style,
}: {
  id: string;
  size?: number;
  /** visina okvira ako nije kvadrat (slika se centrira i siječe) */
  height?: number;
  radius?: number;
  silhouette?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const r = radius ?? Math.round(size * 0.18);
  const src = PORTRAIT_IMG[id];
  return (
    <View style={[{ width: size, height: height ?? size, borderRadius: r, overflow: 'hidden', backgroundColor: '#DCEFE6', alignItems: 'center', justifyContent: 'center' }, style]}>
      {src ? (
        <>
          <Image source={src} style={{ width: size, height: size }} blurRadius={silhouette ? Math.max(2, size / 32) : 0} resizeMode="cover" />
          {silhouette && <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: 'rgba(22,48,40,0.35)' }} />}
        </>
      ) : (
        <Text style={{ fontSize: size * 0.6 }}>{EMOJI[id] ?? '🐾'}</Text>
      )}
    </View>
  );
}
