import { createReadStream } from 'node:fs';
import { google } from 'googleapis';
import type { BackupStore } from './upload';

/**
 * Beco's Google Drive, signed in as Beco's own Google account.
 *
 * Not the import service account: a service account has no storage quota in
 * a personal Gmail Drive, so Google refuses every upload it makes there. The
 * backup signs in with a refresh token for becointeriorsdev@gmail.com
 * instead, issued once by `pnpm backup:authorize`, and the files count
 * against Beco's own storage.
 *
 * Scope is drive.file: this client sees only the folder and files it created
 * itself, never the rest of Beco's Drive. That is also why it creates the
 * BECO BACKUPS folder rather than writing into one made by hand.
 */

export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const FOLDER_MIME = 'application/vnd.google-apps.folder';

const required = (name: string): string => {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set. See docs/DEPLOYMENT.md, Backups`);
  return v;
};

export const createGoogleDriveStore = (): BackupStore => {
  const auth = new google.auth.OAuth2(required('BACKUP_GOOGLE_CLIENT_ID'), required('BACKUP_GOOGLE_CLIENT_SECRET'));
  auth.setCredentials({ refresh_token: required('BACKUP_GOOGLE_REFRESH_TOKEN') });
  const drive = google.drive({ version: 'v3', auth });

  const quote = (s: string) => s.replaceAll('\\', '\\\\').replaceAll("'", "\\'");

  return {
    async folder(name) {
      const found = await drive.files.list({
        q: `name = '${quote(name)}' and mimeType = '${FOLDER_MIME}' and trashed = false`,
        fields: 'files(id)',
        pageSize: 2,
      });
      const existing = found.data.files?.[0]?.id;
      if (existing) return existing;
      const made = await drive.files.create({ requestBody: { name, mimeType: FOLDER_MIME }, fields: 'id' });
      if (!made.data.id) throw new Error(`Drive did not return an id for the new folder "${name}"`);
      return made.data.id;
    },

    async list(folderId) {
      const out: { id: string; name: string }[] = [];
      let pageToken: string | undefined;
      do {
        const res = await drive.files.list({
          q: `'${quote(folderId)}' in parents and trashed = false`,
          fields: 'nextPageToken, files(id,name)',
          pageSize: 200,
          ...(pageToken ? { pageToken } : {}),
        });
        for (const f of res.data.files ?? []) if (f.id && f.name) out.push({ id: f.id, name: f.name });
        pageToken = res.data.nextPageToken ?? undefined;
      } while (pageToken);
      return out;
    },

    async upload(folderId, name, path) {
      const res = await drive.files.create({
        requestBody: { name, parents: [folderId] },
        media: { mimeType: 'application/octet-stream', body: createReadStream(path) },
        fields: 'id, md5Checksum',
      });
      if (!res.data.id) throw new Error(`Drive did not return an id for ${name}`);
      return { id: res.data.id, md5: res.data.md5Checksum ?? null };
    },

    async remove(fileId) {
      await drive.files.delete({ fileId });
    },
  };
};
