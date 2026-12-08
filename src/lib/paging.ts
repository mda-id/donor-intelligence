export const PAGE_SIZES = [10, 20, 30, 40, 50] as const;
export const PAGE_SIZE = 10;
/** Ukuran yang tidak valid dikembalikan ke default. */
export const normalizeSize = (n: unknown): number => (PAGE_SIZES as readonly number[]).includes(Number(n)) ? Number(n) : PAGE_SIZE;
export interface Paged<T> { items: T[]; page: number; pages: number; from: number; to: number; total: number }
/** Potong daftar menjadi halaman (1-based); halaman di luar rentang dijepit. */
export function paginate<T>(all: T[], page: number, size = PAGE_SIZE): Paged<T> {
  const total = all.length;
  const pages = Math.max(1, Math.ceil(total / size));
  const p = Math.min(Math.max(1, Math.floor(page) || 1), pages);
  const start = (p - 1) * size;
  return { items: all.slice(start, start + size), page: p, pages, from: total ? start + 1 : 0, to: Math.min(total, start + size), total };
}
