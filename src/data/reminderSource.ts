import type { Envelope, QueueRow, ReminderBundle, ReminderRecord, ReportRow } from './reminder-types';

async function get<T>(name: string): Promise<Envelope<T>> {
  const r = await fetch(`/api/reminder/${name}`, { headers: { accept: 'application/json' } });
  if (!r.ok) {
    let msg = ''; try { msg = ((await r.json()) as { error?: string }).error ?? ''; } catch { /* bukan JSON */ }
    throw new Error(msg || `HTTP ${r.status}`);
  }
  const ct = r.headers.get('content-type') ?? '';
  if (!ct.includes('json')) throw new Error('API belum tersedia');
  return (await r.json()) as Envelope<T>;
}

export async function loadLive(): Promise<ReminderBundle> {
  const [records, queue, report] = await Promise.all([get<ReminderRecord>('records'), get<QueueRow>('queue'), get<ReportRow>('report')]);
  return { live: true, asOf: records.asOf, records: records.rows, queue: queue.rows, report: report.rows };
}

/** Mencoba data BigQuery lewat API; bila belum aktif/ditolak, jatuh ke data contoh dan menyebut alasannya. */
export async function loadReminder(): Promise<ReminderBundle> {
  try { return await loadLive(); }
  catch (e) {
    const { sampleBundle } = await import('./reminderSample');
    return { ...sampleBundle(), note: e instanceof Error ? e.message : 'API tidak tersedia' };
  }
}
