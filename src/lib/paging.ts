export const PAGE_SIZE = 50;
export interface Paged<T> { items: T[]; page: number; pages: number; from: number; to: number; total: number }
/** Potong daftar menjadi halaman (1-based); halaman di luar rentang dijepit. */
export function paginate<T>(all: T[], page: number, size = PAGE_SIZE): Paged<T> {
  const total = all.length;
  const pages = Math.max(1, Math.ceil(total / size));
  const p = Math.min(Math.max(1, Math.floor(page) || 1), pages);
  const start = (p - 1) * size;
  return { items: all.slice(start, start + size), page: p, pages, from: total ? start + 1 : 0, to: Math.min(total, start + size), total };
}
