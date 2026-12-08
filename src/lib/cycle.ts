/**
 * Mesin Siklus Adaptif — membaca perilaku donatur, bukan tanggal tetap.
 *
 * 1. interval = selisih hari antar donasi (n terakhir)
 * 2. perkiraan interval = rata-rata bergerak berbobot (donasi terbaru berbobot lebih besar)
 * 3. jatuh tempo = donasi terakhir + perkiraan interval
 * 4. toleransi = maks(toleransi minimum, pengali × MAD interval) — mengikuti variasi donatur itu sendiri
 * 5. pengingat hanya jika hari ini > jatuh tempo + toleransi dan belum ada donasi baru
 * Dihitung ulang setiap ada donasi baru, sehingga pergeseran perilaku terbawa otomatis.
 *
 * Logika yang sama nantinya dipindah ke SQL (BigQuery) untuk produksi; file ini jadi acuan & uji.
 */
export interface CycleSettings {
  toleranceMinDays: number;
  madMultiplier: number;
  /** hari setelah (jatuh tempo + toleransi) untuk pengingat 1, 2, 3 */
  reminderOffsets: [number, number, number];
  pauseDays: number;
  minTransactions: number;
  minRegularity: number;
  windowIntervals: number;
}
export const DEFAULT_CYCLE: CycleSettings = {
  toleranceMinDays: 3,
  madMultiplier: 2,
  reminderOffsets: [1, 8, 19],
  pauseDays: 30,
  minTransactions: 4,
  minRegularity: 0.5,
  windowIntervals: 6,
};

export type CycleStatus = 'belum_jatuh_tempo' | 'masa_toleransi' | 'terlewat' | 'jeda' | 'di_luar_otomasi';
export const STATUS_LABEL: Record<CycleStatus, string> = {
  belum_jatuh_tempo: 'Belum jatuh tempo',
  masa_toleransi: 'Masa toleransi',
  terlewat: 'Terlewat · pengingat berjalan',
  jeda: 'Jeda / nonaktif',
  di_luar_otomasi: 'Di luar otomasi',
};

export interface CycleResult {
  status: CycleStatus;
  intervals: number[];
  expectedInterval: number;
  mad: number;
  tolerance: number;
  regularity: number;
  lastDate: string;
  dueDate: string;
  thresholdDate: string;
  /** hari melewati (jatuh tempo + toleransi); ≤ 0 berarti belum lewat */
  daysOver: number;
  reminderStage: 0 | 1 | 2 | 3;
  nextReminderDate: string | null;
  nextAction: string;
}

const DAY = 86_400_000;
const ts = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const addDays = (s: string, n: number) => iso(ts(s) + n * DAY);
const diffDays = (a: string, b: string) => Math.round((ts(a) - ts(b)) / DAY);
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b); const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const fmt = (s: string) => { const [, m, d] = s.split('-').map(Number); return `${d}/${m}`; };

export function computeCycle(dates: string[], asOf: string, s: CycleSettings = DEFAULT_CYCLE): CycleResult | null {
  const uniq = [...new Set(dates)].filter(d => d <= asOf).sort();
  if (uniq.length < s.minTransactions) return null;
  const gaps: number[] = [];
  for (let i = 1; i < uniq.length; i++) { const g = diffDays(uniq[i], uniq[i - 1]); if (g >= 1) gaps.push(g); }
  const intervals = gaps.slice(-s.windowIntervals);
  if (intervals.length < 2) return null;

  const wsum = intervals.reduce((a, _, i) => a + (i + 1), 0);
  const ew = intervals.reduce((a, x, i) => a + x * (i + 1), 0) / wsum;
  const expectedInterval = Math.max(1, Math.round(ew));
  const med = median(intervals);
  const mad = median(intervals.map(x => Math.abs(x - med)));
  const tolerance = Math.max(s.toleranceMinDays, Math.ceil(s.madMultiplier * mad));
  const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  const sd = Math.sqrt(intervals.reduce((a, b) => a + (b - mean) ** 2, 0) / intervals.length);
  const regularity = Math.min(1, Math.max(0, 1 - sd / mean));

  const lastDate = uniq[uniq.length - 1];
  const dueDate = addDays(lastDate, expectedInterval);
  const thresholdDate = addDays(dueDate, tolerance);
  const daysOver = diffDays(asOf, thresholdDate);
  const base = { intervals, expectedInterval, mad, tolerance, regularity, lastDate, dueDate, thresholdDate, daysOver };
  const off = s.reminderOffsets;

  if (regularity < s.minRegularity)
    return { ...base, status: 'di_luar_otomasi', reminderStage: 0, nextReminderDate: null, nextAction: `Keteraturan ${regularity.toFixed(2)} < ${s.minRegularity} — ditangani lewat Campaign` };
  if (asOf <= dueDate)
    return { ...base, status: 'belum_jatuh_tempo', reminderStage: 0, nextReminderDate: null, nextAction: 'Tidak ada notifikasi' };
  if (asOf <= thresholdDate)
    return { ...base, status: 'masa_toleransi', reminderStage: 0, nextReminderDate: addDays(thresholdDate, off[0]), nextAction: `Pengingat 1 pada ${fmt(addDays(thresholdDate, off[0]))} jika belum berdonasi` };
  if (daysOver > off[2] + s.pauseDays)
    return { ...base, status: 'jeda', reminderStage: 3, nextReminderDate: null, nextAction: 'Seri pengingat selesai · jeda / nonaktif' };
  const stage = (off.filter(o => o <= daysOver).length || 1) as 1 | 2 | 3;
  const nextReminderDate = stage < 3 ? addDays(thresholdDate, off[stage === 1 ? 1 : 2]) : null;
  return { ...base, status: 'terlewat', reminderStage: stage, nextReminderDate,
    nextAction: nextReminderDate ? `Pengingat ${stage + 1} pada ${fmt(nextReminderDate)}` : 'Pengingat 3 terkirim · menunggu respons' };
}
