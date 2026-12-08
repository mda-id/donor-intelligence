import type { QueueRow, ReminderRecord, ReportRow } from '../src/data/reminder-types';
import { runQuery, type BqEnv } from './bq';

const T = (name: string) => `\`data-gold-rz.projects.${name}\``;
const D = (c: string) => `CAST(${c} AS STRING)`;

/** data_remender — semua data per donatur per periode (tanpa nama/HP). */
export const SQL_RECORDS = `SELECT ${D('periode_zakat')} AS periode, id_donatur AS id, IFNULL(streak, 0) AS streak, IFNULL(pola_tanggal, '') AS pola,
  ${D('tgl_prediksi')} AS tglPrediksi, ${D('tgl_kirim')} AS tglKirim, ${D('batas_kirim')} AS batasKirim, ${D('tgl_acuan')} AS tglAcuan,
  IFNULL(wa_valid, FALSE) AS waValid, IFNULL(grup, '') AS grup, ${D('tgl_bayar')} AS tglBayar, IFNULL(status, '') AS status
FROM ${T('data_remender')} ORDER BY periode_zakat DESC, tgl_kirim, id_donatur`;

/** data_remender_antrian — daftar kirim; nama & HP disamarkan DI SQL sehingga data asli tidak pernah keluar dari BigQuery. */
export const SQL_QUEUE = `SELECT ${D('tgl_antrian')} AS tglAntrian, ${D('periode_zakat')} AS periode, id_donatur AS id,
  CONCAT(IFNULL(SPLIT(TRIM(nama_donatur), ' ')[SAFE_OFFSET(0)], ''), IF(ARRAY_LENGTH(SPLIT(TRIM(nama_donatur), ' ')) > 1, CONCAT(' ', SUBSTR(ARRAY_REVERSE(SPLIT(TRIM(nama_donatur), ' '))[SAFE_OFFSET(0)], 1, 1), '***'), '')) AS nama,
  IF(LENGTH(IFNULL(hp, '')) >= 8, CONCAT(SUBSTR(hp, 1, 4), '-****-', SUBSTR(hp, -3)), '****') AS hp,
  ${D('tgl_prediksi')} AS tglPrediksi, ${D('tgl_kirim')} AS tglKirim, ${D('batas_kirim')} AS batasKirim
FROM ${T('data_remender_antrian')} ORDER BY tgl_antrian DESC, tgl_kirim, id_donatur`;

/** laporan_remender — hasil pengiriman, hanya agregat. */
export const SQL_REPORT = `SELECT ${D('periode_zakat')} AS periode, IFNULL(grup, '') AS grup, IFNULL(final, FALSE) AS final, hari_ke AS hariKe,
  COUNT(*) AS n, COUNTIF(bayar_zp) AS bayarZp, COUNTIF(ada_transaksi_apa_pun) AS adaTrx,
  CAST(IFNULL(SUM(nominal_zp), 0) AS FLOAT64) AS nominalZp, COUNTIF(waktu_kirim IS NULL) AS tanpaWaktuKirim, COUNTIF(sumber_penghimpun IS NULL) AS tanpaSumber
FROM ${T('laporan_remender')} GROUP BY 1, 2, 3, 4 ORDER BY 1 DESC, 2, 3, 4`;

export const jakartaToday = (now = new Date()) => now.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });

type Run = <R>(sql: string) => Promise<R[]>;
export const makeRunner = (env: BqEnv, f?: typeof fetch): Run => <R,>(sql: string) => runQuery<R>(env, sql, f);

export const loaders = {
  records: (run: Run) => run<ReminderRecord>(SQL_RECORDS),
  queue: (run: Run) => run<QueueRow>(SQL_QUEUE),
  report: (run: Run) => run<ReportRow>(SQL_REPORT),
};
export type Dataset = keyof typeof loaders;
