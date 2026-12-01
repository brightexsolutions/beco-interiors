/**
 * Naming and rotation for the twice weekly backups in Beco's Drive.
 *
 * A backup's date lives in its name, not in Drive's metadata, so a file
 * re-uploaded or copied by hand still rotates by the day it was taken.
 * Anything in the folder that does not match the pattern is never touched:
 * the folder is Beco's, and a file someone put there on purpose stays.
 */

export const BACKUP_PREFIX = 'beco-prod-';
export const BACKUP_SUFFIX = '.tar.gz.age';

const NAME = /^beco-prod-(\d{4})-(\d{2})-(\d{2})T(\d{2})(\d{2})Z\.tar\.gz\.age$/;

const pad = (n: number) => String(n).padStart(2, '0');

/** `beco-prod-2026-12-01T2330Z.tar.gz.age`, in UTC. */
export const backupName = (takenAt: Date): string =>
  `${BACKUP_PREFIX}${takenAt.getUTCFullYear()}-${pad(takenAt.getUTCMonth() + 1)}-${pad(takenAt.getUTCDate())}` +
  `T${pad(takenAt.getUTCHours())}${pad(takenAt.getUTCMinutes())}Z${BACKUP_SUFFIX}`;

/** The moment a backup was taken, or null when the name is not one of ours. */
export const parseBackupName = (name: string): Date | null => {
  const m = NAME.exec(name);
  if (!m) return null;
  const [, y, mo, d, h, mi] = m.map(Number) as [number, number, number, number, number, number];
  const date = new Date(Date.UTC(y, mo - 1, d, h, mi));
  // Reject 2026-02-31 and the like, which Date.UTC would quietly roll over.
  if (date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d || h > 23 || mi > 59) return null;
  return date;
};

export interface StoredFile { id: string; name: string }

export interface RotationPolicy {
  /** Backups older than this many days are removed. */
  keepDays: number;
  /** The newest this many are always kept, whatever their age, so a run of
   *  failed backups never rotates the last good ones away. */
  minimumKept: number;
}

/** Eight weeks of twice weekly backups, about 16 files. */
export const DEFAULT_POLICY: RotationPolicy = { keepDays: 56, minimumKept: 4 };

const DAY = 24 * 60 * 60 * 1000;

/** The files to delete, oldest first. */
export const expiredBackups = (
  files: StoredFile[],
  now: Date,
  policy: RotationPolicy = DEFAULT_POLICY,
): StoredFile[] => {
  if (policy.keepDays < 1 || policy.minimumKept < 1) {
    throw new Error('Rotation must keep at least one day and at least one backup');
  }
  const cutoff = now.getTime() - policy.keepDays * DAY;
  const ours = files
    .map((f) => ({ file: f, at: parseBackupName(f.name) }))
    .filter((x): x is { file: StoredFile; at: Date } => x.at !== null)
    .sort((a, b) => b.at.getTime() - a.at.getTime());

  return ours
    .slice(policy.minimumKept)
    .filter((x) => x.at.getTime() < cutoff)
    .reverse()
    .map((x) => x.file);
};
