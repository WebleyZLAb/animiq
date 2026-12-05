// Postavke uređaja (zvuk, muzika, vibracija, obavještenja, pismo). Čuvaju se samo na ovom uređaju,
// odvojeno od napretka igre, i ne idu u nalog.

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import type { Pismo } from '../engine/pismo';

export type Settings = {
  sound: boolean;
  music: boolean;
  vibration: boolean;
  notifications: boolean;
  /** latinica ili ćirilica za sav tekst u igri */
  pismo: Pismo;
  set: (patch: Partial<Omit<Settings, 'set'>>) => void;
};

export const useSettings = create<Settings>()(
  persist(
    (set) => ({
      sound: true,
      music: true,
      vibration: true,
      notifications: false, // traži se dozvola tek kad igrač uključi
      pismo: 'lat',
      set: (patch) => set(patch),
    }),
    {
      name: 'animiq-podesavanja-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ sound, music, vibration, notifications, pismo }) => ({ sound, music, vibration, notifications, pismo }),
    },
  ),
);

// Vibracija samo ako je uključena u Podešavanjima, i samo u aplikaciji: na webu je iPhone nema, pa je
// expo-haptics glumi skrivenim prekidačem koji sam sebe klikne (sumnja: to ponovo učitava artifact na iPhoneu).
const on = () => Platform.OS !== 'web' && useSettings.getState().vibration;
export const vibrate = {
  tap: () => on() && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  hit: () => on() && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}),
  success: () => on() && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
  warning: () => on() && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}),
};
