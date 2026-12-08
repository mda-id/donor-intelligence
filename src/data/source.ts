import type { DataBundle } from './types';

/**
 * Lapisan akses data. Aplikasi hanya bergantung pada antarmuka ini, sehingga
 * sumber data bisa diganti (API → BigQuery / Cloud SQL) tanpa mengubah tampilan.
 * Saat ini hanya tersedia `mockSource` (JSON di public/mock, dibuat dari data dummy).
 */
export interface DataSource {
  readonly name: string;
  load(): Promise<DataBundle>;
}

const base = import.meta.env.BASE_URL;
const get = async <T,>(file: string): Promise<T> => {
  const r = await fetch(`${base}mock/${file}`);
  if (!r.ok) throw new Error(`Gagal memuat ${file} (${r.status})`);
  return r.json() as Promise<T>;
};

export const mockSource: DataSource = {
  name: 'Data contoh (dummy)',
  async load() {
    const [meta, donors, infakDates, campaigns, monthly, model] = await Promise.all([
      get<DataBundle['meta']>('meta.json'), get<DataBundle['donors']>('donors.json'),
      get<DataBundle['infakDates']>('infak-dates.json'), get<DataBundle['campaigns']>('campaigns.json'),
      get<DataBundle['monthly']>('monthly.json'), get<DataBundle['model']>('model.json'),
    ]);
    return { meta, donors, infakDates, campaigns, monthly, model };
  },
};

// Tempat menambah sumber nyata, mis. `apiSource` yang memanggil backend (Cloud Run) → Serving DB.
export const dataSource: DataSource = mockSource;
