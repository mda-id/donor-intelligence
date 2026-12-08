export const FUNDS = ['Infak', 'Zakat Maal', 'Zakat Fitrah', 'Wakaf', 'Kurban', 'Donasi Bencana'] as const;
export type Fund = (typeof FUNDS)[number];
export type Segment = 'Rutin' | 'Zakat Tahunan' | 'Insidental' | 'Baru' | 'At-risk' | 'Dormant';
export const SEGMENTS: Segment[] = ['Rutin', 'Zakat Tahunan', 'Insidental', 'Baru', 'At-risk', 'Dormant'];

export interface Donor {
  id: string; nama: string; kota: string; provinsi: string; bergabung: string; sumber: string;
  hp: string; email: string; wa: 0 | 1; em: 0 | 1; opt: 0 | 1;
  trx: number; total: number; terakhir: string | null;
  ch: 'WhatsApp' | 'Email'; jam: number; pesanTerakhir: string | null; seg: Segment;
  /** probabilitas donasi 14 hari (per mil) & skor persentil 0–100, urutan = FUNDS */
  p: number[]; s: number[]; aff: number[];
  hist: number[]; recent: [string, string, number][];
}
export interface Campaign {
  id: string; nama: string; dana: Fund; tema: string; wilayah: string; mulai: string; selesai: string;
  target: number; status: 'selesai' | 'direncanakan'; pesan: number; baca: number | null; konversi: number | null; terkumpul: number;
}
export interface MonthlyPoint { bulan: string; organik: number; campaign: number; siklus: number }
export interface SplitMetrics { auc: number; pr_auc: number; brier: number; lift10: number; base_rate: number; n: number; gain: number[] }
export interface ModelInfo {
  logreg: { valid: SplitMetrics; test: SplitMetrics };
  gbm: { valid: SplitMetrics; test: SplitMetrics };
  importance: { feature: string; value: number }[];
  split: { train: number; valid: number; test: number };
}
export interface Meta { asOf: string; funds: string[]; donatur: number; transaksi: number; pesan: number }
export interface DataBundle {
  meta: Meta; donors: Donor[]; infakDates: Record<string, string[]>;
  campaigns: Campaign[]; monthly: MonthlyPoint[]; model: ModelInfo;
}
