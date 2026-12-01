import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { backupName } from '../rotation';
import { md5File, uploadAndRotate, type BackupStore } from '../upload';

const dir = mkdtempSync(join(tmpdir(), 'beco-backup-test-'));
const archive = (bytes: number, name = `a-${bytes}.age`) => {
  const p = join(dir, name);
  writeFileSync(p, Buffer.alloc(bytes, 7));
  return p;
};

/** An in-memory Drive that records what happened to it. */
const memoryStore = (seed: { id: string; name: string }[] = [], opts: { corrupt?: boolean; hide?: boolean } = {}) => {
  const files = [...seed];
  const removed: string[] = [];
  const folders: string[] = [];
  let next = 1;
  const store: BackupStore = {
    async folder(name) {
      folders.push(name);
      return 'folder-1';
    },
    async list() {
      return opts.hide ? files.filter((f) => !f.id.startsWith('new-')) : [...files];
    },
    async upload(_folder, name, path) {
      const id = `new-${next++}`;
      files.push({ id, name });
      return { id, md5: opts.corrupt ? 'not-the-same' : await md5File(path) };
    },
    async remove(id) {
      removed.push(id);
      const i = files.findIndex((f) => f.id === id);
      if (i >= 0) files.splice(i, 1);
    },
  };
  return { store, files, removed, folders };
};

const now = new Date('2026-12-31T23:30:00Z');
const tonight = backupName(now);
const old = (day: string) => ({ id: `old-${day}`, name: backupName(new Date(`2026-${day}T23:30:00Z`)) });
const history = ['09-01', '12-17', '12-21', '12-24', '12-28'].map(old);

describe('uploadAndRotate', () => {
  it('uploads into the named folder, confirms the bytes, then removes what has expired', async () => {
    const m = memoryStore(history);
    const result = await uploadAndRotate({ store: m.store, path: archive(4096), name: tonight, folderName: 'BECO BACKUPS', now });
    expect(m.folders).toEqual(['BECO BACKUPS']);
    expect(m.files.some((f) => f.name === tonight)).toBe(true);
    expect(m.removed).toEqual(['old-09-01']);
    expect(result.kept).toBe(5);
  });

  it('refuses an archive too small to be a real backup, and deletes nothing', async () => {
    const m = memoryStore(history);
    await expect(
      uploadAndRotate({ store: m.store, path: archive(100), name: tonight, folderName: 'BECO BACKUPS', now }),
    ).rejects.toThrow(/too small/);
    expect(m.files).toHaveLength(history.length);
    expect(m.removed).toEqual([]);
  });

  it('fails and deletes nothing when Drive holds different bytes', async () => {
    const m = memoryStore(history, { corrupt: true });
    await expect(
      uploadAndRotate({ store: m.store, path: archive(4096), name: tonight, folderName: 'BECO BACKUPS', now }),
    ).rejects.toThrow(/different bytes/);
    expect(m.removed).toEqual([]);
  });

  it('fails and deletes nothing when the upload is missing from the listing', async () => {
    const m = memoryStore(history, { hide: true });
    await expect(
      uploadAndRotate({ store: m.store, path: archive(4096), name: tonight, folderName: 'BECO BACKUPS', now }),
    ).rejects.toThrow(/missing from the folder/);
    expect(m.removed).toEqual([]);
  });

  it('refuses a name that rotation would not recognise, so a file can never escape rotation', async () => {
    const m = memoryStore();
    await expect(
      uploadAndRotate({ store: m.store, path: archive(4096), name: 'backup.age', folderName: 'BECO BACKUPS', now }),
    ).rejects.toThrow(/Not a backup name/);
    expect(m.files).toEqual([]);
  });

  it('propagates a Drive failure without rotating', async () => {
    const m = memoryStore(history);
    m.store.upload = async () => {
      throw new Error('quota exceeded');
    };
    await expect(
      uploadAndRotate({ store: m.store, path: archive(4096), name: tonight, folderName: 'BECO BACKUPS', now }),
    ).rejects.toThrow('quota exceeded');
    expect(m.removed).toEqual([]);
  });
});
