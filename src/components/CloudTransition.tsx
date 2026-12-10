// Prelaz sa oblacima: sa lijeve i desne strane uplove oblaci i pokriju ekran, iza njih se zamijeni
// ekran (i namjesti kamera na mapi), pa se oblaci razmaknu. Koristi se za ulazak u Avanturu i
// povratak na mapu poslije igre. Slika: assets/ui/oblaci-prelaz.webp (Higgsfield, tamna pozadina
// uklonjena po svjetlini), lijeva strana; desna je ista slika zrcaljena.

import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Dimensions, Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { EASE_IN_OUT, EASE_OUT } from '../theme/motion';

const CLOUDS = require('../../assets/ui/oblaci-prelaz.webp');

const CLOSE_MS = 480; // oblaci se zatvore
const HOLD_MS = 380; // najmanje vremena iza oblaka (ekran se zamijeni i smjesti)
const READY_MAX_MS = 1200; // najduže čekanje na signal da je ekran iza spreman
const OPEN_MS = 720; // oblaci se razmaknu
/** zatvoreno: svaka strana uđe još ovoliko (dio širine ekrana), da se puffovi preklope i na vrhu i dnu */
const OVERLAP = 0.12;
/** dokle (dio širine ekrana) zatvorena strana dosegne svojim puffovima */
const REACH = 0.72;
/** koliko se strane pri otvaranju pomjere gore/dolje (px) */
const DRIFT = 40;

export type CloudsHandle = {
  /**
   * Zatvori oblake, pozovi `swap` kad je ekran pokriven, pa ih razmakni. Sa `waitReady` oblaci
   * čekaju da novi ekran javi `cloudsReady()` (npr. mapa kad namjesti kameru), da se razilaženje
   * ne poklopi sa njegovim prvim, teškim iscrtavanjem (to je davalo trzaj).
   */
  cover: (swap: () => void, opts?: { waitReady?: boolean }) => void;
};

let readyCb: (() => void) | null = null;
/** Ekran iza oblaka javlja da je iscrtan i smješten; oblaci se tad razmaknu. */
export function cloudsReady() {
  const cb = readyCb;
  readyCb = null;
  cb?.();
}

export function CloudTransition({ ref }: { ref: React.Ref<CloudsHandle> }) {
  // visina ekrana (ne prozora): na Androidu prozor ne broji traku za navigaciju na dnu
  const { width, height } = useWindowDimensions();
  const screenH = Dimensions.get('screen').height;
  const h = Math.max(height, screenH);
  const p = useSharedValue(0); // 0 otvoreno (van ekrana), 1 zatvoreno
  const [on, setOn] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useImperativeHandle(ref, () => ({
    cover(swap, opts) {
      if (on) {
        swap();
        return;
      }
      setOn(true);
      p.value = withTiming(1, { duration: CLOSE_MS, easing: EASE_OUT });
      let opened = false;
      const open = () => {
        if (opened) return;
        opened = true;
        readyCb = null;
        // dva frejma pauze da se posljednje iscrtavanje završi prije pokreta
        requestAnimationFrame(() => requestAnimationFrame(() => {
          p.value = withTiming(0, { duration: OPEN_MS, easing: EASE_IN_OUT });
          timers.current.push(setTimeout(() => setOn(false), OPEN_MS + 30));
        }));
      };
      let held = false;
      let ready = !opts?.waitReady;
      timers.current = [
        setTimeout(() => {
          if (opts?.waitReady) readyCb = () => { ready = true; if (held) open(); };
          swap();
        }, CLOSE_MS),
        setTimeout(() => { held = true; if (ready) open(); }, CLOSE_MS + HOLD_MS),
        setTimeout(open, CLOSE_MS + READY_MAX_MS),
      ];
    },
  }));

  // Strana oblaka: visoka kao ekran + DRIFT gore i dolje (da pomak gore/dolje ne otkrije rub),
  // a široka još E prema vani (zatvoreno se gura E prema sredini, da se puffovi preklope).
  const E = width * OVERLAP;
  const sideH = h + DRIFT * 2;
  // ivica puffova dosegne ~0.72 ekrana, pa se dvije strane sretnu i preklope oko sredine
  const w = width * REACH + E;
  // strane ne idu iste: lijeva pri otvaranju malo gore, desna malo dolje (življe od zrcala)
  const left = useAnimatedStyle(() => ({
    transform: [{ translateX: -(1 - p.value) * w * 1.05 + p.value * E }, { translateY: -(1 - p.value) * DRIFT }],
  }));
  const right = useAnimatedStyle(() => ({
    transform: [{ translateX: (1 - p.value) * w * 1.05 - p.value * E }, { translateY: (1 - p.value) * DRIFT }],
  }));

  if (!on) return null;
  const box = { top: -DRIFT, width: w, height: sideH };
  return (
    <View style={styles.root} pointerEvents="auto">
      <Animated.View renderToHardwareTextureAndroid style={[styles.side, box, { left: -E }, left]}>
        <Image source={CLOUDS} style={{ width: w, height: sideH }} resizeMode="stretch" />
      </Animated.View>
      <Animated.View renderToHardwareTextureAndroid style={[styles.side, box, { right: -E }, right]}>
        <Image source={CLOUDS} style={[{ width: w, height: sideH }, styles.mirror]} resizeMode="stretch" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // iznad svega na ekranu, i iznad traka sa elevation (Android ih inače crta preko)
  root: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 100, elevation: 100 },
  side: { position: 'absolute' },
  mirror: { transform: [{ scaleX: -1 }] },
});
