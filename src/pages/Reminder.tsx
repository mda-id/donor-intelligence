import { useEffect, useMemo, useState } from 'react';
import { loadReminder } from '../data/reminderSource';
import { REMINDER_STATUSES, type ReminderBundle } from '../data/reminder-types';
import { useData } from '../data/DataProvider';
import { Card, Chip, Kpi, Note, PageHeader, Pager, Tabs, Td, Th, usePaged, type Tone } from '../components/ui';
import { dataQuality, idPct, queueSummary, reportByGroup, statusSummary, uplift, VERDICT_TEXT } from '../lib/reminder';
import { idDateShort, num, rupiahShort } from '../lib/format';

const TONE: Record<string, Tone> = { menunggu: 'blue', 'perlu diingatkan': 'orange', 'sudah bayar': 'green', kedaluwarsa: 'slate', kontrol: 'slate', 'wa tidak valid': 'red' };
const d = (s: string | null) => (s ? idDateShort(s) : '–');

export default function Reminder() {
  const { automation } = useData();
  const [b, setB] = useState<ReminderBundle | null>(null);
  const [tab, setTab] = useState<'antrean' | 'data' | 'hasil'>('antrean');
  const [periode, setPeriode] = useState('');
  const [status, setStatus] = useState('');
  const [grup, setGrup] = useState('');
  useEffect(() => { loadReminder().then(x => { setB(x); setPeriode(x.records[0]?.periode ?? ''); }); }, []);

  const periodes = useMemo(() => [...new Set((b?.records ?? []).map(r => r.periode))].sort().reverse(), [b]);
  const rows = useMemo(() => (b?.records ?? []).filter(r => (!periode || r.periode === periode) && (!status || r.status === status) && (!grup || r.grup === grup)), [b, periode, status, grup]);
  const [qpg, qpc] = usePaged(b?.queue ?? [], b);
  const [dpg, dpc] = usePaged(rows, `${periode}|${status}|${grup}`);
  if (!b) return <div className="text-slate-500">Memuat data reminder…</div>;

  const paused = automation.siklusPaused;
  const fs = statusSummary(b.records, periode || undefined);
  const qs = queueSummary(b.queue, b.asOf);
  const rg = reportByGroup(b.report, periode || undefined);
  const up = uplift(rg.kirim, rg.kontrol);
  const quality = dataQuality(b.report, b.records);
  const sel = 'rounded-lg border border-line bg-white px-3 py-2 text-sm';

  return (
    <>
      <PageHeader crumb="Otomasi" title="Reminder Zakat" subtitle="Pengingat bulanan untuk donatur zakat: dikirim setelah tanggal prediksi + toleransi, hanya jika belum membayar." />
      <div className="mb-4">
        {b.live
          ? <Note tone="green"><b>Terhubung ke BigQuery</b> (data-gold-rz · projects). Nama dan nomor HP disamarkan sebelum meninggalkan BigQuery. Per {idDateShort(b.asOf)}.</Note>
          : <Note tone="blue"><b>Menampilkan data contoh</b> — BigQuery belum aktif di sini{b.note ? ` (${b.note})` : ''}. Lihat docs/bigquery.md untuk mengaktifkannya.</Note>}
      </div>
      {paused && <div className="mb-4"><Note>Pengiriman sedang <b>DIJEDA</b>: antrean di bawah tidak dikirim sampai dilanjutkan di halaman Zakat & Infak.</Note></div>}
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Kpi label="Antrean" value={num(qs.total)} note={`${num(qs.today)} dikirim hari ini`} />
        <Kpi label="Perlu diingatkan" value={num(fs.perluDiingatkan)} note={`${num(fs.menunggu)} menunggu`} />
        <Kpi label="Sudah bayar" value={num(fs.sudahBayar)} note={idPct(fs.konversi) + ' dari seluruh donatur'} tone="good" />
        <Kpi label="Kedaluwarsa" value={num(fs.kedaluwarsa)} note="Lewat batas kirim" />
        <Kpi label="WA tidak valid" value={num(fs.waTidakValid)} note="Tidak dikirimi" tone={fs.waTidakValid ? 'bad' : 'slate'} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs value={tab} onChange={setTab} items={[{ id: 'antrean', label: 'Antrean kirim' }, { id: 'data', label: 'Semua data' }, { id: 'hasil', label: 'Hasil pengiriman' }]} />
        <label className="mb-4 flex items-center gap-2 text-sm text-slate-500">Periode
          <select className={sel} value={periode} onChange={e => setPeriode(e.target.value)}><option value="">Semua</option>{periodes.map(p => <option key={p} value={p}>{idDateShort(p)}</option>)}</select></label>
      </div>

      {tab === 'antrean' && (
        <Card pad={false} title="Antrean kirim" subtitle={`Antrean per ${qs.latest ? idDateShort(qs.latest) : '–'} · ${num(qs.late)} melewati batas kirim`}>
          <div className="overflow-x-auto"><table className="w-full text-[13px]">
            <thead><tr><Th>Donatur</Th><Th>HP</Th><Th>Periode</Th><Th>Prediksi bayar</Th><Th>Tgl kirim</Th><Th>Batas kirim</Th><Th>Status</Th></tr></thead>
            <tbody>{qpg.items.map(q => (
              <tr key={q.id + q.tglKirim} className="hover:bg-slate-50"><Td className="font-semibold">{q.nama}</Td><Td className="num text-slate-600">{q.hp}</Td><Td>{d(q.periode)}</Td><Td>{d(q.tglPrediksi)}</Td><Td>{d(q.tglKirim)}</Td><Td>{d(q.batasKirim)}</Td>
                <Td>{paused ? <Chip tone="amber">Ditahan</Chip> : q.tglKirim && q.tglKirim <= b.asOf ? <Chip tone="orange">Kirim sekarang</Chip> : <Chip tone="blue">Terjadwal</Chip>}</Td></tr>))}</tbody>
          </table></div><Pager paged={qpg} {...qpc} />
        </Card>
      )}

      {tab === 'data' && (
        <Card pad={false} title="Semua data reminder" subtitle="Bahan analisis per donatur per periode (tanpa nama & HP)"
          right={<div className="flex gap-2"><select aria-label="Status" className={sel} value={status} onChange={e => setStatus(e.target.value)}><option value="">Semua status</option>{REMINDER_STATUSES.map(s => <option key={s}>{s}</option>)}</select>
            <select aria-label="Grup" className={sel} value={grup} onChange={e => setGrup(e.target.value)}><option value="">Semua grup</option><option>kirim</option><option>kontrol</option></select></div>}>
          <div className="overflow-x-auto"><table className="w-full text-[13px]">
            <thead><tr><Th>ID</Th><Th>Periode</Th><Th>Pola</Th><Th>Streak</Th><Th>Prediksi</Th><Th>Kirim</Th><Th>Batas</Th><Th>Grup</Th><Th>Bayar</Th><Th>Status</Th></tr></thead>
            <tbody>{dpg.items.map(r => (
              <tr key={r.periode + r.id} className="hover:bg-slate-50"><Td>{r.id}</Td><Td>{d(r.periode)}</Td><Td>{r.pola}</Td><Td className="num">{r.streak}</Td><Td>{d(r.tglPrediksi)}</Td><Td>{d(r.tglKirim)}</Td><Td>{d(r.batasKirim)}</Td><Td>{r.grup}</Td><Td>{d(r.tglBayar)}</Td>
                <Td><Chip tone={TONE[r.status] ?? 'slate'}>{r.status}</Chip></Td></tr>))}</tbody>
          </table></div><Pager paged={dpg} {...dpc} />
        </Card>
      )}

      {tab === 'hasil' && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card title="Kirim vs kontrol" subtitle="Yang diingatkan lalu membayar zakat" className="lg:col-span-2">
            <div className="mb-4 grid grid-cols-2 gap-4">
              {(['kirim', 'kontrol'] as const).map(g => (
                <div key={g} className="rounded-xl border border-line p-4"><div className="text-[12.5px] text-slate-500">Grup {g}</div>
                  <div className="num mt-1 text-2xl font-bold">{idPct(rg[g].rate)}</div><div className="num text-xs text-slate-500">{num(rg[g].bayar)} bayar dari {num(rg[g].n)}</div></div>))}
            </div>
            <Note tone={up.verdict === 'meningkat' ? 'green' : 'orange'}><b>{VERDICT_TEXT[up.verdict]}</b>{up.verdict !== 'data-kurang' && <> Selisih {idPct(up.diff)} (rentang 95%: {idPct(up.lo)} s.d. {idPct(up.hi)}).</>}</Note>
            <p className="mt-3 text-[12.5px] text-slate-500">Nominal zakat dari yang membayar: {rupiahShort(b.report.filter(r => !periode || r.periode === periode).reduce((a, r) => a + r.nominalZp, 0))}. Grup kontrol sengaja tidak dikirimi pengingat untuk mengukur dampak sebenarnya.</p>
          </Card>
          <Card title="Catatan kualitas data">{quality.length ? <ul className="space-y-3 text-[13px]">{quality.map(q => <li key={q.label}><Chip tone={q.level === 'warn' ? 'amber' : 'blue'}>{q.label}</Chip><p className="mt-1 text-slate-600">{q.detail}</p></li>)}</ul> : <p className="text-sm text-slate-500">Tidak ada catatan.</p>}</Card>
        </div>
      )}
    </>
  );
}
