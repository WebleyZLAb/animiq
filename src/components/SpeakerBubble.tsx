// Lik sa lijeve strane i balon sa njegovom rečenicom, tik iznad daske ispod (kartica nivoa, susret).
// Ime lika (osim Vasketa) piše se u balonu.

import React from 'react';
import { View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { Text } from './AppText';
import { Lik, poseForLine, type Pose } from './Lik';
import { Surface } from './Surface';
import { colors, fonts } from '../theme';
import { SPEAKER, type Line } from '../game/script';

export function SpeakerBubble({ line, size = 84, lift = 0.31, pose, style }: {
  line: Line;
  /** poza lika; bez nje se bira po tonu rečenice */
  pose?: Pose;
  size?: number;
  /** koliko je balon podignut iznad dna lika, u dijelu visine lika (veće = više, gore desno od lika) */
  lift?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Animated.View entering={FadeIn.duration(300)} exiting={FadeOut.duration(250)} style={[styles.speaker, style]}>
      <Lik who={line.who} pose={pose ?? poseForLine(line)} size={size} />
      <View style={[styles.bubbleWrap, { marginBottom: Math.round(size * lift) }]}>
        <Surface texture="parchmentFlat" style={styles.bubble}>
          {line.who !== 'vaske' && <Text style={styles.bubbleWho}>{SPEAKER[line.who].name}</Text>}
          <Text style={styles.bubbleText}>{line.text}</Text>
        </Surface>
        {/* rep balona: tamni trougao (rub) i preko njega svijetli, u boji pergamenta; samo van balona */}
        <View style={styles.tailEdge} />
        <View style={styles.tailFill} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  speaker: { flex: 1, flexDirection: 'row', alignItems: 'flex-end' },
  bubbleWrap: { flex: 1, marginLeft: 2, marginBottom: 26 },
  bubble: { borderRadius: 16, borderWidth: 2, borderColor: 'rgba(74,42,16,0.7)', paddingHorizontal: 12, paddingVertical: 9, gap: 2 },
  tailEdge: {
    position: 'absolute', left: -10, bottom: 12, width: 0, height: 0,
    borderTopWidth: 10, borderBottomWidth: 10, borderRightWidth: 12,
    borderTopColor: 'transparent', borderBottomColor: 'transparent', borderRightColor: 'rgba(74,42,16,0.7)',
  },
  // 2 px kraći i pomjeren udesno tako da prekrije rub balona na mjestu spoja
  tailFill: {
    position: 'absolute', left: -6.5, bottom: 14.5, width: 0, height: 0,
    borderTopWidth: 7.5, borderBottomWidth: 7.5, borderRightWidth: 9.5,
    borderTopColor: 'transparent', borderBottomColor: 'transparent', borderRightColor: '#F9DB9E',
  },
  bubbleWho: { fontFamily: fonts.bodyBlack, fontSize: 12, color: '#7A5A3A' },
  bubbleText: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: colors.ink },
});
