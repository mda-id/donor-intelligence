import { useEffect, useState, type ReactNode } from 'react';
import { normalizeSize, paginate, PAGE_SIZE, PAGE_SIZES, type Paged } from '../lib/paging';

export type Tone = 'green' | 'orange' | 'blue' | 'amber' | 'red' | 'slate';
const TONES: Record<Tone, string> = {
  green: 'bg-green-100 text-green-700', orange: 'bg-brand-100 text-brand-600', blue: 'bg-blue-100 text-blue-700',
  amber: 'bg-amber-100 text-amber-800', red: 'bg-red-100 text-red-700', slate: 'bg-slate-100 text-slate-600',
};
export const Chip = ({ tone = 'slate', children }: { tone?: Tone; children: ReactNode }) =>
  <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${TONES[tone]}`}>{children}</span>;

export const Card = ({ title, subtitle, right, children, className = '', pad = true }: { title?: ReactNode; subtitle?: ReactNode; right?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) => (
  <section className={`min-w-0 rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(15,23,42,.04)] ${className}`}>
    {(title || right) && (
      <header className={`flex items-start justify-between gap-3 ${pad ? 'px-5 pt-5' : 'px-5 pt-5 pb-2'}`}>
        <div><h3 className="text-[15px] font-semibold tracking-tight">{title}</h3>{subtitle && <p className="mt-0.5 text-[12.5px] text-slate-500">{subtitle}</p>}</div>
        {right}
      </header>
    )}
    <div className={pad ? 'p-5' : ''}>{children}</div>
  </section>
);

export const Kpi = ({ label, value, note, tone = 'slate' }: { label: string; value: ReactNode; note?: ReactNode; tone?: 'slate' | 'good' | 'bad' }) => (
  <div className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,.04)]">
    <div className="text-[12.5px] text-slate-500">{label}</div>
    <div className="num mt-1.5 whitespace-nowrap text-[24px] font-bold tracking-tight">{value}</div>
    {note && <div className={`mt-0.5 text-xs font-medium ${tone === 'good' ? 'text-green-600' : tone === 'bad' ? 'text-red-600' : 'text-slate-500'}`}>{note}</div>}
  </div>
);

export const ProgressBar = ({ value, max = 100, tone = 'brand' }: { value: number; max?: number; tone?: 'brand' | 'navy' | 'green' }) => (
  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
    <div className={`h-full rounded-full ${tone === 'navy' ? 'bg-navy' : tone === 'green' ? 'bg-green-500' : 'bg-gradient-to-r from-brand-400 to-brand-500'}`} style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
  </div>
);

export const ScoreBar = ({ value }: { value: number }) => (
  <div className="flex items-center gap-2"><div className="w-20"><ProgressBar value={value} /></div><span className="num w-7 text-[13px] font-semibold">{value}</span></div>
);

export const PageHeader = ({ crumb, title, subtitle, actions }: { crumb: string; title: string; subtitle?: string; actions?: ReactNode }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
    <div><div className="mb-1 text-xs text-slate-500">{crumb}</div><h1 className="text-2xl font-bold tracking-tight">{title}</h1>{subtitle && <p className="mt-1 text-[13.5px] text-slate-500">{subtitle}</p>}</div>
    <div className="flex items-center gap-2">{actions}</div>
  </div>
);

export const Button = ({ children, variant = 'primary', onClick, disabled, type = 'button', className = '' }: { children: ReactNode; variant?: 'primary' | 'ghost'; onClick?: () => void; disabled?: boolean; type?: 'button' | 'submit'; className?: string }) => (
  <button type={type} disabled={disabled} onClick={onClick}
    className={`rounded-[10px] px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${variant === 'primary' ? 'bg-gradient-to-br from-brand-400 to-brand-500 text-white shadow-[0_4px_12px_rgba(242,90,5,.25)] hover:brightness-105' : 'border border-line bg-white text-ink hover:bg-slate-50'} ${className}`}>{children}</button>
);

export const Tabs = <T extends string>({ items, value, onChange }: { items: { id: T; label: string; disabled?: boolean }[]; value: T; onChange: (v: T) => void }) => (
  <div className="mb-4 inline-flex gap-1 rounded-xl bg-slate-100 p-1">
    {items.map(i => (
      <button key={i.id} disabled={i.disabled} onClick={() => onChange(i.id)}
        className={`rounded-lg px-4 py-1.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${value === i.id ? 'bg-white shadow-sm' : 'text-slate-500'}`}>{i.label}</button>
    ))}
  </div>
);

export const Th = ({ children, className = '' }: { children?: ReactNode; className?: string }) =>
  <th className={`border-b border-line bg-slate-50/70 px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500 ${className}`}>{children}</th>;
export const Td = ({ children, className = '' }: { children?: ReactNode; className?: string }) =>
  <td className={`border-b border-slate-100 px-3 py-3 align-middle ${className}`}>{children}</td>;

export const Note = ({ children, tone = 'orange' }: { children: ReactNode; tone?: 'orange' | 'green' | 'blue' }) => (
  <div className={`rounded-xl border px-3.5 py-2.5 text-[12.5px] leading-relaxed ${tone === 'green' ? 'border-green-200 bg-green-50 text-green-800' : tone === 'blue' ? 'border-blue-200 bg-blue-50 text-blue-900' : 'border-brand-100 bg-brand-50 text-brand-600'}`}>{children}</div>
);

export const Switch = ({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) => (
  <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className={`relative h-5 w-9 rounded-full transition ${on ? 'bg-brand-500' : 'bg-slate-300'}`}>
    <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${on ? 'left-[18px]' : 'left-0.5'}`} />
  </button>
);


const SIZE_KEY = 'rz-di:page-size';
const loadSize = () => { try { return normalizeSize(localStorage.getItem(SIZE_KEY)); } catch { return PAGE_SIZE; } };
export interface PagerControls { onPage: (p: number) => void; size: number; onSize: (n: number) => void }

/** Status halaman; kembali ke halaman 1 saat `resetKey` berubah. Jumlah baris per halaman (10–50) diingat di peramban. */
export function usePaged<T>(all: T[], resetKey: unknown): [Paged<T>, PagerControls] {
  const [page, setPage] = useState(1);
  const [size, setSizeState] = useState(loadSize);
  useEffect(() => setPage(1), [resetKey]);
  const onSize = (n: number) => { const v = normalizeSize(n); setSizeState(v); setPage(1); try { localStorage.setItem(SIZE_KEY, String(v)); } catch { /* abaikan */ } };
  return [paginate(all, page, size), { onPage: setPage, size, onSize }];
}

export const Pager = ({ paged, onPage, size, onSize }: { paged: Paged<unknown> } & PagerControls) => {
  if (paged.total === 0) return null;
  const btn = 'rounded-lg border border-line bg-white px-3 py-1.5 text-[13px] font-semibold hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40';
  return (
    <nav aria-label="Halaman" className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-[13px] text-slate-600">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-1.5">Tampilkan
          <select aria-label="Baris per halaman" value={size} onChange={e => onSize(+e.target.value)} className="rounded-lg border border-line bg-white px-2 py-1 text-[13px] font-semibold">
            {PAGE_SIZES.map(n => <option key={n} value={n}>{n}</option>)}
          </select>baris
        </label>
        <span className="num">{paged.from.toLocaleString('id-ID')}–{paged.to.toLocaleString('id-ID')} dari {paged.total.toLocaleString('id-ID')}</span>
      </div>
      <div className="flex items-center gap-2">
        <button className={btn} disabled={paged.page <= 1} onClick={() => onPage(paged.page - 1)}>‹ Sebelumnya</button>
        <span className="num px-1">Hal. {paged.page} / {paged.pages}</span>
        <button className={btn} disabled={paged.page >= paged.pages} onClick={() => onPage(paged.page + 1)}>Berikutnya ›</button>
      </div>
    </nav>
  );
};
