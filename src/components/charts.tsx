/** Grafik SVG ringan (tanpa dependensi) untuk bar, area, dan corong. */
export function BarChart({ data, height = 180, color = '#f25a05', fmt = (n: number) => String(n) }: { data: { label: string; value: number }[]; height?: number; color?: string; fmt?: (n: number) => string }) {
  const max = Math.max(1, ...data.map(d => d.value));
  return (
    <div className="flex items-end gap-2" style={{ height }}>
      {data.map(d => (
        <div key={d.label} className="flex flex-1 flex-col items-center justify-end gap-1" style={{ height: '100%' }}>
          <span className="num text-[10.5px] text-slate-500">{fmt(d.value)}</span>
          <div className="w-full rounded-t-md" style={{ height: `${(d.value / max) * (height - 40)}px`, background: color, minHeight: 2 }} />
          <span className="text-[10.5px] text-slate-500">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function StackedBars({ data, keys, colors, height = 200 }: { data: Record<string, number | string>[]; keys: string[]; colors: string[]; height?: number }) {
  const totals = data.map(d => keys.reduce((a, k) => a + Number(d[k]), 0));
  const max = Math.max(1, ...totals);
  return (
    <div className="flex items-end gap-2" style={{ height }}>
      {data.map((d, i) => (
        <div key={String(d.label)} className="flex flex-1 flex-col items-center justify-end" style={{ height: '100%' }}>
          <div className="flex w-full flex-col-reverse overflow-hidden rounded-t-md" style={{ height: `${(totals[i] / max) * (height - 22)}px` }}>
            {keys.map((k, j) => <div key={k} style={{ height: `${(Number(d[k]) / totals[i]) * 100}%`, background: colors[j] }} />)}
          </div>
          <span className="mt-1 text-[10.5px] text-slate-500">{String(d.label)}</span>
        </div>
      ))}
    </div>
  );
}

export function Funnel({ steps }: { steps: { label: string; count: number; note?: string }[] }) {
  const max = Math.max(1, steps[0]?.count ?? 1);
  return (
    <div className="space-y-2.5">
      {steps.map((s, i) => (
        <div key={s.label}>
          <div className="mb-1 flex justify-between text-[12.5px]"><span className="font-medium">{s.label}</span><span className="num font-semibold">{s.count.toLocaleString('id-ID')}</span></div>
          <div className="h-6 rounded-md bg-slate-100"><div className="h-full rounded-md" style={{ width: `${Math.max(2, (s.count / max) * 100)}%`, background: i === steps.length - 1 ? '#f25a05' : '#1e3a5f', opacity: i === steps.length - 1 ? 1 : 0.85 - i * 0.12 }} /></div>
          {s.note && <div className="mt-0.5 text-[11px] text-slate-500">{s.note}</div>}
        </div>
      ))}
    </div>
  );
}

export function Sparkline({ values, w = 120, h = 32 }: { values: number[]; w?: number; h?: number }) {
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => `${(i / Math.max(1, values.length - 1)) * w},${h - (v / max) * (h - 4) - 2}`).join(' ');
  return <svg width={w} height={h}><polyline points={pts} fill="none" stroke="#f25a05" strokeWidth="2" strokeLinejoin="round" /></svg>;
}
