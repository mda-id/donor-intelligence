import { describe, expect, it } from 'vitest';
import { normalizeSize, paginate, PAGE_SIZES } from './paging';

const xs = Array.from({ length: 123 }, (_, i) => i);
describe('paginate', () => {
  it('50 baris per halaman bila dipilih', () => {
    const p = paginate(xs, 1, 50);
    expect(p).toMatchObject({ page: 1, pages: 3, from: 1, to: 50, total: 123 });
    expect(p.items).toHaveLength(50);
  });
  it('halaman terakhir berisi sisa', () => {
    const p = paginate(xs, 3, 50);
    expect(p).toMatchObject({ from: 101, to: 123 });
    expect(p.items).toEqual(xs.slice(100));
  });
  it('halaman di luar rentang dijepit; daftar kosong aman', () => {
    expect(paginate(xs, 99, 50).page).toBe(3);
    expect(paginate(xs, 0).page).toBe(1);
    expect(paginate([], 5)).toMatchObject({ page: 1, pages: 1, from: 0, to: 0, items: [] });
  });
  it('pilihan ukuran 10–50 dan default 10', () => {
    expect(PAGE_SIZES).toEqual([10, 20, 30, 40, 50]);
    expect(paginate(xs, 1).items).toHaveLength(10);
    expect(paginate(xs, 2, 20)).toMatchObject({ pages: 7, from: 21, to: 40 });
    expect(normalizeSize('30')).toBe(30);
    expect(normalizeSize(25)).toBe(10);
    expect(normalizeSize(null)).toBe(10);
  });
});
