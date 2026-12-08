import { useData } from '../data/DataProvider';
import { Card, Chip, Note, PageHeader, Td, Th, type Tone } from '../components/ui';

const SOURCES: { nama: string; tabel: string; fungsi: string; status: 'siap' | 'terbatas' | 'belum' }[] = [
  { nama: 'Transaksi donasi', tabel: 'data-gold-rz · tabel fakta transaksi', fungsi: 'Riwayat donasi → siklus & fitur model', status: 'siap' },
  { nama: 'Donatur', tabel: 'data-gold-rz · dimensi donatur', fungsi: 'Profil, wilayah, tanggal bergabung', status: 'terbatas' },
  { nama: 'Campaign', tabel: 'data-gold-rz · DIM_CAMPAIGN', fungsi: 'Tema/jenis dana campaign', status: 'terbatas' },
  { nama: 'Kontak & consent', tabel: 'belum teridentifikasi', fungsi: 'WA/email valid, izin menerima pesan', status: 'belum' },
  { nama: 'Log pesan (WA/Email)', tabel: 'belum ada', fungsi: 'Terkirim/dibaca/diklik → label & umpan balik model', status: 'belum' },
];
const TONE: Record<string, Tone> = { siap: 'green', terbatas: 'amber', belum: 'red' };
const LABEL = { siap: 'Siap dipetakan', terbatas: 'Perlu pembersihan', belum: 'Belum tersedia' };

const GAPS = [
  'Data kontak dan consent belum ada di gudang data.',
  'Belum ada log pesan, sehingga respons campaign belum bisa dipelajari model.',
  'DIM_CAMPAIGN sangat minimal; sekitar 52% transaksi tidak punya campaign.',
  'Ada donor placeholder dengan ±494 ribu transaksi yang harus dikeluarkan dari analisis.',
  'Nilai "nan" pada kolom penghimpunan perlu dibersihkan.',
];

export default function SumberData() {
  const { bundle, sourceName } = useData();
  return (
    <>
      <PageHeader crumb="Sistem" title="Sumber Data" subtitle="Aplikasi saat ini memakai data contoh. Halaman ini memetakan apa yang dibutuhkan saat dihubungkan ke data nyata." />
      <div className="mb-4"><Note tone="blue"><b>Sumber aktif:</b> {sourceName} — {bundle.donors.length.toLocaleString('id-ID')} donatur, {bundle.meta.transaksi.toLocaleString('id-ID')} transaksi, {bundle.meta.pesan.toLocaleString('id-ID')} pesan (semuanya simulasi). Belum terhubung ke BigQuery.</Note></div>
      <Card pad={false} title="Peta sumber data"><div className="overflow-x-auto"><table className="w-full text-[13px]">
        <thead><tr><Th>Sumber</Th><Th>Lokasi</Th><Th>Kegunaan</Th><Th>Status</Th></tr></thead>
        <tbody>{SOURCES.map(s => <tr key={s.nama}><Td className="font-semibold">{s.nama}</Td><Td className="text-slate-600">{s.tabel}</Td><Td>{s.fungsi}</Td><Td><Chip tone={TONE[s.status]}>{LABEL[s.status]}</Chip></Td></tr>)}</tbody>
      </table></div></Card>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Temuan kualitas data (Gold-RZ)"><ul className="list-disc space-y-1.5 pl-5 text-[13px]">{GAPS.map(g => <li key={g}>{g}</li>)}</ul></Card>
        <Card title="Cara menyambungkan"><ol className="list-decimal space-y-1.5 pl-5 text-[13px]">
          <li>Tentukan lokasi data kontak, consent, dan log pesan.</li>
          <li>Bangun lapisan fitur di BigQuery (dataset <code>ml_*</code>).</li>
          <li>Latih model, simpan skor ke Serving DB.</li>
          <li>Ganti <code>dataSource</code> di <code>src/data/source.ts</code> dengan sumber API.</li>
        </ol></Card>
      </div>
    </>
  );
}
