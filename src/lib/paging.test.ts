import { describe, expect, it } from 'vitest';
import { paginate } from './paging';

const xs = Array.from({ length: 123 }, (_, i) => i);
describe('paginate', () => {
  it('50 baris per halaman', () => {
    const p = paginate(xs, 1);
    expect(p).toMatchObject({ page: 1, pages: 3, from: 1, to: 50, total: 123 });
    expect(p.items).toHaveLength(50);
  });
  it('halaman terakhir berisi sisa', () => {
    const p = paginate(xs, 3);
    expect(p).toMatchObject({ from: 101, to: 123 });
    expect(p.items).toEqual(xs.slice(100));
  });
  it('halaman di luar rentang dijepit; daftar kosong aman', () => {
    expect(paginate(xs, 99).page).toBe(3);
    expect(paginate(xs, 0).page).toBe(1);
    expect(paginate([], 5)).toMatchObject({ page: 1, pages: 1, from: 0, to: 0, items: [] });
  });
});
