/**
 * Bentuk data Otomasi Reminder Zakat — dipetakan dari tabel BigQuery `data-gold-rz.projects`:
 *   data_remender_antrian → QueueRow   (daftar kirim hari ini; nama & HP sudah disamarkan di SQL)
 *   data_remender         → ReminderRecord (semua data per donatur per periode, bahan analisis)
 *   laporan_remender      → ReportRow  (hasil pengiriman, sudah diagregasi; tanpa data pribadi)
 */
export type ReminderStatus = 'menunggu' | 'perlu diingatkan' | 'sudah bayar' | 'kedaluwarsa' | 'kontrol' | 'wa tidak valid';
export const REMINDER_STATUSES: ReminderStatus[] = ['menunggu', 'perlu diingatkan', 'sudah bayar', 'kedaluwarsa', 'kontrol', 'wa tidak valid'];
export type ReminderGroup = 'kirim' | 'kontrol';

export interface ReminderRecord {
  periode: string; id: string; streak: number; pola: string;
  tglPrediksi: string | null; tglKirim: string | null; batasKirim: string | null; tglAcuan: string | null;
  waValid: boolean; grup: ReminderGroup | string; tglBayar: string | null; status: ReminderStatus | string;
}
export interface QueueRow {
  tglAntrian: string; periode: string; id: string; nama: string; hp: string;
  tglPrediksi: string | null; tglKirim: string | null; batasKirim: string | null;
}
export interface ReportRow {
  periode: string; grup: ReminderGroup | string; final: boolean; hariKe: number | null;
  n: number; bayarZp: number; adaTrx: number; nominalZp: number; tanpaWaktuKirim: number; tanpaSumber: number;
}
export interface Envelope<T> { asOf: string; rows: T[] }
export interface ReminderBundle {
  live: boolean;
  /** alasan memakai data contoh, bila live = false */
  note?: string;
  asOf: string; records: ReminderRecord[]; queue: QueueRow[]; report: ReportRow[];
}
