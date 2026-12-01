import { describe, expect, it } from 'vitest';
import { backupName, expiredBackups, parseBackupName } from '../rotation';

const at = (iso: string) => new Date(iso);
const file = (iso: string, id = iso) => ({ id, name: backupName(at(iso)) });

describe('backupName and parseBackupName', () => {
  it('names a backup by the UTC minute it was taken, and reads the same moment back', () => {
    const name = backupName(at('2026-12-01T23:30:45Z'));
    expect(name).toBe('beco-prod-2026-12-01T2330Z.tar.gz.age');
    expect(parseBackupName(name)?.toISOString()).toBe('2026-12-01T23:30:00.000Z');
  });

  it('ignores files that are not ours, so nothing else in the folder is ever rotated', () => {
    expect(parseBackupName('notes.txt')).toBeNull();
    expect(parseBackupName('beco-prod-2026-12-01T2330Z.sql')).toBeNull();
    expect(parseBackupName('copy of beco-prod-2026-12-01T2330Z.tar.gz.age')).toBeNull();
  });

  it('rejects impossible dates rather than rolling them over', () => {
    expect(parseBackupName('beco-prod-2026-02-31T0100Z.tar.gz.age')).toBeNull();
    expect(parseBackupName('beco-prod-2026-12-01T2460Z.tar.gz.age')).toBeNull();
  });
});

describe('expiredBackups', () => {
  const now = at('2026-12-31T23:30:00Z');
  const DAY = 86_400_000;
  /** One backup every `step` days going back from now, newest first. */
  const every = (step: number, count: number) =>
    Array.from({ length: count }, (_, i) => file(new Date(now.getTime() - i * step * DAY).toISOString()));

  it('removes backups older than 8 weeks, oldest first, and keeps the rest', () => {
    const files = every(4, 17); // day 0 to day 64
    const gone = expiredBackups(files, now);
    expect(gone.map((f) => f.name)).toEqual([
      'beco-prod-2026-10-28T2330Z.tar.gz.age', // day 64
      'beco-prod-2026-11-01T2330Z.tar.gz.age', // day 60
    ]);
  });

  it('keeps a backup exactly 56 days old', () => {
    expect(expiredBackups(every(56, 2), now)).toEqual([]);
  });

  it('never removes the newest four, even after weeks of failed runs', () => {
    const old = ['2026-09-01', '2026-09-04', '2026-09-08', '2026-09-11', '2026-09-15'].map((d) => file(`${d}T23:30:00Z`));
    const gone = expiredBackups(old, now);
    expect(gone.map((f) => f.id)).toEqual(['2026-09-01T23:30:00Z']);
  });

  it('leaves files that are not backups alone', () => {
    const files = [...every(4, 30), { id: 'readme', name: 'READ ME.txt' }];
    expect(expiredBackups(files, now).some((f) => f.id === 'readme')).toBe(false);
  });

  it('refuses a policy that could delete everything', () => {
    expect(() => expiredBackups([], now, { keepDays: 0, minimumKept: 4 })).toThrow();
    expect(() => expiredBackups([], now, { keepDays: 56, minimumKept: 0 })).toThrow();
  });
});
