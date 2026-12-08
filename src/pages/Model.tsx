import { useData } from '../data/DataProvider';
import { Card, Kpi, Note, PageHeader, Td, Th } from '../components/ui';
import { BarChart } from '../components/charts';
import { num, pct } from '../lib/format';

export default function Model() {
  const { bundle } = useData();
  const m = bundle.model;
  const rows = [['Regresi Logistik (baseline)', m.logreg.test], ['Gradient Boosting', m.gbm.test]] as const;
  const max = Math.max(...m.importance.map(i => i.value));
  return (
    <>
      <PageHeader crumb="Machine learning" title="Model propensitas" subtitle="Memprediksi peluang donatur berdonasi pada jenis dana tertentu dalam 14 hari setelah pesan." />
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="AUC (uji)" value={m.gbm.test.auc.toFixed(3)} note="Gradient Boosting" tone="good" />
        <Kpi label="Lift desil 1" value={`${m.gbm.test.lift10.toFixed(1)}×`} note="vs acak" tone="good" />
        <Kpi label="Base rate" value={pct(m.gbm.test.base_rate)} />
        <Kpi label="Data latih" value={num(m.split.train)} note={`valid ${num(m.split.valid)} · uji ${num(m.split.test)}`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card pad={false} title="Perbandingan model (set uji)"><div className="overflow-x-auto"><table className="w-full text-[13px]"><thead><tr><Th>Model</Th><Th>AUC</Th><Th>PR-AUC</Th><Th>Brier</Th><Th>Lift@10%</Th></tr></thead>
          <tbody>{rows.map(([n, s]) => <tr key={n}><Td className="font-semibold">{n}</Td><Td className="num">{s.auc.toFixed(3)}</Td><Td className="num">{s.pr_auc.toFixed(3)}</Td><Td className="num">{s.brier.toFixed(3)}</Td><Td className="num">{s.lift10.toFixed(1)}×</Td></tr>)}</tbody></table></div></Card>
        <Card title="Kurva gain kumulatif (GBM)" subtitle="% donor terjaring per desil teratas"><BarChart data={m.gbm.test.gain.map((g, i) => ({ label: `${(i + 1) * 10}%`, value: Math.round(g * 100) }))} fmt={n => `${n}%`} height={170} /></Card>
        <Card title="Fitur terpenting" className="lg:col-span-2"><ul className="space-y-2">{m.importance.slice(0, 10).map(i => (
          <li key={i.feature} className="flex items-center gap-3 text-[13px]"><span className="w-32 shrink-0 truncate sm:w-56">{i.feature}</span><div className="h-2 flex-1 rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-500" style={{ width: `${(i.value / max) * 100}%` }} /></div></li>))}</ul></Card>
      </div>
      <div className="mt-4"><Note tone="blue">Seluruh angka berasal dari data dummy hasil simulasi. Performa model nyata akan berbeda dan harus divalidasi ulang dengan data Gold-RZ.</Note></div>
    </>
  );
}
