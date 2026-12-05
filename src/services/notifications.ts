// Obavještenja: igrač ih uključi u Podešavanjima, a tek tada se traži dozvola od telefona.
// Samo dozvola i izbor su ovdje; podsjetnici (npr. ribice su se napunile) dolaze posebno.

import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

export type NotifyResult = 'on' | 'denied' | 'web';

export async function enableNotifications(): Promise<NotifyResult> {
  if (Platform.OS === 'web') return 'web';
  const now = await Notifications.getPermissionsAsync();
  if (now.granted) return 'on';
  if (!now.canAskAgain) return 'denied';
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted ? 'on' : 'denied';
}

/** Isključivanje: otkaže zakazane podsjetnike (dozvola ostaje u telefonu). */
export async function disableNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
}
