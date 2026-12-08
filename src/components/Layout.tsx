import { NavLink, Outlet } from 'react-router-dom';
import { BarChart3, Megaphone, RefreshCcw, Users, Brain, Settings, LayoutDashboard } from 'lucide-react';
import { useData } from '../data/DataProvider';
import { idDate } from '../lib/format';

const NAV = [
  { to: '/', label: 'Ringkasan', icon: LayoutDashboard },
  { to: '/siklus', label: 'Zakat & Infak', icon: RefreshCcw },
  { to: '/campaign', label: 'Campaign', icon: Megaphone },
  { to: '/donatur', label: 'Donatur 360', icon: Users },
  { to: '/model', label: 'Model', icon: Brain },
  { to: '/pengaturan', label: 'Pengaturan', icon: Settings },
];

export default function Layout() {
  const { bundle, sourceName } = useData();
  return (
    <div className="flex h-full">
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
      <main className="min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[1280px] p-4 md:p-8"><Outlet /></div>
      </main>
    </div>
  );
}
