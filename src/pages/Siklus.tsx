import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../data/DataProvider';
import { Button, Card, Chip, Kpi, Note, PageHeader, Pager, Td, Th, usePaged, type Tone } from '../components/ui';
import { STATUS_LABEL, type CycleStatus } from '../lib/cycle';
import { effectiveAction, heldReminders, setPause } from '../lib/automation';
import { idDate, num } from '../lib/format';

const TONE: Record<CycleStatus, Tone> = { belum_jatuh_tempo: 'green', masa_toleransi: 'amber', terlewat: 'red', jeda: 'slate', di_luar_otomasi: 'slate' };
const ORDER: CycleStatus[] = ['terlewat', 'masa_toleransi', 'belum_jatuh_tempo', 'jeda', 'di_luar_otomasi'];

export default function Siklus() {
  const { bundle, cycles, automation, setAutomation } = useData();
  const [reason, setReason] = useState(automation.reason || 'Model sedang diperbaiki');
  const paused = automation.siklusPaused;
  const held = heldReminders(cycles.values());
  const [filter, setFilter] = useState<CycleStatus | 'all'>('all');
  const counts = useMemo(() => { const m: Record<string, number> = {}; cycles.forEach(c => { m[c.status] = (m[c.status] ?? 0) + 1; }); return m; }, [cycles]);
  const byId = useMemo(() => new Map(bundle.donors.map(d => [d.id, d])), [bundle]);
  const rows = useMemo(() => [...cycles.entries()].filter(([, c]) => filter === 'all' || c.status === filter)
    .sort((a, b) => ORDER.indexOf(a[1].status) - ORDER.indexOf(b[1].status) || a[1].daysOver - b[1].daysOver), [cycles, filter]);
  const [pg, setPage] = usePaged(rows, filter);
  return (
    <>
      <PageHeader crumb="Otomasi" title="Zakat & Infak" subtitle="Pengingat hanya dikirim setelah donatur melewati siklusnya sendiri. Sebelum itu: tidak ada notifikasi." />
      <div className={`mb-4 flex flex-wrap items-center gap-3 rounded-2xl border p-4 ${paused ? 'border-red-200 bg-red-50' : 'border-line bg-white'}`}>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold">{paused ? 'Pengiriman otomatis DIJEDA' : 'Pengiriman otomatis aktif'}</div>
          <div className="text-[12.5px] text-slate-600">{paused ? `${num(held)} pengingat tertahan dan tidak dikirim. Status siklus tetap dihitung.` : 'Jeda untuk menghentikan seluruh pengingat, misalnya saat model atau aturan sedang diperbaiki.'}</div>
        </div>
        {!paused && <input aria-label="Alasan jeda" value={reason} onChange={e => setReason(e.target.value)} className="w-full rounded-lg border border-line px-3 py-2 text-sm sm:w-64" />}
        <Button variant={paused ? 'primary' : 'ghost'} onClick={() => setAutomation(setPause(automation, 'siklusPaused', !paused, reason))}>{paused ? 'Lanjutkan pengiriman' : 'Jeda pengiriman'}</Button>
      </div>
      <div className="mb-4"><Note>Siklus dipelajari dari perilaku tiap donatur (rata-rata bergerak berbobot + toleransi dari variasi), bukan tanggal tetap, dan dihitung ulang setiap ada donasi baru.</Note></div>
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-5">
        {ORDER.map(s => <button key={s} onClick={() => setFilter(f => f === s ? 'all' : s)} className="text-left"><Kpi label={STATUS_LABEL[s]} value={num(counts[s] ?? 0)} note={filter === s ? 'Filter aktif' : undefined} /></button>)}
      </div>
      <Card pad={false} title={`Donatur (${filter === 'all' ? 'semua status' : STATUS_LABEL[filter]})`}>
        <div className="overflow-x-auto"><table className="w-full text-[13px]">
          <thead><tr><Th>Donatur</Th><Th>Donasi terakhir</Th><Th>Interval</Th><Th>Jatuh tempo</Th><Th>Batas (+toleransi)</Th><Th>Status</Th><Th>Aksi berikutnya</Th></tr></thead>
          <tbody>{pg.items.map(([id, c]) => (
            <tr key={id} className="hover:bg-slate-50">
              <Td><Link className="font-semibold text-brand-600" to={`/donatur/${id}`}>{byId.get(id)?.nama ?? id}</Link></Td>
              <Td>{idDate(c.lastDate)}</Td><Td className="num">{c.expectedInterval} hr ±{c.tolerance}</Td>
              <Td>{idDate(c.dueDate)}</Td><Td>{idDate(c.thresholdDate)}</Td>
              <Td><Chip tone={paused && c.status === 'terlewat' ? 'amber' : TONE[c.status]}>{paused && c.status === 'terlewat' ? 'Terlewat · ditahan' : STATUS_LABEL[c.status]}</Chip></Td><Td className="text-slate-600">{effectiveAction(c, paused)}</Td>
            </tr>))}</tbody>
        </table></div>
        <Pager paged={pg} onPage={setPage} />
      </Card>
    </>
  );
}
