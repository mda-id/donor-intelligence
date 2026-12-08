import { describe, expect, it } from 'vitest';
import { DEFAULT_AUTOMATION, effectiveAction, heldReminders, setPause } from './automation';
import { computeCycle } from './cycle';

const overdue = computeCycle(['2026-06-12', '2026-07-12', '2026-08-12', '2026-09-11', '2026-10-12'], '2026-11-27')!;
const onTime = computeCycle(['2026-07-01', '2026-08-01', '2026-09-01', '2026-10-01', '2026-11-01'], '2026-11-10')!;

describe('jeda otomasi', () => {
  it('default: tidak dijeda', () => expect(DEFAULT_AUTOMATION.siklusPaused).toBe(false));
  it('saat dijeda pengingat ditahan, yang belum jatuh tempo tetap', () => {
    expect(overdue.status).toBe('terlewat');
    expect(effectiveAction(overdue, true)).toMatch(/Ditahan/);
    expect(effectiveAction(overdue, false)).toBe(overdue.nextAction);
    expect(effectiveAction(onTime, true)).toBe(onTime.nextAction);
  });
  it('menghitung pengingat yang tertahan', () => expect(heldReminders([overdue, onTime])).toBe(1));
  it('alasan tersimpan saat jeda dan dihapus saat semua dilanjutkan', () => {
    const a = setPause(DEFAULT_AUTOMATION, 'siklusPaused', true, ' Model diperbaiki ', new Date('2026-12-08T00:00:00Z'));
    expect(a).toMatchObject({ siklusPaused: true, reason: 'Model diperbaiki', changedAt: '2026-12-08T00:00:00.000Z' });
    expect(setPause(a, 'siklusPaused', false, '').reason).toBe('');
    const both = setPause(a, 'campaignPaused', true, 'x');
    expect(setPause(both, 'siklusPaused', false, '').campaignPaused).toBe(true);
  });
});
