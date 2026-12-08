import type { QueueRow, ReminderRecord, ReportRow } from '../data/reminder-types';

export const countBy = <T,>(xs: T[], key: (x: T) => string) => {
  const m = new Map<string, number>(); for (const x of xs) m.set(key(x), (m.get(key(x)) ?? 0) + 1); return m;
};

export interface GroupStat { n: number; bayar: number; rate: number }
const stat = (n: number, bayar: number): GroupStat => ({ n, bayar, rate: n ? bayar / n : 0 });

/** Hasil pengiriman per grup dari laporan_remender: yang benar-benar diingatkan lalu membayar zakat. */
export function reportByGroup(rows: ReportRow[], periode?: string) {
  const acc: Record<string, { n: number; bayar: number }> = { kirim: { n: 0, bayar: 0 }, kontrol: { n: 0, bayar: 0 } };
  for (const r of rows) {
    if (periode && r.periode !== periode) continue;
    const g = acc[r.grup]; if (!g) continue;
    g.n += r.n; g.bayar += r.bayarZp;
  }
  return { kirim: stat(acc.kirim.n, acc.kirim.bayar), kontrol: stat(acc.kontrol.n, acc.kontrol.bayar) };
}

export type Verdict = 'meningkat' | 'menurun' | 'belum-terbukti' | 'data-kurang';
export interface Uplift { diff: number; lo: number; hi: number; verdict: Verdict }
/** Selisih proporsi (kirim − kontrol) dengan selang kepercayaan 95% (uji dua proporsi). */
export function uplift(a: GroupStat, b: GroupStat, minN = 30): Uplift {
  if (a.n < minN || b.n < minN) return { diff: b.n && a.n ? a.rate - b.rate : 0, lo: 0, hi: 0, verdict: 'data-kurang' };
  const diff = a.rate - b.rate;
  const se = Math.sqrt((a.rate * (1 - a.rate)) / a.n + (b.rate * (1 - b.rate)) / b.n);
  const lo = diff - 1.96 * se, hi = diff + 1.96 * se;
  return { diff, lo, hi, verdict: lo > 0 ? 'meningkat' : hi < 0 ? 'menurun' : 'belum-terbukti' };
}

export interface Funnel { total: number; sudahBayar: number; menunggu: number; perluDiingatkan: number; kedaluwarsa: number; waTidakValid: number; kontrol: number; konversi: number }
export function statusSummary(records: ReminderRecord[], periode?: string): Funnel {
  const rs = periode ? records.filter(r => r.periode === periode) : records;
  const c = countBy(rs, r => r.status);
  const g = (k: string) => c.get(k) ?? 0;
  const bayar = rs.filter(r => r.tglBayar).length;
  return { total: rs.length, sudahBayar: g('sudah bayar'), menunggu: g('menunggu'), perluDiingatkan: g('perlu diingatkan'), kedaluwarsa: g('kedaluwarsa'), waTidakValid: g('wa tidak valid'), kontrol: g('kontrol'), konversi: rs.length ? bayar / rs.length : 0 };
}

/** Antrean: kirim hari ini, menyusul, dan yang sudah melewati batas kirim. */
export function queueSummary(queue: QueueRow[], asOf: string) {
  const today = queue.filter(q => q.tglKirim === asOf).length;
  const upcoming = queue.filter(q => q.tglKirim && q.tglKirim > asOf).length;
  const late = queue.filter(q => q.batasKirim && q.batasKirim < asOf).length;
  const latest = queue.reduce((m, q) => (q.tglAntrian > m ? q.tglAntrian : m), '');
  return { total: queue.length, today, upcoming, late, due: queue.filter(q => q.tglKirim && q.tglKirim <= asOf).length, latest };
}

export interface Quality { label: string; detail: string; level: 'warn' | 'info' }
export function dataQuality(report: ReportRow[], records: ReminderRecord[]): Quality[] {
  const out: Quality[] = [];
  const kirim = report.filter(r => r.grup === 'kirim');
  const nKirim = kirim.reduce((a, r) => a + r.n, 0);
  const noTime = kirim.reduce((a, r) => a + r.tanpaWaktuKirim, 0);
  if (nKirim && noTime / nKirim > 0.5) out.push({ level: 'warn', label: 'Waktu kirim belum tercatat', detail: `${noTime} dari ${nKirim} baris grup kirim tidak punya waktu_kirim, sehingga jam kirim tidak bisa dianalisis.` });
  const all = report.reduce((a, r) => a + r.n, 0), noSrc = report.reduce((a, r) => a + r.tanpaSumber, 0);
  if (all && noSrc / all > 0.5) out.push({ level: 'warn', label: 'Sumber penghimpun kosong', detail: `${noSrc} dari ${all} baris laporan tanpa sumber_penghimpun.` });
  if (report.length && report.every(r => !r.final)) out.push({ level: 'info', label: 'Belum ada hasil final', detail: 'Semua baris laporan masih final = false; angka dapat berubah sampai jendela pelacakan selesai.' });
  const invalid = records.filter(r => !r.waValid).length;
  if (invalid) out.push({ level: 'info', label: 'WA tidak valid', detail: `${invalid} baris tidak punya nomor WhatsApp valid dan tidak dikirimi.` });
  return out;
}

export const idPct = (x: number, d = 1) => (x * 100).toLocaleString('id-ID', { maximumFractionDigits: d }) + '%';
export const VERDICT_TEXT: Record<Verdict, string> = {
  meningkat: 'Pengingat terbukti meningkatkan pembayaran.',
  menurun: 'Grup kirim justru lebih rendah dari kontrol.',
  'belum-terbukti': 'Belum terbukti ada peningkatan: selisih masih dalam batas kebetulan.',
  'data-kurang': 'Data belum cukup untuk menyimpulkan.',
};
