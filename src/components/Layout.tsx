import { NavLink, Outlet } from 'react-router-dom';
import { BarChart3, Megaphone, RefreshCcw, Users, Brain, Settings, LayoutDashboard, PieChart, Database, ShieldCheck, PauseCircle, BellRing } from 'lucide-react';
import { useData } from '../data/DataProvider';
import { idDate } from '../lib/format';

const NAV = [
  { to: '/', label: 'Ringkasan', icon: LayoutDashboard },
  { to: '/reminder', label: 'Reminder Zakat', icon: BellRing },
  { to: '/siklus', label: 'Zakat & Infak', icon: RefreshCcw },
  { to: '/campaign', label: 'Campaign', icon: Megaphone },
  { to: '/donatur', label: 'Donatur 360', icon: Users },
  { to: '/segmen', label: 'Segmen', icon: PieChart },
  { to: '/sumber-data', label: 'Sumber Data', icon: Database },
  { to: '/kepatuhan', label: 'Kepatuhan', icon: ShieldCheck, PauseCircle, BellRing },
  { to: '/model', label: 'Model', icon: Brain },
  { to: '/pengaturan', label: 'Pengaturan', icon: Settings },
];

export default function Layout() {
  const { bundle, sourceName, automation } = useData();
  const paused = [automation.siklusPaused && 'Zakat & Infak', automation.campaignPaused && 'Campaign'].filter(Boolean).join(' dan ');
  return (
    <div className="flex h-full flex-col md:flex-row">
      <header className="shrink-0 border-b border-line bg-white md:hidden">
        <div className="flex items-center gap-2 px-4 pt-3">
          <img src={`${import.meta.env.BASE_URL}app-icon.webp`} alt="" className="h-7 w-7 rounded-lg" />
          <span className="text-[13px] font-bold">Rumah Zakat · Donor Intelligence</span>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 py-2">
          {NAV.map(n => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => `flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium ${isActive ? 'bg-brand-50 text-brand-600' : 'text-slate-600'}`}>
              <n.icon size={15} />{n.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <aside className="hidden w-60 shrink-0 flex-col border-r border-line bg-white p-4 md:flex">
        <div className="mb-6 flex items-center gap-2.5 px-2">
          <img src={`${import.meta.env.BASE_URL}app-icon.webp`} alt="" className="h-9 w-9 rounded-xl" />
          <div className="leading-tight"><div className="text-[13px] font-bold">Rumah Zakat</div><div className="text-[11px] text-slate-500">Donor Intelligence</div></div>
        </div>
        <nav className="space-y-1">
          {NAV.map(n => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-brand-50 text-brand-600' : 'text-slate-600 hover:bg-slate-50'}`}>
              <n.icon size={17} />{n.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto rounded-xl bg-slate-50 p-3 text-[11.5px] text-slate-500">
          <div className="mb-1 flex items-center gap-1.5 font-semibold text-slate-700"><BarChart3 size={13} />Sumber data</div>
          {sourceName}<br />Per {idDate(bundle.meta.asOf)}
        </div>
      </aside>
      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[1280px] p-4 md:p-8">
          {paused && <div role="alert" className="mb-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] font-medium text-red-700"><PauseCircle size={16} />Pengiriman {paused} sedang DIJEDA{automation.reason ? ` — ${automation.reason}` : ''}.</div>}
          <Outlet />
        </div>
      </main>
    </div>
  );
}
