import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { DEFAULT_POLICY, expiredBackups, parseBackupName, type RotationPolicy, type StoredFile } from './rotation';

/**
 * Where backups go. The real one is Beco's Google Drive (google-store.ts);
 * tests use an in-memory one, so the upload and rotation rules are proved
 * without a network.
 */
export interface BackupStore {
  /** The folder's id, created on first use. */
  folder(name: string): Promise<string>;
  list(folderId: string): Promise<StoredFile[]>;
  upload(folderId: string, name: string, path: string): Promise<{ id: string; md5: string | null }>;
  remove(fileId: string): Promise<void>;
}

export interface UploadOptions {
  store: BackupStore;
  /** Local path of the encrypted archive. */
  path: string;
  /** Its name in Drive, from backupName(). */
  name: string;
  folderName: string;
  now: Date;
  policy?: RotationPolicy;
  log?: (line: string) => void;
}

export interface UploadResult {
  uploadedId: string;
  removed: string[];
  kept: number;
}

/** A real backup is never this small: an empty or truncated archive is refused. */
export const MIN_BYTES = 1024;

export const md5File = (path: string): Promise<string> =>
  new Promise((resolve, reject) => {
    const hash = createHash('md5');
    createReadStream(path)
      .on('data', (chunk) => hash.update(chunk))
      .on('error', reject)
      .on('end', () => resolve(hash.digest('hex')));
  });

/**
 * Upload a backup, confirm Drive holds the same bytes, then rotate.
 *
 * Rotation only runs after a confirmed upload. A run that fails to upload
 * deletes nothing, so the folder never shrinks because something broke.
 */
export const uploadAndRotate = async (opts: UploadOptions): Promise<UploadResult> => {
  const log = opts.log ?? (() => {});
  const policy = opts.policy ?? DEFAULT_POLICY;

  if (!parseBackupName(opts.name)) throw new Error(`Not a backup name: ${opts.name}`);

  const { size } = await stat(opts.path);
  if (size < MIN_BYTES) {
    throw new Error(`Refusing to upload ${opts.name}: ${size} bytes is too small to be a real backup`);
  }
  const localMd5 = await md5File(opts.path);

  const folderId = await opts.store.folder(opts.folderName);
  const uploaded = await opts.store.upload(folderId, opts.name, opts.path);
  if (uploaded.md5 !== localMd5) {
    throw new Error(`Drive holds different bytes for ${opts.name}: local md5 ${localMd5}, Drive ${uploaded.md5 ?? 'none'}`);
  }
  log(`Uploaded ${opts.name}, ${size} bytes, md5 ${localMd5}`);

  const files = await opts.store.list(folderId);
  if (!files.some((f) => f.id === uploaded.id)) {
    throw new Error(`${opts.name} uploaded but is missing from the folder listing, so nothing was rotated`);
  }
  const expired = expiredBackups(files, opts.now, policy);
  for (const f of expired) {
    await opts.store.remove(f.id);
    log(`Removed ${f.name}, older than ${policy.keepDays} days`);
  }
  const kept = files.filter((f) => parseBackupName(f.name)).length - expired.length;
  log(`${kept} backups now in "${opts.folderName}"`);
  return { uploadedId: uploaded.id, removed: expired.map((f) => f.name), kept };
};
