import { createGoogleDriveStore } from './google-store';
import { backupName } from './rotation';
import { uploadAndRotate } from './upload';

/**
 * pnpm backup:upload <archive.tar.gz.age> <taken-at ISO time>
 *
 * Uploads the encrypted archive to BECO BACKUPS in Beco's Drive and removes
 * backups past 8 weeks, keeping at least the newest 4. Run by the backup
 * workflow on Monday and Thursday. The taken-at time names the file, so it is
 * the dump's time, not the upload's.
 */
const main = async () => {
  const [path, takenAtArg] = process.argv.slice(2);
  const takenAt = takenAtArg ? new Date(takenAtArg) : new Date(NaN);
  if (!path || Number.isNaN(takenAt.getTime())) {
    console.error('usage: backup:upload <archive.tar.gz.age> <taken-at ISO time>');
    process.exit(2);
  }
  const result = await uploadAndRotate({
    store: createGoogleDriveStore(),
    path,
    name: backupName(takenAt),
    folderName: process.env.BACKUP_FOLDER_NAME || 'BECO BACKUPS',
    now: new Date(),
    log: (l) => console.log(l),
  });
  console.log(`Done: removed ${result.removed.length}, ${result.kept} kept`);
};

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
