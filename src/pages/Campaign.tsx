import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../data/DataProvider';
import { Button, Card, Chip, Kpi, Note, PageHeader, Pager, ScoreBar, Tabs, Td, Th, usePaged } from '../components/ui';
import { BarChart, Funnel } from '../components/charts';
import { setPause } from '../lib/automation';
import { generateAudience } from '../lib/audience';
import { FUNDS, type Fund } from '../data/types';
import { idDateShort, num, pct, rupiah, rupiahShort } from '../lib/format';

export default function Campaign() {
  const { bundle, cycles, automation, setAutomation } = useData();
  const [tab, setTab] = useState<'daftar' | 'baru'>('daftar');
  const [fund, setFund] = useState<Fund>('Zakat Maal');
  const [threshold, setThreshold] = useState(70);
  const [wilayah, setWilayah] = useState('');
  const [excludeInCycle, setExcl] = useState(true);
  const [recent, setRecent] = useState(30);
  const [gap, setGap] = useState(7);
  const provinces = useMemo(() => [...new Set(bundle.donors.map(d => d.provinsi))].sort(), [bundle]);
  const aud = useMemo(() => generateAudience(bundle.donors, cycles, { fund, threshold, wilayah, excludeInCycle, excludeRecentDonationDays: recent, messageGapDays: gap }, bundle.meta.asOf),
    [bundle, cycles, fund, threshold, wilayah, excludeInCycle, recent, gap]);
  const [pg, setPage] = usePaged(aud.rows, `${fund}|${threshold}|${wilayah}|${excludeInCycle}|${recent}|${gap}`);
  const sel = 'rounded-lg border border-line bg-white px-3 py-2 text-sm';
  return (
    <>
      <PageHeader crumb="Pemasaran" title="Campaign" subtitle="Audiens dibuat otomatis dari kecocokan campaign × probabilitas donasi — bukan blast." />
      <Tabs value={tab} onChange={setTab} items={[{ id: 'daftar', label: 'Daftar campaign' }, { id: 'baru', label: 'Buat campaign & audiens' }]} />
      {tab === 'daftar' ? (
        <Card pad={false}><div className="overflow-x-auto"><table className="w-full text-[13px]">
          <thead><tr><Th>Campaign</Th><Th>Dana</Th><Th>Periode</Th><Th>Pesan</Th><Th>Dibaca</Th><Th>Konversi</Th><Th>Terkumpul</Th><Th>Status</Th></tr></thead>
          <tbody>{bundle.campaigns.map(c => (
            <tr key={c.id} className="hover:bg-slate-50"><Td className="font-semibold">{c.nama}</Td><Td>{c.dana}</Td><Td>{idDateShort(c.mulai)} – {idDateShort(c.selesai)}</Td>
              <Td className="num">{num(c.pesan)}</Td><Td className="num">{c.baca == null ? '–' : pct(c.baca)}</Td><Td className="num">{c.konversi == null ? '–' : pct(c.konversi)}</Td>
              <Td className="num">{rupiahShort(c.terkumpul)}</Td><Td><Chip tone={c.status === 'selesai' ? 'green' : 'blue'}>{c.status}</Chip></Td></tr>))}</tbody>
        </table></div></Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card title="Pengaturan audiens" className="lg:col-span-1">
            <div className="space-y-3.5 text-sm">
              <label className="block"><span className="mb-1 block text-slate-500">Jenis dana</span>
                <select className={sel + ' w-full'} value={fund} onChange={e => setFund(e.target.value as Fund)}>{FUNDS.map(f => <option key={f}>{f}</option>)}</select></label>
              <label className="block"><span className="mb-1 block text-slate-500">Wilayah</span>
                <select className={sel + ' w-full'} value={wilayah} onChange={e => setWilayah(e.target.value)}><option value="">Semua wilayah</option>{provinces.map(p => <option key={p}>{p}</option>)}</select></label>
              <label className="block"><span className="mb-1 block text-slate-500">Ambang skor akhir: <b className="text-ink">{threshold}</b></span>
                <input type="range" min={0} max={100} value={threshold} onChange={e => setThreshold(+e.target.value)} className="w-full accent-brand-500" /></label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={excludeInCycle} onChange={e => setExcl(e.target.checked)} className="accent-brand-500" />Kecualikan yang sedang di Otomasi Siklus</label>
              <label className="block"><span className="mb-1 block text-slate-500">Lewati yang berdonasi &lt; {recent} hari</span><input type="range" min={0} max={90} value={recent} onChange={e => setRecent(+e.target.value)} className="w-full accent-brand-500" /></label>
              <label className="block"><span className="mb-1 block text-slate-500">Jeda antar pesan ≥ {gap} hari</span><input type="range" min={0} max={30} value={gap} onChange={e => setGap(+e.target.value)} className="w-full accent-brand-500" /></label>
              <Button disabled className="w-full">Jadwalkan pengiriman (belum terhubung)</Button>
              <Button variant="ghost" className="w-full" onClick={() => setAutomation(setPause(automation, 'campaignPaused', !automation.campaignPaused, 'Campaign dijeda'))}>{automation.campaignPaused ? 'Lanjutkan pengiriman campaign' : 'Jeda semua pengiriman campaign'}</Button>
            </div>
          </Card>
          <div className="min-w-0 space-y-4 lg:col-span-2">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Kpi label="Audiens final" value={num(aud.rows.length)} />
              <Kpi label="Perkiraan donatur" value={num(aud.estDonatur)} note="Σ probabilitas 14 hari" tone="good" />
              <Kpi label="Perkiraan dana" value={rupiahShort(aud.estDana)} />
              <Kpi label="WA / Email" value={`${num(aud.channelSplit.wa)} / ${num(aud.channelSplit.email)}`} />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Card title="Corong audiens"><Funnel steps={aud.funnel} /></Card>
              <Card title="Sebaran skor akhir" subtitle="Per rentang 10 poin"><BarChart data={aud.histogram.map((v, i) => ({ label: String(i * 10), value: v }))} /></Card>
            </div>
            <Note>Skor akhir = skor persentil donatur untuk jenis dana × kecocokan campaign (0,5–1,0). Probabilitas berasal dari model contoh, bukan data nyata.</Note>
            <Card pad={false} title="Daftar audiens" subtitle="Diurutkan dari skor akhir tertinggi"><div className="overflow-x-auto"><table className="w-full text-[13px]">
              <thead><tr><Th>Donatur</Th><Th>Skor akhir</Th><Th>Prob.</Th><Th>Kanal</Th><Th>Saran nominal</Th><Th>Alasan</Th></tr></thead>
              <tbody>{pg.items.map(r => (
                <tr key={r.donor.id} className="hover:bg-slate-50"><Td><Link className="font-semibold text-brand-600" to={`/donatur/${r.donor.id}`}>{r.donor.nama}</Link></Td>
                  <Td><ScoreBar value={r.final} /></Td><Td className="num">{pct(r.prob, 0)}</Td><Td>{r.channel}</Td><Td className="num">{rupiah(r.saran)}</Td><Td className="text-slate-600">{r.alasan}</Td></tr>))}</tbody>
            </table></div><Pager paged={pg} onPage={setPage} /></Card>
          </div>
        </div>
      )}
    </>
  );
}
