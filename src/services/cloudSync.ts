// Automatsko čuvanje napretka u nalog: kad je igrač prijavljen, svaka promjena stanja igre se
// (sa malim zakašnjenjem) pošalje u Supabase. Bez naloga ne radi ništa.

import { useGame, saveData } from '../state/game';
import { accountEnabled, currentSession, uploadSave } from './account';

const DELAY_MS = 4000;

export function startCloudSync(): () => void {
  if (!accountEnabled) return () => {};
  let timer: ReturnType<typeof setTimeout> | null = null;
  const unsub = useGame.subscribe(() => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      syncNow().catch(() => {}); // bez interneta: pokušava se opet pri sljedećoj promjeni
    }, DELAY_MS);
  });
  return () => {
    unsub();
    if (timer) clearTimeout(timer);
  };
}

export async function syncNow(): Promise<void> {
  if (!(await currentSession())) return;
  await uploadSave(saveData(useGame.getState()) as unknown as Record<string, unknown>);
}
