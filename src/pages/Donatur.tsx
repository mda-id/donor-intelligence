import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useData } from '../data/DataProvider';
import { Card, Chip, Kpi, PageHeader, Pager, ScoreBar, Td, Th, usePaged } from '../components/ui';
import { BarChart } from '../components/charts';
import { FUNDS } from '../data/types';
import { STATUS_LABEL } from '../lib/cycle';
import { idDate, monthShort, num, rupiah } from '../lib/format';

export default function Donatur() {
  const { id } = useParams();
  const { bundle, cycles } = useData();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const list = useMemo(() => bundle.donors.filter(d => !q || d.nama.toLowerCase().includes(q.toLowerCase()) || d.id.toLowerCase().includes(q.toLowerCase())), [bundle, q]);
  const [pg, setPage] = usePaged(list, q);
  const d = id ? bundle.donors.find(x => x.id === id) : undefined;

  if (!d) return (
    <>
      <PageHeader crumb="Donatur" title="Donatur 360" subtitle="Cari donatur untuk melihat profil, siklus, dan skor probabilitas." />
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Cari nama atau ID…" className="mb-4 w-full max-w-sm rounded-xl border border-line bg-white px-4 py-2.5 text-sm" />
      <Card pad={false}><div className="overflow-x-auto"><table className="w-full text-[13px]"><thead><tr><Th>ID</Th><Th>Nama</Th><Th>Kota</Th><Th>Segmen</Th><Th>Total donasi</Th></tr></thead>
        <tbody>{pg.items.map(x => <tr key={x.id} className="cursor-pointer hover:bg-slate-50" onClick={() => nav(`/donatur/${x.id}`)}><Td>{x.id}</Td><Td className="font-semibold">{x.nama}</Td><Td>{x.kota}</Td><Td><Chip tone="orange">{x.seg}</Chip></Td><Td className="num">{rupiah(x.total)}</Td></tr>)}</tbody></table></div><Pager paged={pg} onPage={setPage} /></Card>
    </>
  );
  const c = cycles.get(d.id);
  const asOfMonth = Number(bundle.meta.asOf.slice(5, 7)) - 1;
  const hist = d.hist.map((v, i) => ({ label: monthShort((asOfMonth - 11 + i + 12) % 12), value: v }));
  return (
    <>
      <PageHeader crumb="Donatur" title={d.nama} subtitle={`${d.id} · ${d.kota}, ${d.provinsi} · bergabung ${idDate(d.bergabung)} · ${d.sumber}`} actions={<Chip tone="orange">{d.seg}</Chip>} />
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Total donasi" value={rupiah(d.total)} note={`${num(d.trx)} transaksi`} />
        <Kpi label="Donasi terakhir" value={idDate(d.terakhir)} />
        <Kpi label="Kanal & jam favorit" value={`${d.ch} · ${d.jam}:00`} />
        <Kpi label="Consent" value={d.opt ? 'Opt-out' : 'Ada'} note={`WA ${d.wa ? '✓' : '✗'} · Email ${d.em ? '✓' : '✗'}`} tone={d.opt ? 'bad' : 'good'} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Siklus donasi" subtitle="Infak rutin">
          {c ? <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Status</dt><dd><Chip tone="orange">{STATUS_LABEL[c.status]}</Chip></dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Interval perkiraan</dt><dd className="num">{c.expectedInterval} hari ± {c.tolerance}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Jatuh tempo</dt><dd>{idDate(c.dueDate)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Batas toleransi</dt><dd>{idDate(c.thresholdDate)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Keteraturan</dt><dd className="num">{Math.round(c.regularity * 100)}%</dd></div>
            <p className="rounded-lg bg-slate-50 p-2.5 text-[12.5px] text-slate-600">{c.nextAction}</p>
          </dl> : <p className="text-sm text-slate-500">Belum cukup riwayat infak untuk membentuk siklus.</p>}
        </Card>
        <Card title="Skor probabilitas per jenis dana" subtitle="Persentil 0–100">
          <div className="space-y-2.5">{FUNDS.map((f, i) => <div key={f} className="flex items-center justify-between text-sm"><span>{f}</span><ScoreBar value={d.s[i]} /></div>)}</div>
        </Card>
        <Card title="Donasi 12 bulan terakhir"><BarChart data={hist} height={160} fmt={n => (n ? String(n) : '')} /></Card>
      </div>
      <Card pad={false} title="Riwayat terbaru" className="mt-4"><div className="overflow-x-auto"><table className="w-full text-[13px]"><thead><tr><Th>Tanggal</Th><Th>Jenis dana</Th><Th>Nominal</Th></tr></thead>
        <tbody>{d.recent.map(([t, f, n], i) => <tr key={i}><Td>{idDate(t)}</Td><Td>{f}</Td><Td className="num">{rupiah(n)}</Td></tr>)}</tbody></table></div></Card>
    </>
  );
}
