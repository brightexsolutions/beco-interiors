import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Runs tools/backup/dump.sh end to end with stand-ins for pg_dump and age,
 * so the order of steps, the checks and the clean up are proved without a
 * database. The real pg_dump and age run in the nightly workflow.
 */

const SCRIPT = resolve(__dirname, '../../dump.sh');
const VERIFY = `${resolve(__dirname, '../../../../node_modules/.bin/tsx')} ${resolve(__dirname, '../verify.ts')}`;

const DUMP_OK = `--
-- PostgreSQL database dump
--
COPY public.products (id) FROM stdin;
COPY public.categories (id) FROM stdin;
COPY public.quotes (id) FROM stdin;
COPY public.quote_items (id) FROM stdin;
COPY public.customers (id) FROM stdin;
COPY public.users (id) FROM stdin;
COPY public.settings (id) FROM stdin;
COPY auth.users (id) FROM stdin;
--
-- PostgreSQL database dump complete
--
`;

/** Writes a fake pg_dump that prints `body` to --file, and a fake age that copies input to output. */
const standIns = (body: string) => {
  const bin = mkdtempSync(join(tmpdir(), 'beco-dump-bin-'));
  writeFileSync(join(bin, 'body.sql'), body);
  const pgDump = join(bin, 'pg_dump');
  writeFileSync(
    pgDump,
    `#!/usr/bin/env bash
if [ "$1" = "--version" ]; then echo "pg_dump (PostgreSQL) 17.0"; exit 0; fi
for a in "$@"; do case "$a" in --file=*) cp "${bin}/body.sql" "\${a#--file=}" ;; esac; done
echo "$@" >> "${bin}/calls"
`,
  );
  const age = join(bin, 'age');
  writeFileSync(
    age,
    `#!/usr/bin/env bash
while [ $# -gt 1 ]; do case "$1" in --output) out="$2"; shift 2 ;; --recipient) echo "$2" > "${bin}/recipient"; shift 2 ;; *) shift ;; esac; done
cp "$1" "$out"
`,
  );
  chmodSync(pgDump, 0o755);
  chmodSync(age, 0o755);
  return { bin, pgDump, age };
};

const run = (body: string) => {
  const s = standIns(body);
  const out = mkdtempSync(join(tmpdir(), 'beco-dump-out-'));
  const res = spawnSync('bash', [SCRIPT, out], {
    env: {
      ...process.env,
      BACKUP_DB_URL: 'postgresql://example.invalid/postgres',
      AGE_PUBLIC_KEY: 'age1testrecipient',
      PG_DUMP: s.pgDump,
      AGE: s.age,
      VERIFY,
    },
    encoding: 'utf8',
  });
  return { ...s, out, res };
};

describe('dump.sh', () => {
  it('dumps the public schema and the auth data, checks both, packs and encrypts them for the given key', () => {
    const r = run(DUMP_OK);
    expect(r.res.status, r.res.stderr).toBe(0);
    const calls = readFileSync(join(r.bin, 'calls'), 'utf8');
    expect(calls).toContain('--schema=public');
    expect(calls).toContain('--data-only --schema=auth');
    expect(readFileSync(join(r.bin, 'recipient'), 'utf8').trim()).toBe('age1testrecipient');

    const archive = join(r.out, 'backup.tar.gz.age');
    const listing = execFileSync('tar', ['-tzf', archive], { encoding: 'utf8' });
    expect(listing).toContain('backup/public.sql');
    expect(listing).toContain('backup/auth-data.sql');
    expect(listing).toContain('backup/MANIFEST');
  });

  it('stops before encrypting when the dump is truncated, so a broken backup is never uploaded', () => {
    const r = run(DUMP_OK.replace('-- PostgreSQL database dump complete', ''));
    expect(r.res.status).not.toBe(0);
    expect(r.res.stderr).toContain('stopped part way');
    expect(existsSync(join(r.out, 'backup.tar.gz.age'))).toBe(false);
  });

  it('stops when the products table is missing', () => {
    const r = run(DUMP_OK.replace('COPY public.products (id) FROM stdin;\n', ''));
    expect(r.res.status).not.toBe(0);
    expect(r.res.stderr).toContain('No data for public.products');
  });

  it('refuses to run without an encryption key, rather than writing a plain dump', () => {
    const s = standIns(DUMP_OK);
    const out = mkdtempSync(join(tmpdir(), 'beco-dump-out-'));
    const res = spawnSync('bash', [SCRIPT, out], {
      env: { ...process.env, BACKUP_DB_URL: 'postgresql://x/y', AGE_PUBLIC_KEY: '', PG_DUMP: s.pgDump, AGE: s.age, VERIFY },
      encoding: 'utf8',
    });
    expect(res.status).not.toBe(0);
    expect(res.stderr).toContain('AGE_PUBLIC_KEY');
    expect(existsSync(join(s.bin, 'calls'))).toBe(false);
  });
});
