import type { QueueRow, ReminderBundle, ReminderRecord, ReportRow } from './reminder-types';

/** Data contoh (sintetis) berbentuk sama dengan tabel BigQuery. Bukan data donatur asli. */
const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const addDays = (iso: string, n: number) => new Date(Date.parse(iso) + n * 86_400_000).toISOString().slice(0, 10);
const NAMA = ['Budi S***', 'Siti A***', 'Agus W***', 'Rina P***', 'Dedi K***', 'Maya L***', 'Hendra F***', 'Putri N***'];

export function sampleBundle(asOf = '2026-12-08'): ReminderBundle {
  const r = rng(7);
  const records: ReminderRecord[] = [];
  const queue: QueueRow[] = [];
  for (const periode of ['2026-12-01', '2026-11-01']) {
    for (let i = 0; i < 160; i++) {
      const grup = r() < 0.2 ? 'kontrol' : 'kirim';
      const acuan = addDays(periode, Math.floor(r() * 28));
      const prediksi = addDays(acuan, -3), kirim = addDays(prediksi, 3), batas = addDays(kirim, 6);
      const waValid = r() > 0.03;
      const paid = periode === '2026-11-01' ? r() < 0.86 : r() < 0.32;
      let status: string;
      if (!waValid) status = 'wa tidak valid';
      else if (paid) status = 'sudah bayar';
      else if (grup === 'kontrol') status = 'kontrol';
      else if (batas < asOf) status = 'kedaluwarsa';
      else status = kirim <= asOf ? 'perlu diingatkan' : 'menunggu';
      const id = `C-${periode.slice(5, 7)}${String(i).padStart(4, '0')}`;
      records.push({ periode, id, streak: Math.floor(r() * 18), pola: r() < 0.7 ? 'teratur' : 'tidak teratur', tglPrediksi: prediksi, tglKirim: kirim, batasKirim: batas, tglAcuan: acuan, waValid, grup, tglBayar: paid ? addDays(kirim, Math.floor(r() * 5)) : null, status });
      if (periode === '2026-12-01' && grup === 'kirim' && waValid && !paid && kirim >= addDays(asOf, -6) && kirim <= addDays(asOf, 3))
        queue.push({ tglAntrian: asOf, periode, id, nama: NAMA[i % NAMA.length], hp: '0812-****-' + String(100 + (i % 900)), tglPrediksi: prediksi, tglKirim: kirim, batasKirim: batas });
    }
  }
  const report: ReportRow[] = [];
  for (const [periode, nK, bK, nC, bC] of [['2026-11-01', 109, 12, 23, 3], ['2026-12-01', 160, 16, 38, 5]] as const) {
    report.push({ periode, grup: 'kirim', final: false, hariKe: 4, n: nK, bayarZp: bK, adaTrx: bK + 7, nominalZp: bK * 440_000, tanpaWaktuKirim: nK, tanpaSumber: Math.round(nK * 0.8) });
    report.push({ periode, grup: 'kontrol', final: false, hariKe: 4, n: nC, bayarZp: bC, adaTrx: bC + 2, nominalZp: bC * 580_000, tanpaWaktuKirim: nC, tanpaSumber: Math.round(nC * 0.8) });
  }
  return { live: false, asOf, records, queue, report };
}
