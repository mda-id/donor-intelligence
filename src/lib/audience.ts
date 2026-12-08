import { CycleResult } from './cycle';
import { FUNDS, type Donor, type Fund } from '../data/types';

export interface AudienceInput {
  fund: Fund;
  threshold: number;
  wilayah: string; // '' = semua
  excludeInCycle: boolean;
  excludeRecentDonationDays: number;
  messageGapDays: number;
}
export interface FunnelStep { key: string; label: string; count: number; note?: string }
export interface AudienceRow { donor: Donor; prob: number; skor: number; kecocokan: number; final: number; channel: 'WhatsApp' | 'Email'; saran: number; alasan: string }
export interface AudienceResult {
  funnel: FunnelStep[]; rows: AudienceRow[]; histogram: number[];
  estDonatur: number; estDana: number; channelSplit: { wa: number; email: number };
}

/** Asumsi data contoh: pengali nominal per jenis dana terhadap rata-rata donasi donatur. */
export const FUND_AMOUNT_FACTOR: Record<Fund, number> = {
  Infak: 1, 'Zakat Maal': 6, 'Zakat Fitrah': 1, Wakaf: 1.5, Kurban: 3, 'Donasi Bencana': 1,
};
const DAY = 86_400_000;
const daysBetween = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / DAY);
const round = (n: number, u: number) => Math.max(u, Math.round(n / u) * u);

/**
 * Generate audiens: kecocokan campaign × probabilitas donasi (skor model).
 * skor akhir = skor persentil donatur untuk jenis dana × kecocokan (0,5–1,0).
 */
export function generateAudience(donors: Donor[], cycles: Map<string, CycleResult>, inp: AudienceInput, asOf: string): AudienceResult {
  const fi = FUNDS.indexOf(inp.fund);
  const funnel: FunnelStep[] = [{ key: 'all', label: 'Basis data donatur', count: donors.length }];

  const consented = donors.filter(d => !d.opt && (d.wa || d.em));
  funnel.push({ key: 'consent', label: 'Punya consent & kontak valid', count: consented.length, note: `−${donors.length - consented.length} tanpa consent / opt-out` });

  let pool = consented.filter(d => !inp.wilayah || d.provinsi === inp.wilayah);
  if (inp.wilayah) funnel.push({ key: 'wilayah', label: `Wilayah: ${inp.wilayah}`, count: pool.length });

  let inCycle = 0, recentDon = 0, recentMsg = 0;
  const eligible = pool.filter(d => {
    const c = cycles.get(d.id);
    if (inp.excludeInCycle && c && (c.status === 'masa_toleransi' || c.status === 'terlewat')) { inCycle++; return false; }
    if (d.terakhir && daysBetween(asOf, d.terakhir) < inp.excludeRecentDonationDays) { recentDon++; return false; }
    if (d.pesanTerakhir && daysBetween(asOf, d.pesanTerakhir) < inp.messageGapDays) { recentMsg++; return false; }
    return true;
  });
  funnel.push({ key: 'eligible', label: 'Lolos aturan eksklusi', count: eligible.length,
    note: `−${inCycle} sedang di Otomasi Siklus · −${recentDon} donasi < ${inp.excludeRecentDonationDays} hari · −${recentMsg} pesan < ${inp.messageGapDays} hari` });

  const scored: AudienceRow[] = eligible.map(d => {
    const kecocokan = Math.min(1, 0.5 + 0.5 * Math.min(1, d.aff[fi] / 40) + (inp.wilayah && d.provinsi === inp.wilayah ? 0.1 : 0));
    const skor = d.s[fi];
    const final = Math.round(skor * Math.min(1, kecocokan));
    const channel = d.ch === 'WhatsApp' && d.wa ? 'WhatsApp' : d.em ? 'Email' : 'WhatsApp';
    const avg = d.trx ? d.total / d.trx : 50_000;
    const alasan = d.aff[fi] >= 40 ? `Sering berdonasi ${inp.fund}` : d.s[fi] >= 85 ? 'Skor probabilitas tinggi' : 'Donatur aktif';
    return { donor: d, prob: d.p[fi] / 1000, skor, kecocokan, final, channel, saran: round(avg * FUND_AMOUNT_FACTOR[inp.fund], 10_000), alasan };
  });
  const histogram = Array(10).fill(0) as number[];
  scored.forEach(r => histogram[Math.min(9, Math.floor(r.final / 10))]++);

  const rows = scored.filter(r => r.final >= inp.threshold).sort((a, b) => b.final - a.final);
  funnel.push({ key: 'final', label: `Audiens final (skor akhir ≥ ${inp.threshold})`, count: rows.length });

  const estDonatur = rows.reduce((a, r) => a + r.prob, 0);
  const estDana = rows.reduce((a, r) => a + r.prob * r.saran, 0);
  const wa = rows.filter(r => r.channel === 'WhatsApp').length;
  return { funnel, rows, histogram, estDonatur, estDana, channelSplit: { wa, email: rows.length - wa } };
}
