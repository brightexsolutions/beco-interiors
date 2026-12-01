import { createReadStream } from 'node:fs';
import { open, stat } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { checkDump } from './dump-check';

/**
 * pnpm backup:verify <dump.sql> [schema.table,...]
 *
 * Fails when a plain SQL dump is truncated, is not a dump, or lacks data for
 * the named tables. The backup workflow runs it on each part before
 * encryption; run it by hand on a decrypted backup before trusting a restore.
 */

const EDGE = 8192;

const readEdge = async (path: string, from: 'head' | 'tail'): Promise<string> => {
  const { size } = await stat(path);
  const length = Math.min(EDGE, size);
  const fh = await open(path, 'r');
  try {
    const buf = Buffer.alloc(length);
    await fh.read(buf, 0, length, from === 'head' ? 0 : size - length);
    return buf.toString('utf8');
  } finally {
    await fh.close();
  }
};

const copyLines = async (path: string): Promise<string[]> => {
  const out: string[] = [];
  const rl = createInterface({ input: createReadStream(path, 'utf8'), crlfDelay: Infinity });
  for await (const line of rl) if (line.startsWith('COPY ')) out.push(line);
  return out;
};

const main = async () => {
  const [path, requiredArg] = process.argv.slice(2);
  if (!path) {
    console.error('usage: backup:verify <dump.sql> [schema.table,...]');
    process.exit(2);
  }
  const required = requiredArg ? requiredArg.split(',').map((s) => s.trim()).filter(Boolean) : [];
  const result = checkDump(
    { head: await readEdge(path, 'head'), tail: await readEdge(path, 'tail'), copyLines: await copyLines(path) },
    required,
  );
  console.log(`${path}: data for ${result.tables.length} tables`);
  if (!result.ok) {
    for (const p of result.problems) console.error(`  ${p}`);
    process.exit(1);
  }
};

void main();
