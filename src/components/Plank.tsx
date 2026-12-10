// Daska i pergament: drvena daska (tex-drvo) kao podloga dugmadi i kartica. Kartica = daska, a
// preko nje pergament malo manji od daske, pa se daska vidi kao okvir oko njega.

import React from 'react';
import { View, TextInput, Pressable, StyleSheet, type StyleProp, type ViewStyle, type TextStyle } from 'react-native';
import { Text } from './AppText';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withRepeat, withSequence, withDelay, Easing, useReducedMotion } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { vibrate, useSettings } from '../state/settings';
import { inPismo } from '../engine/pismo';
import { Surface } from './Surface';
import { fonts } from '../theme';
import { Ionicons } from '@expo/vector-icons';

export const PLANK = {
  edge: '#4A2A10', // tamni rub daske
  inset: 7, // koliko daske viri oko pergamenta
  text: '#FFF3DC',
};

// Svijetli tekst na dasci, bez sjenke: na telefonu je sjenka mutila slova.
export const plankText: TextStyle = {
  color: PLANK.text,
};

// Daska se rasteže na visinu svog okvira samo kad joj pozivalac zada visinu (flex, height...).
// Bez toga flexGrow na telefonu (Yoga) raširi dasku do visine roditelja (npr. apsolutno postavljene
// kolone), dok na webu (CSS) ne radi ništa — zato je krug "Dnevne nagrade" bio razvučen nadolje.
function fillsHeight(style: StyleProp<ViewStyle>) {
  const f = StyleSheet.flatten(style) ?? {};
  return f.flex != null || f.flexGrow != null || f.height != null || f.maxHeight != null || f.minHeight != null || f.aspectRatio != null;
}

/** Samo daska (bez pergamenta) — za dugmad, tablice, pločice. */
export function Plank({
  style,
  radius = 14,
  edge,
  children,
}: {
  style?: StyleProp<ViewStyle>;
  radius?: number;
  edge?: string;
  children?: React.ReactNode;
}) {
  return (
    <View style={[styles.shadow, { borderRadius: radius }, style]}>
      <Surface texture="wood" style={[styles.wood, fillsHeight(style) && styles.fill, { borderRadius: radius }, edge ? { borderColor: edge, borderWidth: 3 } : null]}>
        {children}
      </Surface>
    </View>
  );
}

/** Daska sa pergamentom preko — kartice i paneli. `innerStyle` je stil pergamenta (padding, gap...). */
export function PlankCard({
  style,
  innerStyle,
  radius = 16,
  edge,
  children,
}: {
  style?: StyleProp<ViewStyle>;
  innerStyle?: StyleProp<ViewStyle>;
  radius?: number;
  /** boja ruba daske (npr. tačno/netačno, rijetkost) */
  edge?: string;
  children?: React.ReactNode;
}) {
  return (
    <Plank style={style} radius={radius} edge={edge}>
      <View style={[{ padding: PLANK.inset }, fillsHeight(style) && styles.fill]}>
        <Surface texture="parchmentFlat" style={[styles.parchment, { borderRadius: radius - 6 }, innerStyle]}>
          {children}
        </Surface>
      </View>
    </Plank>
  );
}

/** Drvena tablica sa natpisom (runda, brojač, oznaka dijela mape) — krem slova sa tamnim obrubom. */
export function PlankTag({ children, style, textStyle, radius = 14 }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; textStyle?: StyleProp<TextStyle>; radius?: number }) {
  return (
    <Plank radius={radius} style={style}>
      <View style={styles.tagInner}>
        <Text style={[styles.tagText, plankText, textStyle]} numberOfLines={1}>{children}</Text>
      </View>
    </Plank>
  );
}

/** Okruglo drveno dugme sa vektorskom ikonom (zatvori, nazad...). */
export function PlankIconButton({ name, onPress, label, size = 38 }: { name: React.ComponentProps<typeof Ionicons>['name']; onPress: () => void; label: string; size?: number }) {
  return (
    <Pressable onPress={() => { vibrate.tap(); onPress(); }} accessibilityLabel={label} hitSlop={6}>
      <Plank radius={size / 2}>
        <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={name} size={Math.round(size * 0.58)} style={plankText} />
        </View>
      </Plank>
    </Pressable>
  );
}

/** Dugme na dasci: daska je okvir, unutra traka u boji (fill) ili sama daska. */
export function PlankButton({
  label,
  icon,
  onPress,
  fill,
  fillEdge,
  labelColor,
  style,
  disabled,
  small,
  shine,
}: {
  label: React.ReactNode;
  icon?: React.ReactNode;
  onPress: () => void;
  fill?: string | 'parchment';
  fillEdge?: string;
  labelColor?: string;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  small?: boolean;
  /** odsjaj svjetla koji povremeno prođe preko dugmeta (za glavno dugme na ekranu) */
  shine?: boolean;
}) {
  const pressed = useSharedValue(0);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateY: pressed.value * 4 }, { scale: 1 - pressed.value * 0.02 }] }));
  return (
    <Pressable
      disabled={disabled}
      onPressIn={() => (pressed.value = withTiming(1, { duration: 70 }))}
      onPressOut={() => (pressed.value = withTiming(0, { duration: 110 }))}
      onPress={() => {
        vibrate.tap();
        onPress();
      }}
      style={style}
    >
      <Animated.View style={[anim, disabled && { opacity: 0.5 }]}>
        <Plank radius={small ? 14 : 18}>
          <View style={{ padding: fill ? PLANK.inset : 0 }}>
            {fill === 'parchment' ? (
              <Surface texture="parchmentGlow" style={[styles.btnInner, small && styles.btnSmall, styles.btnParchment, !small && styles.btnParchmentTall, fillEdge ? { borderColor: fillEdge } : null]}>
                {icon}
                <Text style={[styles.btnLabel, small && styles.btnLabelSmall, { color: labelColor ?? PLANK.edge }]}>{label}</Text>
              </Surface>
            ) : (
              <View style={[styles.btnInner, small && styles.btnSmall, fill ? { backgroundColor: fill, borderColor: fillEdge ?? PLANK.edge, borderWidth: 2.5, borderRadius: 12 } : null]}>
                {icon}
                <Text style={[styles.btnLabel, small && styles.btnLabelSmall, fill ? { color: labelColor ?? PLANK.edge } : plankText]}>{label}</Text>
              </View>
            )}
          </View>
          {shine && <Shine radius={small ? 12 : 16} />}
        </Plank>
      </Animated.View>
    </Pressable>
  );
}

const SHINE_W = 70; // širina svjetlosne trake
const SHINE_MS = 1100; // koliko traje jedan prolaz
const SHINE_PAUSE_MS = 2800; // pauza između prolaza

/** Kosa svjetlosna traka koja s vremena na vrijeme pređe preko dugmeta s lijeva na desno. */
function Shine({ radius }: { radius: number }) {
  const reduced = useReducedMotion();
  const [w, setW] = React.useState(0);
  const t = useSharedValue(0);
  React.useEffect(() => {
    if (reduced || !w) return;
    t.set(
      withRepeat(
        withSequence(
          withTiming(0, { duration: 0 }),
          withDelay(SHINE_PAUSE_MS, withTiming(1, { duration: SHINE_MS, easing: Easing.inOut(Easing.quad) })),
        ),
        -1,
      ),
    );
  }, [reduced, w, t]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: -SHINE_W * 1.5 + t.value * (w + SHINE_W * 3) }, { skewX: '-20deg' }],
  }));
  if (reduced) return null;
  return (
    <View
      pointerEvents="none"
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={[shineStyles.clip, { borderRadius: radius }]}
    >
      <Animated.View style={[shineStyles.band, style]}>
        <LinearGradient
          colors={['rgba(255,248,225,0)', 'rgba(255,248,225,0.35)', 'rgba(255,252,240,0.8)', 'rgba(255,248,225,0.35)', 'rgba(255,248,225,0)']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={shineStyles.fill}
        />
      </Animated.View>
    </View>
  );
}

const shineStyles = StyleSheet.create({
  clip: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  band: { position: 'absolute', top: -10, bottom: -10, left: 0, width: SHINE_W },
  fill: { flex: 1 },
});

const styles = StyleSheet.create({
  shadow: {
    shadowColor: '#2A1505',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.55,
    shadowRadius: 0,
    elevation: 4,
  },
  wood: { borderWidth: 2.5, borderColor: PLANK.edge },
  fill: { flexGrow: 1 },
  parchment: { borderWidth: 1.5, borderColor: 'rgba(74,42,16,0.55)' },
  btnInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 18 },
  btnParchment: { borderRadius: 12, borderWidth: 2, borderColor: 'rgba(74,42,16,0.6)' },
  // daska oko pergamenta (inset) i obrub dodaju visinu, pa je unutra manje mjesta: isto visoko kao drveno dugme
  btnParchmentTall: { paddingVertical: 12 - PLANK.inset - 2 },
  btnLabel: { fontFamily: fonts.displayBold, fontSize: 20, letterSpacing: 0.6 },
  btnSmall: { paddingVertical: 8, paddingHorizontal: 12 },
  btnLabelSmall: { fontSize: 15 },
  tagInner: { paddingHorizontal: 14, paddingVertical: 4, alignItems: 'center', justifyContent: 'center' },
  tagText: { fontFamily: fonts.displayBold, fontSize: 15, letterSpacing: 0.3 },
});

/** Polje za unos na pergamentu (svijetla sredina, tamniji ćoškovi). */
export function ParchmentInput(props: React.ComponentProps<typeof TextInput>) {
  const pismo = useSettings((s) => s.pismo);
  // placeholder u izabranom pismu (osim za mail i brojeve, koji ostaju kako su napisani)
  const placeholder = props.placeholder && !props.keyboardType ? inPismo(props.placeholder, pismo) : props.placeholder;
  return (
    <Surface texture="parchmentGlow" style={inputStyles.inputWrap}>
      <TextInput placeholderTextColor="rgba(74,42,16,0.45)" {...props} placeholder={placeholder} style={[inputStyles.input, props.style]} />
    </Surface>
  );
}

const inputStyles = StyleSheet.create({
  inputWrap: { borderRadius: 12, borderWidth: 2, borderColor: 'rgba(74,42,16,0.6)' },
  input: { position: 'relative', fontFamily: fonts.bodyBlack, fontSize: 18, color: '#3A220C', paddingHorizontal: 14, paddingVertical: 11, ...({ outlineStyle: 'none' } as unknown as TextStyle) },
});

/** Drvena tabla sa naslovom ekrana i strelicom nazad u sebi (strelica je samo krem znak, bez svoje daske). */
export function PlankTitle({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <Plank radius={16}>
      <View style={titleStyles.row}>
        <Pressable onPress={onBack} accessibilityLabel="Nazad" hitSlop={12} style={titleStyles.back}>
          <Ionicons name="chevron-back" size={28} style={plankText} />
        </Pressable>
        <Text style={titleStyles.title}>{title}</Text>
        <View style={titleStyles.back} />
      </View>
    </Plank>
  );
}

const titleStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 10 },
  back: { width: 36, alignItems: 'center' },
  title: { flex: 1, textAlign: 'center', fontFamily: fonts.displayBold, fontSize: 24, letterSpacing: 1, ...plankText },
});
