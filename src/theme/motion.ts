// Zajednički pokreti: kratko i mirno, bez springa i bez odskakivanja. Ulazak usporava pri kraju
// (ease-out), izlazak ubrzava (ease-in). Spring samo gdje je baš namjenski (3D škrinja koja pada).
import { Easing, SlideInLeft, withDelay, withTiming } from 'react-native-reanimated';

export const EASE_OUT = Easing.out(Easing.cubic);
export const EASE_IN = Easing.in(Easing.cubic);
export const EASE_IN_OUT = Easing.inOut(Easing.cubic);

export const DUR = { fast: 180, base: 260, slow: 380 };

/** Za withTiming: element ulazi i smiri se. */
export const enter = (duration = DUR.base) => ({ duration, easing: EASE_OUT });

/**
 * Ulazak za `entering`: fade uz blagi zoom (sa `from` na 1), bez prebačaja.
 * Zamjena za ZoomIn.springify(), koji kreće od nule i ljulja se.
 */
export const popIn = (delay = 0, from = 0.88, duration = DUR.base) => () => {
  'worklet';
  const cfg = { duration, easing: Easing.out(Easing.cubic) };
  return {
    initialValues: { opacity: 0, transform: [{ scale: from }] },
    animations: {
      opacity: withDelay(delay, withTiming(1, { duration: duration * 0.7 })),
      transform: [{ scale: withDelay(delay, withTiming(1, cfg)) }],
    },
  };
};

export const SlideInLeftSoft = SlideInLeft.duration(DUR.slow).easing(EASE_OUT);
