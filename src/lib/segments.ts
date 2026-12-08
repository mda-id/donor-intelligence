import type { Donor, Segment } from '../data/types';

export const SEGMENT_INFO: Record<Segment, { desc: string; aksi: string }> = {
  Rutin: { desc: 'Berdonasi berkala dan teratur', aksi: 'Otomasi Zakat & Infak; jaga relasi, tawarkan peningkatan nominal.' },
  'Zakat Tahunan': { desc: 'Berdonasi terutama saat musim zakat', aksi: 'Campaign Zakat Maal/Fitrah menjelang musimnya.' },
  Insidental: { desc: 'Berdonasi sesekali, umumnya saat campaign', aksi: 'Campaign tematik sesuai afinitas dana.' },
  Baru: { desc: 'Bergabung < 90 hari', aksi: 'Alur sambutan, lalu dorong donasi kedua.' },
  'At-risk': { desc: 'Mulai melewati pola biasanya', aksi: 'Pengingat siklus lembut atau campaign reaktivasi.' },
  Dormant: { desc: 'Lama tidak berdonasi', aksi: 'Reaktivasi terbatas; hormati batas frekuensi pesan.' },
};

export interface SegmentStat { seg: Segment; n: number; share: number; total: number; avgPerDonor: number; avgTrx: number; reachable: number }
export function segmentStats(donors: Donor[], segs: Segment[]): SegmentStat[] {
  return segs.map(seg => {
    const g = donors.filter(d => d.seg === seg);
    const total = g.reduce((a, d) => a + d.total, 0);
    const trx = g.reduce((a, d) => a + d.trx, 0);
    return { seg, n: g.length, share: donors.length ? g.length / donors.length : 0, total,
      avgPerDonor: g.length ? total / g.length : 0, avgTrx: g.length ? trx / g.length : 0,
      reachable: g.filter(d => !d.opt && (d.wa || d.em)).length };
  });
}

export interface ComplianceStats { optOut: number; noContact: number; waOnly: number; emailOnly: number; both: number; outsideWindow: number; recentMsg: number }
export const SEND_WINDOW = { from: 7, to: 21 };
export function complianceStats(donors: Donor[], asOf: string, minGapDays: number): ComplianceStats {
  const day = 86_400_000;
  const ago = (iso: string) => Math.round((Date.parse(asOf) - Date.parse(iso)) / day);
  return {
    optOut: donors.filter(d => d.opt).length,
    noContact: donors.filter(d => !d.wa && !d.em).length,
    waOnly: donors.filter(d => d.wa && !d.em).length,
    emailOnly: donors.filter(d => !d.wa && d.em).length,
    both: donors.filter(d => d.wa && d.em).length,
    outsideWindow: donors.filter(d => d.jam < SEND_WINDOW.from || d.jam >= SEND_WINDOW.to).length,
    recentMsg: donors.filter(d => d.pesanTerakhir && ago(d.pesanTerakhir) < minGapDays).length,
  };
}
