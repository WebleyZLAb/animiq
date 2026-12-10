// Avatar u okviru: portret popuni rupu okvira, a ukrasi (kruna, krila, lišće) idu preko ivica.
import React from 'react';
import { Image, View, type StyleProp, type ViewStyle } from 'react-native';
import { Portret } from './Portret';
import { FRAME_HOLE, FRAME_IMG, frameOf } from '../game/profile';

export function AvatarFrame({ avatar, frame, size, style }: { avatar: string; frame: string; size: number; style?: StyleProp<ViewStyle> }) {
  const f = frameOf(frame);
  // portret malo veći od rupe, da ga unutrašnja ivica prstena sigurno pokrije
  const p = Math.round(size * FRAME_HOLE * 2 * 1.06);
  return (
    <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Portret id={avatar} size={p} radius={p / 2} />
      <Image source={FRAME_IMG[f.id]} style={{ position: 'absolute', left: 0, top: 0, width: size, height: size }} />
    </View>
  );
}
