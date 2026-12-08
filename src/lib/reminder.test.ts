import { describe, expect, it } from 'vitest';
import { dataQuality, queueSummary, reportByGroup, statusSummary, uplift } from './reminder';
import type { QueueRow, ReminderRecord, ReportRow } from '../data/reminder-types';

const rep = (o: Partial<ReportRow>): ReportRow => ({ periode: '2026-11-01', grup: 'kirim', final: false, hariKe: 4, n: 100, bayarZp: 10, adaTrx: 15, nominalZp: 0, tanpaWaktuKirim: 100, tanpaSumber: 90, ...o });
const rec = (o: Partial<ReminderRecord>): ReminderRecord => ({ periode: '2026-11-01', id: 'x', streak: 3, pola: 'teratur', tglPrediksi: null, tglKirim: null, batasKirim: null, tglAcuan: null, waValid: true, grup: 'kirim', tglBayar: null, status: 'menunggu', ...o });
const q = (o: Partial<QueueRow>): QueueRow => ({ tglAntrian: '2026-12-08', periode: '2026-12-01', id: 'x', nama: 'A', hp: '****', tglPrediksi: null, tglKirim: '2026-12-08', batasKirim: '2026-12-14', ...o });

describe('hasil pengiriman', () => {
  it('menjumlah per grup dan per periode', () => {
    const rows = [rep({ n: 100, bayarZp: 12 }), rep({ hariKe: 1, n: 9, bayarZp: 1 }), rep({ grup: 'kontrol', n: 20, bayarZp: 3 }), rep({ periode: '2026-12-01', n: 50, bayarZp: 5 })];
    expect(reportByGroup(rows, '2026-11-01').kirim).toMatchObject({ n: 109, bayar: 13 });
    expect(reportByGroup(rows).kirim.n).toBe(159);
    expect(reportByGroup(rows, '2026-11-01').kontrol.rate).toBeCloseTo(0.15);
  });
  it('data nyata Nov-2026 (kirim 12/109 vs kontrol 3/23): belum terbukti, bukan klaim peningkatan', () => {
    const u = uplift({ n: 109, bayar: 12, rate: 12 / 109 }, { n: 23, bayar: 3, rate: 3 / 23 }, 20);
    expect(u.verdict).toBe('belum-terbukti'); expect(u.lo).toBeLessThan(0); expect(u.hi).toBeGreaterThan(0);
  });
  it('mendeteksi peningkatan nyata, penurunan, dan data kurang', () => {
    expect(uplift({ n: 1000, bayar: 300, rate: 0.3 }, { n: 1000, bayar: 200, rate: 0.2 }).verdict).toBe('meningkat');
    expect(uplift({ n: 1000, bayar: 200, rate: 0.2 }, { n: 1000, bayar: 300, rate: 0.3 }).verdict).toBe('menurun');
    expect(uplift({ n: 10, bayar: 5, rate: 0.5 }, { n: 10, bayar: 1, rate: 0.1 }).verdict).toBe('data-kurang');
  });
});

describe('ringkasan', () => {
  it('status & konversi', () => {
    const s = statusSummary([rec({ status: 'sudah bayar', tglBayar: '2026-11-05' }), rec({ status: 'menunggu' }), rec({ status: 'wa tidak valid', waValid: false }), rec({ periode: '2026-12-01' })], '2026-11-01');
    expect(s).toMatchObject({ total: 3, sudahBayar: 1, menunggu: 1, waTidakValid: 1 });
    expect(s.konversi).toBeCloseTo(1 / 3);
  });
  it('antrean: hari ini, menyusul, lewat batas', () => {
    const s = queueSummary([q({}), q({ tglKirim: '2026-12-10' }), q({ tglKirim: '2026-12-02', batasKirim: '2026-12-05' })], '2026-12-08');
    expect(s).toMatchObject({ total: 3, today: 1, upcoming: 1, late: 1, due: 2, latest: '2026-12-08' });
  });
  it('catatan kualitas data', () => {
    const l = dataQuality([rep({})], [rec({ waValid: false })]).map(x => x.label);
    expect(l).toEqual(['Waktu kirim belum tercatat', 'Sumber penghimpun kosong', 'Belum ada hasil final', 'WA tidak valid']);
    expect(dataQuality([rep({ tanpaWaktuKirim: 0, tanpaSumber: 0, final: true })], [])).toEqual([]);
  });
});
