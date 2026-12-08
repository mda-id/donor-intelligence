import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../data/DataProvider';
import { Card, Chip, Kpi, PageHeader, Pager, Td, Th, usePaged } from '../components/ui';
import { BarChart } from '../components/charts';
import { SEGMENTS, type Segment } from '../data/types';
import { SEGMENT_INFO, segmentStats } from '../lib/segments';
import { num, pct, rupiah, rupiahShort } from '../lib/format';

export default function Segmen() {
  const { bundle } = useData();
  const stats = segmentStats(bundle.donors, SEGMENTS);
  const [sel, setSel] = useState<Segment>('Rutin');
  const members = bundle.donors.filter(d => d.seg === sel).sort((a, b) => b.total - a.total);
  const [pg, setPage] = usePaged(members, sel);
  const top = [...stats].sort((a, b) => b.total - a.total)[0];
  return (
    <>
      <PageHeader crumb="Pemasaran" title="Segmen" subtitle="Kelompok donatur berdasarkan perilaku, beserta tindakan yang disarankan." />
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Total donatur" value={num(bundle.donors.length)} />
        <Kpi label="Jumlah segmen" value={String(SEGMENTS.length)} />
        <Kpi label="Penyumbang terbesar" value={top.seg} note={rupiahShort(top.total)} />
        <Kpi label="Bisa dijangkau" value={num(stats.reduce((a, s) => a + s.reachable, 0))} note="Ada consent & kontak" tone="good" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Ukuran segmen" className="lg:col-span-1"><BarChart data={stats.map(s => ({ label: s.seg.split(' ')[0], value: s.n }))} height={190} /></Card>
        <Card pad={false} title="Ringkasan per segmen" className="lg:col-span-2"><div className="overflow-x-auto"><table className="w-full text-[13px]">
          <thead><tr><Th>Segmen</Th><Th>Donatur</Th><Th>Porsi</Th><Th>Rata-rata/donatur</Th><Th>Rata-rata transaksi</Th></tr></thead>
          <tbody>{stats.map(s => (
            <tr key={s.seg} onClick={() => setSel(s.seg)} className={`cursor-pointer hover:bg-slate-50 ${sel === s.seg ? 'bg-brand-50/60' : ''}`}>
              <Td className="font-semibold">{s.seg}</Td><Td className="num">{num(s.n)}</Td><Td className="num">{pct(s.share, 0)}</Td><Td className="num">{rupiah(s.avgPerDonor)}</Td><Td className="num">{s.avgTrx.toFixed(1)}×</Td></tr>))}</tbody>
        </table></div></Card>
      </div>
      <Card className="mt-4" title={`Segmen ${sel}`} subtitle={SEGMENT_INFO[sel].desc} right={<Chip tone="orange">{num(stats.find(s => s.seg === sel)!.n)} donatur</Chip>}>
        <p className="mb-3 rounded-lg bg-slate-50 p-3 text-[13px]"><b>Tindakan disarankan:</b> {SEGMENT_INFO[sel].aksi}</p>
        <div className="overflow-x-auto"><table className="w-full text-[13px]"><thead><tr><Th>Donatur</Th><Th>Kota</Th><Th>Total donasi</Th><Th>Transaksi</Th></tr></thead>
          <tbody>{pg.items.map(d => <tr key={d.id}><Td><Link className="font-semibold text-brand-600" to={`/donatur/${d.id}`}>{d.nama}</Link></Td><Td>{d.kota}</Td><Td className="num">{rupiah(d.total)}</Td><Td className="num">{d.trx}</Td></tr>)}</tbody></table></div>
        <div className="-mx-5 -mb-5 mt-3"><Pager paged={pg} onPage={setPage} /></div>
      </Card>
    </>
  );
}
