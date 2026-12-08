import { useData } from '../data/DataProvider';
import { Card, Chip, Kpi, Note, PageHeader } from '../components/ui';
import { complianceStats, SEND_WINDOW } from '../lib/segments';
import { num, pct } from '../lib/format';

export default function Kepatuhan() {
  const { bundle } = useData();
  const n = bundle.donors.length;
  const { automation } = useData();
  const s = complianceStats(bundle.donors, bundle.meta.asOf, 7);
  const RULES = [
    { t: 'Consent wajib', d: 'Hanya donatur dengan izin dan kontak valid yang menerima pesan.', v: `${num(s.optOut)} opt-out dikecualikan` },
    { t: 'Maksimal 1 pesan / 7 hari', d: 'Campaign dan pengingat siklus berbagi satu batas frekuensi.', v: `${num(s.recentMsg)} donatur sedang dalam jeda` },
    { t: `Jam kirim ${String(SEND_WINDOW.from).padStart(2, '0')}.00–${SEND_WINDOW.to}.00`, d: 'Pesan dijadwalkan ulang ke dalam jam kirim, meski jam favorit donatur di luar rentang.', v: `${num(s.outsideWindow)} donatur jam favoritnya di luar rentang` },
    { t: 'Saklar jeda pengiriman', d: 'Menghentikan seluruh pengiriman otomatis sementara (mis. saat model diperbaiki).', v: automation.siklusPaused || automation.campaignPaused ? 'Sedang dijeda' : 'Tidak dijeda' },
    { t: 'Jejak audit', d: 'Setiap pengiriman mencatat siapa, kapan, aturan, dan skor.', v: 'Aktif saat terhubung ke data nyata' },
    { t: 'Berhenti berlangganan', d: 'Balasan berhenti langsung menandai opt-out dan menghentikan seri pengingat.', v: 'Aktif saat terhubung ke WhatsApp/Email' },
  ];
  return (
    <>
      <PageHeader crumb="Sistem" title="Kepatuhan" subtitle="Pagar pengaman supaya pengiriman tetap sopan, sah, dan bisa diaudit." />
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Opt-out" value={num(s.optOut)} note={pct(s.optOut / n)} tone="bad" />
        <Kpi label="WA & Email" value={num(s.both)} />
        <Kpi label="Hanya WhatsApp" value={num(s.waOnly)} />
        <Kpi label="Hanya Email" value={num(s.emailOnly)} />
      </div>
      <Card title="Aturan pengiriman" subtitle="Berlaku untuk Otomasi Zakat & Infak maupun Campaign"><ul className="divide-y divide-line">
        {RULES.map(r => (
          <li key={r.t} className="flex flex-wrap items-center justify-between gap-2 py-3"><div><div className="text-sm font-semibold">{r.t}</div><div className="text-[12.5px] text-slate-500">{r.d}</div></div><Chip tone="orange">{r.v}</Chip></li>))}
      </ul></Card>
      <div className="mt-4"><Note>Data kontak dan consent di sini hanya contoh. Pada data nyata, status consent harus berasal dari sumber resmi dan diperiksa pada setiap pengiriman.</Note></div>
    </>
  );
}
