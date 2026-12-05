// Rikijeva karta u duelu (concept-art/duel-v1.png): uspravna, plava poleđina sa šapom; kad se
// izabere osobina okrene se i pokaže portret, ime i vrijednost te osobine.

import React, { useEffect } from 'react';
import { View, Image, StyleSheet } from 'react-native';
import { Text } from './AppText';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { colors, fonts } from '../theme';
import type { StatKey } from '../engine/cards';
import { CARDS, STAT_INFO, fmt } from '../game/display';
import { Portret } from './Portret';
import { CARD_BACK } from './ui';

const W = 116;
const H = 158;

export function FoeCard({ cardId, revealedStat }: { cardId: string; revealedStat: StatKey | null }) {
  const flip = useSharedValue(0);
  const card = CARDS[cardId];

  useEffect(() => {
    flip.value = withTiming(revealedStat ? 1 : 0, { duration: 500 });
  }, [revealedStat, flip]);

  const frontStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 800 }, { rotateY: `${flip.value * 180 - 180}deg` }],
    opacity: flip.value > 0.5 ? 1 : 0,
  }));
  const backStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 800 }, { rotateY: `${flip.value * 180}deg` }, { rotate: '6deg' }],
    opacity: flip.value > 0.5 ? 0 : 1,
  }));

  return (
    <View style={styles.stage}>
      <Animated.View style={[styles.face, styles.back, backStyle]}>
        <Image source={CARD_BACK.obicna} style={styles.backImg} />
      </Animated.View>
      <Animated.View style={[styles.face, styles.front, frontStyle]}>
        <Portret id={cardId} size={W - 12} height={H - 12} radius={10} />
        <View style={styles.plate}>
          <Text style={styles.name} numberOfLines={1}>{card.ime.bs}</Text>
          {revealedStat && (
            <Text style={styles.val} numberOfLines={1}>
              {fmt(card.stats[revealedStat])} <Text style={styles.unit}>{STAT_INFO[revealedStat].unit}</Text>
            </Text>
          )}
        </View>
      </Animated.View>
    </View>
  );
}

const outline = { textShadowColor: 'rgba(70,35,0,0.85)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 2 };

const styles = StyleSheet.create({
  stage: { width: W, height: H },
  face: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 14,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backfaceVisibility: 'hidden',
    shadowColor: 'rgba(0,0,0,0.35)',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },
  back: { backgroundColor: '#5A3A1A', borderColor: '#4A2A10', padding: 0, overflow: 'hidden' },
  backImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  front: { backgroundColor: '#FFC93C', borderColor: '#FFE9A3', padding: 2 },
  plate: { position: 'absolute', left: 4, right: 4, bottom: 4, alignItems: 'center', backgroundColor: 'rgba(255,201,60,0.94)', borderRadius: 8, paddingVertical: 3 },
  name: { fontFamily: fonts.displayBold, fontSize: 12, color: colors.plaque },
  val: { fontFamily: fonts.displayBold, fontSize: 21, color: '#fff', ...outline },
  unit: { fontFamily: fonts.displayBold, fontSize: 12, color: '#fff' },
});
