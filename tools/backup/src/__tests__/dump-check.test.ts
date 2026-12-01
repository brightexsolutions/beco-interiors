import { describe, expect, it } from 'vitest';
import { checkDump, tablesCopied } from '../dump-check';

const head = '--\n-- PostgreSQL database dump\n--\n';
const tail = '\n--\n-- PostgreSQL database dump complete\n--\n';
const copy = (t: string) => `COPY ${t} (id, name) FROM stdin;`;

describe('tablesCopied', () => {
  it('reads plain and quoted table names', () => {
    expect(tablesCopied([copy('public.products'), 'COPY "public"."quote_items" (id) FROM stdin;'])).toEqual([
      'public.products',
      'public.quote_items',
    ]);
  });
});

describe('checkDump', () => {
  it('passes a complete dump that has every required table', () => {
    const r = checkDump({ head, tail, copyLines: [copy('public.products'), copy('public.quotes')] }, ['public.products', 'public.quotes']);
    expect(r).toEqual({ ok: true, problems: [], tables: ['public.products', 'public.quotes'] });
  });

  it('fails a dump that stopped part way, which is the failure a full disk or a dropped connection leaves', () => {
    const r = checkDump({ head, tail: 'COPY public.quotes', copyLines: [copy('public.products')] }, ['public.products']);
    expect(r.ok).toBe(false);
    expect(r.problems).toContain('No completion line, so pg_dump stopped part way');
  });

  it('fails a file that is not a dump at all, such as an error page', () => {
    const r = checkDump({ head: 'connection refused', tail: 'connection refused', copyLines: [] }, []);
    expect(r.problems).toContain('No pg_dump header, so this is not a dump');
  });

  it('names each required table with no data', () => {
    const r = checkDump({ head, tail, copyLines: [copy('public.products')] }, ['public.products', 'public.quotes', 'auth.users']);
    expect(r.problems).toEqual(['No data for public.quotes', 'No data for auth.users']);
  });
});
