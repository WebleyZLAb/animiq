// Nalog igrača (Supabase): po želji, samo da se napredak čuva i prenese na drugi uređaj.
// Igra radi i bez naloga. Dok nema EXPO_PUBLIC_SUPABASE_URL i EXPO_PUBLIC_SUPABASE_KEY (.env.local),
// `accountEnabled` je false i Podešavanja pokazuju da povezivanje još nije uključeno.
//
// Prijava mailom: Supabase pošalje kod od 6 cifara (signInWithOtp), igrač ga ukuca u igri (verifyOtp).
// Kod radi bez deep linkova. Google i Apple dolaze kasnije (signInWithIdToken).
// Napredak: tabela `saves` (supabase/migrations), jedan red po igraču, cijelo stanje igre kao JSON.

import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';

const URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? '';

export const accountEnabled = Boolean(URL && KEY);

let client: SupabaseClient | null = null;
function sb(): SupabaseClient {
  if (!accountEnabled) throw new Error('Nalog još nije uključen.');
  if (!client) {
    client = createClient(URL, KEY, {
      auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
    });
  }
  return client;
}

export type CloudSave = { data: Record<string, unknown>; updatedAt: string };

export async function currentSession(): Promise<Session | null> {
  if (!accountEnabled) return null;
  const { data } = await sb().auth.getSession();
  return data.session;
}

export function onSessionChange(cb: (s: Session | null) => void): () => void {
  if (!accountEnabled) return () => {};
  const { data } = sb().auth.onAuthStateChange((_e, s) => cb(s));
  return () => data.subscription.unsubscribe();
}

export async function sendEmailCode(email: string): Promise<void> {
  const { error } = await sb().auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { shouldCreateUser: true } });
  if (error) throw new Error(niceError(error.message));
}

export async function verifyEmailCode(email: string, code: string): Promise<Session> {
  const { data, error } = await sb().auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: 'email' });
  if (error || !data.session) throw new Error(niceError(error?.message ?? 'Kod nije tačan.'));
  return data.session;
}

export async function signOut(): Promise<void> {
  if (accountEnabled) await sb().auth.signOut();
}

export async function loadCloudSave(): Promise<CloudSave | null> {
  const session = await currentSession();
  if (!session) return null;
  const { data, error } = await sb().from('saves').select('data, updated_at').eq('user_id', session.user.id).maybeSingle();
  if (error) throw new Error(niceError(error.message));
  return data ? { data: data.data as Record<string, unknown>, updatedAt: data.updated_at as string } : null;
}

export async function uploadSave(data: Record<string, unknown>): Promise<void> {
  const session = await currentSession();
  if (!session) return;
  const { error } = await sb()
    .from('saves')
    .upsert({ user_id: session.user.id, data, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) throw new Error(niceError(error.message));
}

function niceError(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes('rate') || m.includes('seconds')) return 'Sačekaj malo pa pokušaj ponovo.';
  if (m.includes('expired') || m.includes('invalid') || m.includes('token')) return 'Kod nije tačan ili je istekao.';
  if (m.includes('email')) return 'Provjeri mail adresu.';
  if (m.includes('network') || m.includes('fetch')) return 'Nema interneta. Pokušaj ponovo.';
  return 'Nešto nije uspjelo. Pokušaj ponovo.';
}
