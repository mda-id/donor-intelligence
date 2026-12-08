import { describe, expect, it } from 'vitest';
import { computeCycle, DEFAULT_CYCLE } from './cycle';

// Contoh di gambar "Mesin Siklus Adaptif": interval 30, 31, 34, 36, 36 hari
const dates = ['2026-05-08', '2026-06-07', '2026-07-08', '2026-08-11', '2026-09-16', '2026-10-22'];

describe('computeCycle', () => {
  it('menghitung jatuh tempo & toleransi adaptif', () => {
    const c = computeCycle(dates, '2026-11-27')!;
    expect(c.intervals).toEqual([30, 31, 34, 36, 36]);
    expect(c.expectedInterval).toBe(35);
    expect(c.dueDate).toBe('2026-11-26');
    expect(c.mad).toBe(2);
    expect(c.tolerance).toBe(4);
    expect(c.thresholdDate).toBe('2026-11-30');
  });
  it('sebelum jatuh tempo: tidak ada notifikasi', () => {
    const c = computeCycle(dates, '2026-11-20')!;
    expect(c.status).toBe('belum_jatuh_tempo');
    expect(c.nextReminderDate).toBeNull();
  });
  it('masa toleransi: belum dikirim', () => {
    const c = computeCycle(dates, '2026-11-27')!;
    expect(c.status).toBe('masa_toleransi');
    expect(c.nextReminderDate).toBe('2026-12-01');
  });
  it('melewati toleransi: pengingat berjalan bertahap', () => {
    expect(computeCycle(dates, '2026-12-03')!.reminderStage).toBe(1);
    expect(computeCycle(dates, '2026-12-10')!.reminderStage).toBe(2);
    expect(computeCycle(dates, '2026-12-20')!.reminderStage).toBe(3);
    expect(computeCycle(dates, '2027-01-25')!.status).toBe('jeda');
  });
  it('donasi baru mereset siklus (dihitung ulang)', () => {
    const c = computeCycle([...dates, '2026-11-28'], '2026-12-03')!;
    expect(c.status).toBe('belum_jatuh_tempo');
    expect(c.lastDate).toBe('2026-11-28');
  });
  it('toleransi mengikuti variasi donatur', () => {
    const irregular = ['2026-01-01', '2026-02-10', '2026-03-05', '2026-05-01', '2026-06-01', '2026-08-10'];
    const regular = ['2026-01-01', '2026-02-01', '2026-03-01', '2026-04-01', '2026-05-01', '2026-06-01'];
    expect(computeCycle(irregular, '2026-09-01', { ...DEFAULT_CYCLE, minRegularity: 0 })!.tolerance)
      .toBeGreaterThan(computeCycle(regular, '2026-07-01')!.tolerance);
  });
  it('terlalu sedikit data atau tidak teratur: di luar otomasi', () => {
    expect(computeCycle(['2026-01-01', '2026-02-01'], '2026-03-01')).toBeNull();
    const chaotic = ['2026-01-01', '2026-01-05', '2026-04-20', '2026-04-22', '2026-09-30', '2026-10-02'];
    expect(computeCycle(chaotic, '2026-11-01')!.status).toBe('di_luar_otomasi');
  });
});
