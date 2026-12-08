import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { dataSource } from './source';
import type { DataBundle } from './types';
import { DEFAULT_AUTOMATION, type AutomationState } from '../lib/automation';
import { computeCycle, DEFAULT_CYCLE, type CycleResult, type CycleSettings } from '../lib/cycle';

interface Ctx {
  bundle: DataBundle; cycles: Map<string, CycleResult>;
  settings: CycleSettings; setSettings: (s: CycleSettings) => void; resetSettings: () => void;
  sourceName: string;
  automation: AutomationState; setAutomation: (a: AutomationState) => void;
}
const DataCtx = createContext<Ctx | null>(null);
const KEY = 'rz-di:cycle-settings';
const loadSettings = (): CycleSettings => {
  try { const v = localStorage.getItem(KEY); return v ? { ...DEFAULT_CYCLE, ...JSON.parse(v) } : DEFAULT_CYCLE; } catch { return DEFAULT_CYCLE; }
};

const AKEY = 'rz-di:automation';
const loadAutomation = (): AutomationState => {
  try { const v = localStorage.getItem(AKEY); return v ? { ...DEFAULT_AUTOMATION, ...JSON.parse(v) } : DEFAULT_AUTOMATION; } catch { return DEFAULT_AUTOMATION; }
};

export function DataProvider({ children }: { children: ReactNode }) {
  const [bundle, setBundle] = useState<DataBundle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettingsState] = useState<CycleSettings>(loadSettings);
  const [automation, setAutomationState] = useState<AutomationState>(loadAutomation);
  const setAutomation = (a: AutomationState) => { setAutomationState(a); try { localStorage.setItem(AKEY, JSON.stringify(a)); } catch { /* abaikan */ } };
  useEffect(() => { dataSource.load().then(setBundle).catch(e => setError(String(e.message ?? e))); }, []);

  const cycles = useMemo(() => {
    const m = new Map<string, CycleResult>();
    if (!bundle) return m;
    for (const [id, dates] of Object.entries(bundle.infakDates)) {
      const c = computeCycle(dates, bundle.meta.asOf, settings);
      if (c) m.set(id, c);
    }
    return m;
  }, [bundle, settings]);

  const setSettings = (s: CycleSettings) => { setSettingsState(s); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* abaikan */ } };
  const resetSettings = () => setSettings(DEFAULT_CYCLE);

  if (error) return <div className="p-10 text-red-700">Gagal memuat data: {error}</div>;
  if (!bundle) return <div className="grid h-full place-items-center text-slate-500">Memuat data contoh…</div>;
  return <DataCtx.Provider value={{ bundle, cycles, settings, setSettings, resetSettings, sourceName: dataSource.name, automation, setAutomation }}>{children}</DataCtx.Provider>;
}
export const useData = () => {
  const c = useContext(DataCtx);
  if (!c) throw new Error('useData di luar DataProvider');
  return c;
};
