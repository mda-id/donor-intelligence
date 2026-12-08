import { useData } from '../data/DataProvider';
import { Button, Card, Note, PageHeader } from '../components/ui';

export default function Pengaturan() {
  const { settings, setSettings, resetSettings } = useData();
  const num = (label: string, k: 'toleranceMinDays' | 'madMultiplier' | 'pauseDays' | 'minTransactions' | 'minRegularity', step = 1) => (
    <label className="flex items-center justify-between gap-4 text-sm"><span>{label}</span>
      <input type="number" step={step} value={settings[k]} onChange={e => setSettings({ ...settings, [k]: +e.target.value })} className="w-24 rounded-lg border border-line px-2 py-1.5 text-right" /></label>
  );
  return (
    <>
      <PageHeader crumb="Sistem" title="Pengaturan siklus" subtitle="Parameter mesin siklus adaptif. Perubahan langsung menghitung ulang semua status." actions={<Button variant="ghost" onClick={resetSettings}>Kembalikan default</Button>} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Toleransi & kelayakan"><div className="space-y-3">
          {num('Toleransi minimum (hari)', 'toleranceMinDays')}{num('Pengali MAD', 'madMultiplier', 0.5)}
          {num('Minimal transaksi', 'minTransactions')}{num('Keteraturan minimum (0–1)', 'minRegularity', 0.05)}{num('Jeda setelah pengingat (hari)', 'pauseDays')}
        </div></Card>
        <Card title="Jadwal pengingat"><div className="space-y-3 text-sm">
          {settings.reminderOffsets.map((o, i) => (
            <label key={i} className="flex items-center justify-between gap-4"><span>Pengingat {i + 1}: hari ke-</span>
              <input type="number" value={o} onChange={e => { const r = [...settings.reminderOffsets] as typeof settings.reminderOffsets; r[i] = +e.target.value; setSettings({ ...settings, reminderOffsets: r }); }} className="w-24 rounded-lg border border-line px-2 py-1.5 text-right" /></label>))}
          <Note>Dihitung setelah (jatuh tempo + toleransi). Disimpan di peramban untuk demo.</Note>
        </div></Card>
      </div>
    </>
  );
}
