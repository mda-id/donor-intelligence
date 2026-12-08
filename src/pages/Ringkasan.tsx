import { useData } from '../data/DataProvider';
import { Card, Kpi, PageHeader } from '../components/ui';
import { StackedBars } from '../components/charts';
import { monthShort, num, pct, rupiahShort } from '../lib/format';
import { SEGMENTS } from '../data/types';

export default function Ringkasan() {
  const { bundle, cycles } = useData();
  const { donors, monthly, campaigns } = bundle;
  const done = campaigns.filter(c => c.status === 'selesai');
  const avgConv = done.length ? done.reduce((a, c) => a + (c.konversi ?? 0), 0) / done.length : 0;
  const due = [...cycles.values()].filter(c => c.status === 'terlewat').length;
  const raised = done.reduce((a, c) => a + c.terkumpul, 0);
  const segCount = SEGMENTS.map(s => ({ s, n: donors.filter(d => d.seg === s).length }));
  const chart = monthly.map(m => ({ label: monthShort(Number(m.bulan.slice(5)) - 1), organik: m.organik, campaign: m.campaign, siklus: m.siklus }));
  return (
    <>
      <PageHeader crumb="Beranda" title="Ringkasan" subtitle="Gambaran donatur, otomasi siklus, dan performa campaign (data contoh)." />
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Donatur aktif" value={num(donors.length)} note={`${num(bundle.meta.transaksi)} transaksi`} />
        <Kpi label="Perlu pengingat siklus" value={num(due)} note="Terlewat melewati toleransi" tone="bad" />
        <Kpi label="Rata-rata konversi campaign" value={pct(avgConv)} note={`${done.length} campaign selesai`} tone="good" />
        <Kpi label="Dana terkumpul (campaign)" value={rupiahShort(raised)} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Donasi per sumber" subtitle="Organik vs campaign vs pengingat siklus" className="lg:col-span-2">
          <StackedBars data={chart} keys={['organik', 'campaign', 'siklus']} colors={['#cbd5e1', '#f25a05', '#1e3a5f']} />
        </Card>
        <Card title="Segmen donatur">
          <ul className="space-y-2.5">{segCount.map(x => (
            <li key={x.s} className="flex justify-between text-sm"><span>{x.s}</span><span className="num font-semibold">{num(x.n)}</span></li>))}</ul>
        </Card>
      </div>
    </>
  );
}
