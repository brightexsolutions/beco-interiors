/**
 * Checks on a plain SQL dump before it is encrypted. Once encrypted, CI
 * cannot read it again (the private key never goes near CI), so this is the
 * last point at which a bad dump can be caught.
 */

export interface DumpFacts {
  /** The first few KB of the file. */
  head: string;
  /** The last few KB of the file. */
  tail: string;
  /** Every `COPY schema.table (...) FROM stdin;` line in the file. */
  copyLines: string[];
}

export interface DumpCheck {
  ok: boolean;
  problems: string[];
  tables: string[];
}

const COPY = /^COPY ("?[\w]+"?\."?[\w]+"?) /;

export const tablesCopied = (copyLines: string[]): string[] =>
  copyLines
    .map((l) => COPY.exec(l)?.[1]?.replaceAll('"', ''))
    .filter((t): t is string => Boolean(t));

/**
 * @param required tables whose data must be present, `schema.table`. A dump
 *   without them restores into a site with no products or no quotes.
 */
export const checkDump = (facts: DumpFacts, required: string[]): DumpCheck => {
  const problems: string[] = [];
  if (!facts.head.includes('PostgreSQL database dump')) problems.push('No pg_dump header, so this is not a dump');
  if (!facts.tail.includes('PostgreSQL database dump complete')) {
    problems.push('No completion line, so pg_dump stopped part way');
  }
  const tables = tablesCopied(facts.copyLines);
  for (const t of required) {
    if (!tables.includes(t)) problems.push(`No data for ${t}`);
  }
  return { ok: problems.length === 0, problems, tables };
};
