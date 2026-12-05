// Podešavanja: ime igrača i (po želji) povezivanje naloga da se napredak sačuva.
// Prijava mailom ide kodom od 6 cifara (services/account.ts). Google i Apple: uskoro.

import React, { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { View, StyleSheet, ScrollView, ImageBackground, ActivityIndicator, Text as RNText } from 'react-native';
import type { Pismo } from '../engine/pismo';
import { Text } from '../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Session } from '@supabase/supabase-js';
import { TopHud } from '../components/TopHud';
import { PlankCard, PlankButton, ParchmentInput, PlankTitle, PLANK } from '../components/Plank';
import { UI } from '../components/ui';
import { colors, fonts } from '../theme';
import { useGame, saveData, importSave } from '../state/game';
import { useSettings, vibrate } from '../state/settings';
import { enableNotifications, disableNotifications } from '../services/notifications';
import { Plank } from '../components/Plank';
import { Surface } from '../components/Surface';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { Pressable } from 'react-native';
import {
  accountEnabled,
  currentSession,
  onSessionChange,
  sendEmailCode,
  verifyEmailCode,
  signOut,
  loadCloudSave,
  uploadSave,
  type CloudSave,
} from '../services/account';

type Step = 'email' | 'code' | 'choose';

export function SettingsScreen({ onBack }: { onBack: () => void }) {
  return (
    <ImageBackground source={UI.homeBg} style={styles.bg} imageStyle={styles.bgImage} resizeMode="cover">
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <TopHud />
        <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
          <PlankTitle title="PODEŠAVANJA" onBack={onBack} />
          <PlayerCard />
          <SoundCard />
          <PismoCard />
          <AccountCard />
        </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
}

function PlayerCard() {
  const nickname = useGame((s) => s.nickname);
  const setNickname = useGame((s) => s.setNickname);
  const [name, setName] = useState(nickname);
  useEffect(() => setName(nickname), [nickname]);
  const changed = name.trim() !== nickname && name.trim().length >= 2;
  return (
    <PlankCard innerStyle={styles.inner}>
      <Text style={styles.title}>Igrač</Text>
      <ParchmentInput value={name} onChangeText={setName} placeholder="Tvoje ime" maxLength={16} autoCapitalize="words" autoCorrect={false} />
      <PlankButton small label="SAČUVAJ IME" fill="parchment" labelColor={colors.plaque} onPress={() => setNickname(name)} disabled={!changed} />
    </PlankCard>
  );
}

// Izbor pisma. Nazivi opcija se uvijek pišu svojim pismom (LATINICA / ЋИРИЛИЦА), pa idu
// mimo preslovljavanja (RNText), da ih dijete prepozna u oba režima.
const PISMA: { id: Pismo; label: string }[] = [
  { id: 'lat', label: 'LATINICA' },
  { id: 'cyr', label: 'ЋИРИЛИЦА' },
];

function PismoCard() {
  const pismo = useSettings((s) => s.pismo);
  const set = useSettings((s) => s.set);
  return (
    <PlankCard innerStyle={styles.inner}>
      <Text style={styles.title}>Pismo</Text>
      <View style={styles.pismoRow}>
        {PISMA.map((p) => {
          const on = p.id === pismo;
          return (
            <Pressable
              key={p.id}
              style={styles.pismoItem}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => {
                vibrate.tap();
                set({ pismo: p.id });
              }}
            >
              <Plank radius={14} edge={on ? colors.gold : undefined}>
                <View style={[styles.pismoInner, !on && styles.pismoOff]}>
                  <RNText style={styles.pismoLabel}>{p.label}</RNText>
                </View>
              </Plank>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.sub}>Sav tekst u igri se prikazuje izabranim pismom.</Text>
    </PlankCard>
  );
}

function SoundCard() {
  const st = useSettings();
  const [note, setNote] = useState('');
  const toggleNotify = async (v: boolean) => {
    setNote('');
    if (!v) {
      st.set({ notifications: false });
      await disableNotifications();
      return;
    }
    const r = await enableNotifications();
    if (r === 'on') st.set({ notifications: true });
    else if (r === 'web') {
      st.set({ notifications: true });
      setNote('Obavještenja stižu u aplikaciji na telefonu.');
    } else setNote('Telefon ne dozvoljava obavještenja. Uključi ih u podešavanjima telefona za Animiq.');
  };
  return (
    <PlankCard innerStyle={styles.inner}>
      <Text style={styles.title}>Zvuk i obavještenja</Text>
      <ToggleRow icon="volume-high" label="Zvuk" value={st.sound} onChange={(v) => st.set({ sound: v })} />
      <ToggleRow icon="musical-notes" label="Muzika" value={st.music} onChange={(v) => st.set({ music: v })} />
      <ToggleRow
        icon="phone-portrait"
        label="Vibracija"
        value={st.vibration}
        onChange={(v) => {
          st.set({ vibration: v });
          if (v) vibrate.tap();
        }}
      />
      <ToggleRow icon="notifications" label="Obavještenja" hint="Npr. kad se ribice napune" value={st.notifications} onChange={toggleNotify} />
      {note ? <Text style={styles.sub}>{note}</Text> : null}
    </PlankCard>
  );
}

function ToggleRow({ icon, label, hint, value, onChange }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable style={styles.row} onPress={() => onChange(!value)} accessibilityRole="switch" accessibilityState={{ checked: value }} accessibilityLabel={label}>
      <Ionicons name={icon} size={22} color="#5A3A1A" style={styles.rowIcon} />
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        {hint ? <Text style={styles.rowHint}>{hint}</Text> : null}
      </View>
      <Toggle value={value} />
    </Pressable>
  );
}

// Prekidač: drvena staza, pergamentno dugme klizi lijevo/desno; uključeno = zelena staza.
const TRACK_W = 62;
const KNOB = 26;
function Toggle({ value }: { value: boolean }) {
  const x = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    x.value = withTiming(value ? 1 : 0, { duration: 160 });
  }, [value, x]);
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * (TRACK_W - KNOB - 12) }] }));
  const glow = useAnimatedStyle(() => ({ opacity: x.value }));
  return (
    <Plank radius={18} style={{ width: TRACK_W }}>
      <View style={styles.track}>
        <Animated.View style={[styles.trackOn, glow]} />
        <Text style={[styles.trackText, { left: 9, opacity: value ? 1 : 0 }]}>DA</Text>
        <Text style={[styles.trackText, { right: 7, opacity: value ? 0 : 1 }]}>NE</Text>
        <Animated.View style={knob}>
          <Surface texture="parchmentGlow" style={styles.knob} />
        </Animated.View>
      </View>
    </Plank>
  );
}

function AccountCard() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(accountEnabled);
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [cloud, setCloud] = useState<CloudSave | null>(null);

  useEffect(() => {
    if (!accountEnabled) return;
    currentSession().then((s) => {
      setSession(s);
      setChecking(false);
    });
    return onSessionChange(setSession);
  }, []);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMsg('');
    try {
      await fn();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Nešto nije uspjelo.');
    } finally {
      setBusy(false);
    }
  };

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  const codeOk = /^\d{6}$/.test(code.trim());
  const upload = () => uploadSave(saveData(useGame.getState()) as unknown as Record<string, unknown>);

  const sendCode = () =>
    run(async () => {
      await sendEmailCode(email);
      setStep('code');
      setMsg('Poslali smo kod na tvoj mail. Pogledaj i u Spam.');
    });

  // Poslije prijave: ako nalog već ima napredak (drugi uređaj), igrač bira koji zadržava.
  const verify = () =>
    run(async () => {
      await verifyEmailCode(email, code);
      const saved = await loadCloudSave();
      if (saved) {
        setCloud(saved);
        setStep('choose');
      } else {
        await upload();
        setMsg('Nalog je povezan. Napredak se sad čuva sam.');
      }
    });

  const keepCloud = () =>
    run(async () => {
      if (cloud) importSave(cloud.data);
      setCloud(null);
      setStep('email');
      setMsg('Učitan je sačuvani napredak.');
    });

  const keepDevice = () =>
    run(async () => {
      await upload();
      setCloud(null);
      setStep('email');
      setMsg('Sačuvan je napredak sa ovog uređaja.');
    });

  const logout = () =>
    run(async () => {
      await signOut();
      setStep('email');
      setCode('');
      setMsg('Odjavljen si. Napredak ostaje na ovom uređaju.');
    });

  let body: React.ReactNode;
  if (!accountEnabled) {
    body = <Text style={styles.note}>Povezivanje naloga stiže uskoro. Do tada se napredak čuva na ovom uređaju.</Text>;
  } else if (checking) {
    body = <ActivityIndicator color={PLANK.edge} />;
  } else if (step === 'choose' && cloud) {
    body = (
      <>
        <Text style={styles.note}>Ovaj nalog već ima sačuvan napredak. Koji želiš zadržati?</Text>
        <PlankButton small label="SAČUVANI NAPREDAK" fill="parchment" labelColor={colors.plaque} onPress={keepCloud} disabled={busy} />
        <PlankButton small label="OVAJ UREĐAJ" fill="parchment" labelColor={colors.plaque} onPress={keepDevice} disabled={busy} />
      </>
    );
  } else if (session) {
    body = (
      <>
        <Text style={styles.note}>
          Povezano: <Text style={styles.strong}>{session.user.email}</Text>
        </Text>
        <Text style={styles.note}>Napredak se čuva sam i možeš ga nastaviti na drugom uređaju.</Text>
        <PlankButton small label="SAČUVAJ SADA" fill="parchment" labelColor={colors.plaque} onPress={() => run(async () => { await upload(); setMsg('Sačuvano.'); })} disabled={busy} />
        <PlankButton small label="ODJAVI SE" onPress={logout} disabled={busy} />
      </>
    );
  } else if (step === 'code') {
    body = (
      <>
        <Text style={styles.note}>
          Upiši kod od 6 cifara poslan na <Text style={styles.strong}>{email.trim()}</Text>
        </Text>
        <ParchmentInput value={code} onChangeText={(t) => setCode(t.replace(/\D/g, ''))} placeholder="123456" keyboardType="number-pad" maxLength={6} autoFocus />
        <PlankButton small label="POTVRDI" fill="parchment" labelColor={colors.plaque} onPress={verify} disabled={!codeOk || busy} />
        <PlankButton small label="PROMIJENI MAIL" onPress={() => { setStep('email'); setCode(''); setMsg(''); }} disabled={busy} />
      </>
    );
  } else {
    body = (
      <>
        <ParchmentInput value={email} onChangeText={setEmail} placeholder="mail@primjer.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
        <PlankButton small label="POŠALJI KOD" fill="parchment" labelColor={colors.plaque} onPress={sendCode} disabled={!emailOk || busy} />
      </>
    );
  }

  return (
    <PlankCard innerStyle={styles.inner}>
      <Text style={styles.title}>Sačuvaj napredak</Text>
      <Text style={styles.sub}>Nije obavezno. Poveži nalog (uz pomoć roditelja) da ne izgubiš napredak i da igraš na drugom uređaju.</Text>
      {body}
      {busy ? <ActivityIndicator color={PLANK.edge} /> : null}
      {msg ? <Text style={styles.msg}>{msg}</Text> : null}
      {!session && step === 'email' && (
        <View style={styles.soon}>
          <PlankButton small label="GOOGLE · USKORO" onPress={() => {}} disabled />
          <PlankButton small label="APPLE · USKORO" onPress={() => {}} disabled />
        </View>
      )}
    </PlankCard>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#2C8FA6' },
  bgImage: { width: '100%', height: '100%' },
  safe: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  list: { padding: 14, gap: 14, paddingBottom: 30 },
  inner: { padding: 14, gap: 10 },
  pismoRow: { flexDirection: 'row', gap: 10 },
  pismoItem: { flex: 1 },
  pismoInner: { alignItems: 'center', paddingVertical: 10 },
  pismoOff: { opacity: 0.55 },
  pismoLabel: { fontFamily: 'Nunito_900Black', fontSize: 16, letterSpacing: 0.8, color: PLANK.text, textShadowColor: 'rgba(40,18,0,0.9)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 2 },
  title: { fontFamily: fonts.displayBold, fontSize: 20, color: PLANK.edge },
  sub: { fontFamily: fonts.bodyBlack, fontSize: 13, lineHeight: 18, color: '#7A5A3A' },
  note: { fontFamily: fonts.bodyBlack, fontSize: 14, lineHeight: 19, color: '#3A220C' },
  strong: { color: PLANK.edge, fontFamily: fonts.bodyBlack },
  msg: { fontFamily: fonts.bodyBlack, fontSize: 13, color: colors.leafDark, textAlign: 'center' },
  soon: { gap: 8, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  rowIcon: { width: 30, textAlign: 'center' },
  rowLabel: { fontFamily: fonts.displayBold, fontSize: 17, color: '#3A220C' },
  rowHint: { fontFamily: fonts.bodyBlack, fontSize: 11.5, color: '#7A5A3A' },
  track: { height: 34, justifyContent: 'center', paddingHorizontal: 4 },
  trackOn: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(46,160,80,0.75)' },
  trackText: { position: 'absolute', fontFamily: fonts.bodyBlack, fontSize: 10, color: '#FFF3DC' },
  knob: { width: KNOB, height: KNOB, borderRadius: KNOB / 2, borderWidth: 1.5, borderColor: 'rgba(74,42,16,0.7)' },
});
