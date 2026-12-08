import { describe, expect, it } from 'vitest';
import { complianceStats, segmentStats } from './segments';
import { generateAudience } from './audience';
import type { Donor } from '../data/types';

const mk = (o: Partial<Donor>): Donor => ({
  id: 'x', nama: 'x', kota: '', provinsi: 'Jawa Barat', bergabung: '2024-01-01', sumber: '', hp: '', email: '', wa: 1, em: 1, opt: 0,
  trx: 2, total: 200000, terakhir: '2026-01-01', ch: 'WhatsApp', jam: 19, pesanTerakhir: null, seg: 'Rutin',
  p: [100, 100, 100, 100, 100, 100], s: [90, 90, 90, 90, 90, 90], aff: [50, 50, 50, 50, 50, 50], hist: [], recent: [], ...o,
});
const ASOF = '2026-11-27';
const inp = { fund: 'Infak' as const, threshold: 50, wilayah: '', excludeInCycle: false, excludeRecentDonationDays: 30, messageGapDays: 7 };

describe('segmen & kepatuhan', () => {
  it('statistik segmen menjumlah dengan benar', () => {
    const st = segmentStats([mk({ seg: 'Rutin' }), mk({ seg: 'Rutin', total: 400000 }), mk({ seg: 'Baru' })], ['Rutin', 'Baru']);
    expect(st[0]).toMatchObject({ n: 2, total: 600000, avgPerDonor: 300000 });
    expect(st[1].share).toBeCloseTo(1 / 3);
  });
  it('kepatuhan: opt-out, jam kirim, jeda pesan', () => {
    const s = complianceStats([mk({ opt: 1 }), mk({ jam: 5 }), mk({ pesanTerakhir: '2026-11-25' }), mk({ wa: 0, em: 0 })], ASOF, 7);
    expect(s).toMatchObject({ optOut: 1, outsideWindow: 1, recentMsg: 1, noContact: 1 });
  });
});

describe('simulasi audiens campaign', () => {
  it('opt-out, tanpa kontak, donasi baru, dan pesan baru tidak pernah masuk audiens', () => {
    const donors = [mk({ id: 'ok' }), mk({ id: 'optout', opt: 1 }), mk({ id: 'nocontact', wa: 0, em: 0 }),
      mk({ id: 'baru-donasi', terakhir: '2026-11-20' }), mk({ id: 'baru-pesan', pesanTerakhir: '2026-11-25' })];
    const r = generateAudience(donors, new Map(), inp, ASOF);
    expect(r.rows.map(x => x.donor.id)).toEqual(['ok']);
    expect(r.funnel[0].count).toBe(5);
  });
  it('ambang skor memfilter dan urutan menurun', () => {
    const donors = [mk({ id: 'a', s: [95, 0, 0, 0, 0, 0] }), mk({ id: 'b', s: [60, 0, 0, 0, 0, 0] }), mk({ id: 'c', s: [20, 0, 0, 0, 0, 0] })];
    const r = generateAudience(donors, new Map(), { ...inp, threshold: 50 }, ASOF);
    expect(r.rows.map(x => x.donor.id)).toEqual(['a', 'b']);
  });
  it('kanal mengikuti consent: tanpa WA → Email', () => {
    const r = generateAudience([mk({ wa: 0 })], new Map(), inp, ASOF);
    expect(r.rows[0].channel).toBe('Email');
  });
});
