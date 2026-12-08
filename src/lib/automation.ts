import type { CycleResult } from './cycle';

/** Saklar jeda pengiriman. Saat aktif, tidak ada pesan yang dikirim; status siklus tetap dihitung. */
export interface AutomationState {
  siklusPaused: boolean;
  campaignPaused: boolean;
  reason: string;
  /** ISO timestamp saat terakhir diubah */
  changedAt: string | null;
}
export const DEFAULT_AUTOMATION: AutomationState = { siklusPaused: false, campaignPaused: false, reason: '', changedAt: null };

/** Pengingat yang seharusnya berjalan tetapi ditahan karena jeda. */
export function heldReminders(cycles: Iterable<CycleResult>): number {
  let n = 0;
  for (const c of cycles) if (c.status === 'terlewat') n++;
  return n;
}

export function setPause(s: AutomationState, key: 'siklusPaused' | 'campaignPaused', on: boolean, reason: string, now = new Date()): AutomationState {
  return { ...s, [key]: on, reason: on ? reason.trim() : (s.siklusPaused && key !== 'siklusPaused') || (s.campaignPaused && key !== 'campaignPaused') ? s.reason : '', changedAt: now.toISOString() };
}

/** Aksi yang ditampilkan; saat jeda, pengingat tidak dikirim. */
export function effectiveAction(c: CycleResult, paused: boolean): string {
  if (!paused) return c.nextAction;
  return c.status === 'terlewat' || c.status === 'masa_toleransi' ? 'Ditahan — otomasi dijeda, tidak dikirim' : c.nextAction;
}
