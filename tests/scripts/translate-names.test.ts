import { describe, it, expect } from 'vitest';
import {
  readIndex, readCache, writeCacheLines, pendingWork, chunk, requestFor, parseResult, priceQuote, OUTPUT_SCHEMA, main,
} from '../../scripts/translate-names.mjs';

const index = readIndex('A000040\tThe prime numbers.\nA000045\tFibonacci numbers.\nA000001\tNumber of groups of order n.\n');

describe('work selection', () => {
  it('sends names missing from the cache and names whose English changed', () => {
    const cache = readCache('{"a":"A000040","en":"The prime numbers.","zh":"素数"}\n{"a":"A000045","en":"OLD","zh":"旧"}\n');
    expect(pendingWork(index, cache).map((w) => w.a)).toEqual(['A000045', 'A000001']);
  });
  it('lets a later cache line replace an earlier one, as the index builder does', () => {
    const cache = readCache('{"a":"A000045","en":"OLD","zh":"旧"}\n{"a":"A000045","en":"Fibonacci numbers.","zh":"斐波那契数"}\n');
    expect(pendingWork(index, cache).map((w) => w.a)).toEqual(['A000040', 'A000001']);
  });
  it('writes one JSON object per line', () => {
    expect(writeCacheLines([{ a: 'A000040', en: 'The prime numbers.', zh: '素数' }]))
      .toBe('{"a":"A000040","en":"The prime numbers.","zh":"素数"}\n');
  });
  it('chunks by 100 with stable custom ids', () => {
    const items = Array.from({ length: 250 }, (_, i) => ({ a: `A${String(i).padStart(6, '0')}`, en: `n${i}` }));
    const chunks = chunk(items, 100);
    expect(chunks.map((c) => c.length)).toEqual([100, 100, 50]);
    const req = requestFor(chunks[2]!, 'GLOSSARY', 2);
    expect(req.custom_id).toBe('names-2');
    expect(req.params.model).toBe('claude-opus-5-5');
    expect(req.params.output_config).toMatchObject({ effort: 'low', format: { type: 'json_schema', schema: OUTPUT_SCHEMA } });
    expect(req.params.system[0].cache_control).toEqual({ type: 'ephemeral' });
    expect(req.params.system[0].text).toContain('GLOSSARY');
  });
});

describe('result parsing', () => {
  const items = [{ a: 'A000040', en: 'The prime numbers.' }, { a: 'A000001', en: 'Number of groups of order n.' }];
  const msg = (json: unknown) => ({
    content: [{ type: 'thinking', thinking: '...' }, { type: 'text', text: JSON.stringify(json) }],
    stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 5 },
  });
  it('accepts an aligned result and blanks an untranslated name', () => {
    const r = parseResult(items, msg({ items: [{ a: 'A000040', zh: '素数' }, { a: 'A000001', zh: 'Number of groups of order n.' }] }));
    expect(r).toEqual({ ok: [{ a: 'A000040', en: 'The prime numbers.', zh: '素数' }, { a: 'A000001', en: 'Number of groups of order n.', zh: '' }] });
  });
  it('rejects a dropped or reordered name', () => {
    expect(parseResult(items, msg({ items: [{ a: 'A000040', zh: '素数' }] }))).toMatchObject({ error: expect.stringMatching(/A000001/) });
    expect(parseResult(items, msg({ items: [{ a: 'A000001', zh: 'x' }, { a: 'A000040', zh: '素数' }] }))).toMatchObject({ error: expect.stringMatching(/misaligned/) });
  });
  it('rejects a refusal', () => {
    expect(parseResult(items, { ...msg({}), stop_reason: 'refusal', content: [] })).toMatchObject({ error: expect.stringMatching(/refusal/) });
  });
  it('rejects a reply cut off at max_tokens', () => {
    expect(parseResult(items, { ...msg({}), stop_reason: 'max_tokens' })).toMatchObject({ error: expect.stringMatching(/max_tokens/) });
  });
});

describe('price quote', () => {
  it('uses Batch prices for Opus 5.5', () => {
    const q = priceQuote(12_000_000, 4000, 40);
    expect(q.input_usd).toBeCloseTo(24, 2); // 12M x $2.00/M
    expect(q.output_usd_estimate).toBeCloseTo(4000 * 100 * 40 / 1e6 * 10, 2);
    expect(q.total_usd_estimate).toBeCloseTo(q.input_usd + q.output_usd_estimate, 6);
  });
});

// An in-memory filesystem and a fake Anthropic client, so main() runs end to end
// without the network.
function memFs(files: Record<string, string>) {
  return {
    files,
    existsSync: (p: string) => p in files,
    readFileSync: (p: string) => { if (!(p in files)) throw new Error(`ENOENT ${p}`); return files[p]!; },
    writeFileSync: (p: string, s: string) => { files[p] = s; },
    appendFileSync: (p: string, s: string) => { files[p] = (files[p] ?? '') + s; },
    mkdirSync: () => undefined,
  };
}
const GLOSS = "export const GLOSSARY_ZH: GlossaryEntry[] = [\n  { en: 'sequence', zh: '数列', strict: false, note: 'n' },\n];\n";
const okMsg = (items: Array<{ a: string; zh: string }>) => ({
  content: [{ type: 'text', text: JSON.stringify({ items }) }], stop_reason: 'end_turn',
  usage: { input_tokens: 1000, output_tokens: 200, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
});
type Req = { custom_id: string; params: { messages: Array<{ content: string }> } };
const sent = (r: Req) => (JSON.parse(r.params.messages[0]!.content) as { items: Array<{ a: string }> }).items;

describe('main', () => {
  const paths = { index: 'IDX', glossary: 'GLOSS', cacheDir: 'C' };
  it('--dry-run counts tokens through the API and submits nothing', async () => {
    const fs = memFs({ IDX: 'A000040\tThe prime numbers.\nA000045\tFibonacci numbers.\n', GLOSS });
    const calls: string[] = [];
    const client = {
      messages: {
        countTokens: async () => { calls.push('count'); return { input_tokens: 500 }; },
        batches: { create: async () => { calls.push('create'); return {}; } },
      },
    };
    const log: string[] = [];
    await main(['--dry-run'], { client, fs, paths, log: (s: string) => log.push(s), now: () => new Date('2026-10-17') });
    expect(calls).toEqual(['count']);
    expect(log.join('\n')).toMatch(/500 input tokens/);
    expect(log.join('\n')).toMatch(/ESTIMATE/);
  });

  it('--submit refuses before 2026-10-22', async () => {
    const fs = memFs({ IDX: 'A000040\tThe prime numbers.\n', GLOSS });
    const client = { messages: { batches: { create: async () => { throw new Error('must not submit'); } } } };
    await expect(main(['--submit'], { client, fs, paths, log: () => undefined, now: () => new Date('2026-10-21T12:00:00Z') }))
      .rejects.toThrow(/2026-10-22/);
  });

  it('--submit then --collect fills the cache, keeps failures out, and resubmits only those', async () => {
    const fs = memFs({
      IDX: Array.from({ length: 150 }, (_, i) => `A${String(i + 1).padStart(6, '0')}\tname ${i + 1}`).join('\n') + '\n',
      GLOSS,
    });
    const created: Array<{ requests: Req[] }> = [];
    let results: unknown[] = [];
    const client = {
      messages: {
        batches: {
          create: async (body: { requests: Req[] }) => { created.push(body); return { id: `b${created.length}`, processing_status: 'in_progress' }; },
          retrieve: async (id: string) => ({ id, processing_status: 'ended', request_counts: {} }),
          results: async () => (async function* () { yield* results; })(),
        },
      },
    };
    const deps = { client, fs, paths, log: () => undefined, now: () => new Date('2026-10-22T12:00:00Z') };
    await main(['--submit'], deps);
    expect(created[0]!.requests.map((r) => r.custom_id)).toEqual(['names-0', 'names-1']);
    const first = sent(created[0]!.requests[0]!);
    results = [
      { custom_id: 'names-0', result: { type: 'succeeded', message: okMsg(first.map((x) => ({ a: x.a, zh: `中${x.a}` }))) } },
      { custom_id: 'names-1', result: { type: 'errored', error: { type: 'api_error' } } },
    ];
    await main(['--collect'], deps);
    const cache = readCache(fs.files['C/cache.jsonl']!);
    expect(cache.size).toBe(100);
    expect(cache.get('A000001')!.zh).toBe('中A000001');
    // Collecting again must not duplicate entries.
    await main(['--collect'], deps);
    expect(fs.files['C/cache.jsonl']!.trim().split('\n')).toHaveLength(100);
    await main(['--submit'], deps);
    expect(created).toHaveLength(2);
    const resent = created[1]!.requests.flatMap(sent);
    expect(resent).toHaveLength(50);
    expect(resent[0]!.a).toBe('A000101');
  });

  it('--pilot polls until the batch ends and writes the side-by-side review, not the cache', async () => {
    const fs = memFs({ IDX: 'A000040\tThe prime numbers.\nA000045\tFibonacci numbers.\n', GLOSS });
    let polls = 0;
    let body: { requests: Req[] } | undefined;
    const client = {
      messages: {
        batches: {
          create: async (b: { requests: Req[] }) => { body = b; return { id: 'p1' }; },
          retrieve: async () => ({ processing_status: ++polls < 3 ? 'in_progress' : 'ended' }),
          results: async () => (async function* () {
            yield { custom_id: 'names-0', result: { type: 'succeeded', message: okMsg(sent(body!.requests[0]!).map((x) => ({ a: x.a, zh: '素数|x' }))) } };
          })(),
        },
      },
    };
    const slept: number[] = [];
    await main(['--pilot', '2'], { client, fs, paths, log: () => undefined, now: () => new Date('2026-10-22'), sleep: async (ms: number) => { slept.push(ms); } });
    expect(polls).toBe(3);
    expect(slept).toEqual([30000, 30000]);
    expect(fs.files['C/pilot-review.md']).toContain('| A000040 | The prime numbers. | 素数\\|x |');
    expect(fs.files['C/cache.jsonl']).toBeUndefined();
  });

  it('--submit with nothing pending creates no batch', async () => {
    const fs = memFs({ IDX: 'A000040\tThe prime numbers.\n', GLOSS, 'C/cache.jsonl': '{"a":"A000040","en":"The prime numbers.","zh":"素数"}\n' });
    const client = { messages: { batches: { create: async () => { throw new Error('nothing to send'); } } } };
    await main(['--submit'], { client, fs, paths, log: () => undefined, now: () => new Date('2026-10-23') });
  });
});
