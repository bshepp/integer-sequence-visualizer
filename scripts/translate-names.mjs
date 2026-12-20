#!/usr/bin/env node
// Translate OEIS names into Simplified Chinese with Claude Opus 5.5 via the
// Batch API. Subcommands: --dry-run | --pilot [N] | --submit | --collect |
// --seed-from <file>. Cache: ulam-workbench/data/names-zh/cache.jsonl, one
// {"a","en","zh"} object per line, later lines winning — the same reading
// build-oeis-index.mjs --names-zh gives it.
//
// Run order (docs/superpowers/plans/2026-10-15-mandarin-names-plan-b.md):
// --dry-run, Brian reads the price, --pilot, Brian reads the sample,
// --submit, --collect. Nothing that spends money runs before 2026-10-22.
import * as realFs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseGlossary } from './review-sheet.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

export const MODEL = 'claude-opus-5-5';
export const CHUNK = 100;
// Opus 5.5 is $4 in / $20 out per MTok, cache reads $0.20; Batch halves all of it.
const PRICE_IN = 4.0 / 2, PRICE_OUT = 20.0 / 2, PRICE_CACHE_READ = 0.2 / 2, PRICE_CACHE_WRITE = 5.0 / 2;
// Thinking is always on for Opus 5.5 and counts against max_tokens; a hundred
// names of JSON is ~4k tokens, so leave room. Unused tokens cost nothing.
const MAX_TOKENS = 16000;
const BATCH_MAX_REQUESTS = 10000;
export const EARLIEST_SPEND = '2026-10-22';

const DEFAULT_PATHS = {
  index: path.join(ROOT, 'public/data/search-index.txt'),
  glossary: path.join(ROOT, 'src/i18n/glossary.zh.ts'),
  cacheDir: 'F:/experimental-projects/ulam-workbench/data/names-zh',
};

export const OUTPUT_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['items'],
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false, required: ['a', 'zh'],
        properties: { a: { type: 'string' }, zh: { type: 'string' } },
      },
    },
  },
};

export function SYSTEM_PROMPT(glossaryText) {
  return [
    'You translate names of integer sequences from the OEIS (整数数列线上大全) into Simplified Chinese for a mathematics website.',
    'Write in the register of a Chinese mathematics textbook. Keep every formula, variable, function name (e.g.f., g.f., phi(n), sigma(n)), A-number, citation and number exactly as written; translate the words around them.',
    'Use the glossary renderings exactly. Use full-width punctuation between Chinese characters and half-width spaces around Latin words and numbers.',
    'If a name is purely a formula with no translatable words, return it unchanged.',
    'Return every input name, in the same order, with the same "a" value. No commentary.',
    '',
    'GLOSSARY (English → Chinese):',
    glossaryText,
  ].join('\n');
}

/** `A000045\tFibonacci numbers.` lines → [{a, en}]. */
export function readIndex(text) {
  const out = [];
  for (const line of text.split('\n')) {
    const tab = line.indexOf('\t');
    if (tab < 0) continue;
    const a = line.slice(0, tab).trim();
    const en = line.slice(tab + 1).replace(/\r$/, '');
    if (/^A\d{6,}$/.test(a) && en) out.push({ a, en });
  }
  return out;
}

export function readCache(text) {
  const map = new Map();
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    const r = JSON.parse(line);
    if (r.a && typeof r.en === 'string' && typeof r.zh === 'string') map.set(r.a, { a: r.a, en: r.en, zh: r.zh });
  }
  return map;
}

export function writeCacheLines(entries) {
  return entries.map(({ a, en, zh }) => JSON.stringify({ a, en, zh }) + '\n').join('');
}

/** Names with no cache entry, or whose English changed since they were translated. */
export function pendingWork(index, cache) {
  return index.filter(({ a, en }) => cache.get(a)?.en !== en);
}

export function chunk(items, size) {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export function glossaryText(glossaryTs) {
  return parseGlossary(glossaryTs).map((g) => `${g.en} → ${g.zh}`).join('\n');
}

export function requestFor(items, glossary, i) {
  return {
    custom_id: `names-${i}`,
    params: {
      model: MODEL,
      max_tokens: MAX_TOKENS,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: OUTPUT_SCHEMA } },
      system: [{ type: 'text', text: SYSTEM_PROMPT(glossary), cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: JSON.stringify({ items: items.map(({ a, en }) => ({ a, name: en })) }) }],
    },
  };
}

/**
 * Aligns a reply with the names it was asked to translate. Anything short of
 * the same A-numbers in the same order is rejected whole, so a dropped name can
 * never shift the next one's translation onto it.
 */
export function parseResult(requestItems, message) {
  if (message.stop_reason === 'refusal') return { error: 'refusal' };
  if (message.stop_reason === 'max_tokens') return { error: 'cut off at max_tokens' };
  const text = (message.content ?? []).find((b) => b.type === 'text')?.text;
  if (!text) return { error: 'no text block' };
  let out;
  try { out = JSON.parse(text); } catch { return { error: 'reply is not JSON' }; }
  const got = Array.isArray(out?.items) ? out.items : [];
  const want = requestItems.map((r) => r.a);
  const gotA = got.map((g) => g?.a);
  if (gotA.length !== want.length || gotA.some((a, i) => a !== want[i])) {
    const missing = want.filter((a) => !gotA.includes(a));
    return { error: `misaligned: expected ${want.length} names, got ${gotA.length}${missing.length ? `; missing ${missing.slice(0, 5).join(', ')}` : ''}` };
  }
  return {
    ok: requestItems.map(({ a, en }, i) => {
      const zh = String(got[i].zh ?? '').trim();
      return { a, en, zh: zh === en.trim() ? '' : zh };
    }),
  };
}

export function priceQuote(inputTokens, requests, outPerNameEstimate) {
  const input_usd = (inputTokens / 1e6) * PRICE_IN;
  const output_usd_estimate = ((requests * CHUNK * outPerNameEstimate) / 1e6) * PRICE_OUT;
  return { input_usd, output_usd_estimate, total_usd_estimate: input_usd + output_usd_estimate };
}

export function costFromUsage(u) {
  return ((u.input_tokens ?? 0) * PRICE_IN + (u.output_tokens ?? 0) * PRICE_OUT
    + (u.cache_read_input_tokens ?? 0) * PRICE_CACHE_READ + (u.cache_creation_input_tokens ?? 0) * PRICE_CACHE_WRITE) / 1e6;
}

function addUsage(total, u) {
  for (const k of ['input_tokens', 'output_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens']) total[k] = (total[k] ?? 0) + (u?.[k] ?? 0);
  return total;
}

const usd = (n) => `$${n.toFixed(2)}`;

const HELP = (cacheDir) => `translate-names: OEIS names → Simplified Chinese with ${MODEL} (Batch API)

  --dry-run          count input tokens through the API (free) and print the quote
  --pilot [N]        translate N names (default 1000) spread across the index; writes
                     pilot.jsonl and pilot-review.md beside the cache; not before ${EARLIEST_SPEND}
  --submit           send every pending name in batches; not before ${EARLIEST_SPEND}
  --collect          fetch finished batches into the cache; failures stay pending
  --seed-from <file> merge a search-index.zh.txt (A\\tzh\\ten) or a cache JSONL

Cache: ${cacheDir}/cache.jsonl   Batch ids: ${cacheDir}/batches.json
The API key comes from ANTHROPIC_API_KEY; it is never written or printed.`;

function load(deps) {
  const { fs, paths } = deps;
  const index = readIndex(fs.readFileSync(paths.index, 'utf8'));
  const cachePath = `${paths.cacheDir}/cache.jsonl`;
  const cache = fs.existsSync(cachePath) ? readCache(fs.readFileSync(cachePath, 'utf8')) : new Map();
  const glossary = glossaryText(fs.readFileSync(paths.glossary, 'utf8'));
  return { index, cache, cachePath, glossary };
}

function spendGate(deps, what) {
  const today = deps.now().toISOString().slice(0, 10);
  if (today < EARLIEST_SPEND) throw new Error(`${what} spends money and may not run before ${EARLIEST_SPEND} (today is ${today}).`);
}

function readBatches(deps) {
  const p = `${deps.paths.cacheDir}/batches.json`;
  return deps.fs.existsSync(p) ? JSON.parse(deps.fs.readFileSync(p, 'utf8')) : [];
}

function writeBatches(deps, batches) {
  deps.fs.writeFileSync(`${deps.paths.cacheDir}/batches.json`, JSON.stringify(batches, null, 2) + '\n');
}

// The request items per batch live beside batches.json, so --collect can align
// replies after a restart.
const itemsPath = (deps, id) => `${deps.paths.cacheDir}/batch-${id}.json`;

async function createBatch(deps, chunks, glossary, kind) {
  const requests = chunks.map((items, i) => requestFor(items, glossary, i));
  const batch = await deps.client.messages.batches.create({ requests });
  const items = Object.fromEntries(chunks.map((c, i) => [`names-${i}`, c.map(({ a, en }) => [a, en])]));
  deps.fs.writeFileSync(itemsPath(deps, batch.id), JSON.stringify(items));
  return { id: batch.id, kind, created: deps.now().toISOString(), requests: requests.length, names: chunks.flat().length, collected: false };
}

/** Reads one ended batch; returns ok entries, errors and summed usage. */
async function readResults(deps, id) {
  const items = JSON.parse(deps.fs.readFileSync(itemsPath(deps, id), 'utf8'));
  const ok = [], errors = [], usage = {};
  for await (const r of await deps.client.messages.batches.results(id)) {
    const req = (items[r.custom_id] ?? []).map(([a, en]) => ({ a, en }));
    if (r.result.type !== 'succeeded') { errors.push(`${r.custom_id}: ${r.result.type}${r.result.error?.type ? ` (${r.result.error.type})` : ''}`); continue; }
    addUsage(usage, r.result.message.usage);
    const parsed = parseResult(req, r.result.message);
    if (parsed.error) errors.push(`${r.custom_id}: ${parsed.error}`);
    else ok.push(...parsed.ok);
  }
  return { ok, errors, usage };
}

async function dryRun(deps) {
  const { index, cache, glossary } = load(deps);
  const work = pendingWork(index, cache);
  const chunks = chunk(work, CHUNK);
  deps.log(`${index.length} names in the index, ${cache.size} cached, ${work.length} pending → ${chunks.length} requests of up to ${CHUNK}.`);
  let total = 0;
  for (let i = 0; i < chunks.length; i++) {
    const { params } = requestFor(chunks[i], glossary, i);
    const r = await deps.client.messages.countTokens({ model: MODEL, system: params.system, messages: params.messages });
    total += r.input_tokens;
    if ((i + 1) % 200 === 0) deps.log(`  counted ${i + 1}/${chunks.length}`);
  }
  const q = priceQuote(total, chunks.length, 40);
  deps.log(`${total} input tokens (counted by the API) → ${usd(q.input_usd)} at Batch prices.`);
  deps.log(`Output ESTIMATE at 40 tokens per name: ${usd(q.output_usd_estimate)}; the pilot measures the real rate (thinking included).`);
  deps.log(`Total ESTIMATE: ${usd(q.total_usd_estimate)}. Glossary: ${glossary.split('\n').length} terms. Nothing was submitted.`);
  return q;
}

async function pilot(deps, n) {
  spendGate(deps, '--pilot');
  const { index, cache, glossary } = load(deps);
  const work = pendingWork(index, cache);
  const step = Math.max(1, Math.floor(work.length / n));
  const sample = work.filter((_, i) => i % step === 0).slice(0, n);
  const rec = await createBatch(deps, chunk(sample, CHUNK), glossary, 'pilot');
  deps.log(`Pilot batch ${rec.id}: ${sample.length} names in ${rec.requests} requests. Polling every 30 s.`);
  for (;;) {
    const b = await deps.client.messages.batches.retrieve(rec.id);
    if (b.processing_status === 'ended') break;
    await deps.sleep(30_000);
  }
  const { ok, errors, usage } = await readResults(deps, rec.id);
  const dir = deps.paths.cacheDir;
  deps.fs.writeFileSync(`${dir}/pilot.jsonl`, writeCacheLines(ok));
  const cell = (s) => s.replace(/\|/g, '\\|');
  deps.fs.writeFileSync(`${dir}/pilot-review.md`, [
    `# Pilot: ${ok.length} names, ${MODEL}`, '', '| A-number | English | Chinese |', '|---|---|---|',
    ...ok.map((e) => `| ${e.a} | ${cell(e.en)} | ${e.zh ? cell(e.zh) : '*(kept English)*'} |`), '',
  ].join('\n'));
  const perName = ok.length ? usage.output_tokens / ok.length : 0;
  deps.log(`Collected ${ok.length}; ${errors.length} failed requests${errors.length ? `: ${errors.join('; ')}` : ''}.`);
  deps.log(`Usage: ${JSON.stringify(usage)} → ${usd(costFromUsage(usage))}. Measured output: ${perName.toFixed(1)} tokens per name.`);
  deps.log(`Read ${dir}/pilot-review.md before --submit.`);
}

async function submit(deps) {
  spendGate(deps, '--submit');
  const { index, cache, glossary } = load(deps);
  const work = pendingWork(index, cache);
  if (!work.length) { deps.log('Nothing pending.'); return; }
  const batches = readBatches(deps);
  const chunks = chunk(work, CHUNK);
  for (let i = 0; i < chunks.length; i += BATCH_MAX_REQUESTS) {
    const rec = await createBatch(deps, chunks.slice(i, i + BATCH_MAX_REQUESTS), glossary, 'full');
    batches.push(rec);
    writeBatches(deps, batches);
    deps.log(`Batch ${rec.id}: ${rec.names} names in ${rec.requests} requests.`);
  }
}

async function collect(deps) {
  const batches = readBatches(deps);
  const { cachePath } = load(deps);
  const total = {};
  let pending = 0;
  for (const rec of batches.filter((b) => !b.collected && b.kind !== 'pilot')) {
    const b = await deps.client.messages.batches.retrieve(rec.id);
    if (b.processing_status !== 'ended') { pending++; deps.log(`Batch ${rec.id}: ${b.processing_status}.`); continue; }
    const { ok, errors, usage } = await readResults(deps, rec.id);
    deps.fs.appendFileSync(cachePath, writeCacheLines(ok));
    addUsage(total, usage);
    rec.collected = true;
    rec.usage = usage;
    rec.errors = errors;
    writeBatches(deps, batches);
    deps.log(`Batch ${rec.id}: ${ok.length} names cached, ${errors.length} failed requests (left pending for --submit).`);
    for (const e of errors.slice(0, 20)) deps.log(`  ${e}`);
  }
  deps.log(`${pending} batches still running. This collect: ${JSON.stringify(total)} → ${usd(costFromUsage(total))}.`);
  const all = batches.reduce((t, b) => addUsage(t, b.usage), {});
  deps.log(`All collected so far: ${usd(costFromUsage(all))}.`);
}

function seedFrom(deps, file) {
  const { cache, cachePath } = load(deps);
  const text = deps.fs.readFileSync(file, 'utf8');
  const incoming = text.trimStart().startsWith('{')
    ? [...readCache(text).values()]
    : text.split('\n').map((l) => l.replace(/\r$/, '').split('\t')).filter((p) => p.length === 3).map(([a, zh, en]) => ({ a, en, zh }));
  const add = incoming.filter((e) => e.zh && /^A\d{6,}$/.test(e.a) && !(cache.get(e.a)?.en === e.en && cache.get(e.a)?.zh));
  deps.fs.appendFileSync(cachePath, writeCacheLines(add));
  deps.log(`Seeded ${add.length} names from ${file}.`);
}

export async function main(argv, deps) {
  deps.fs.mkdirSync(deps.paths.cacheDir, { recursive: true });
  const [cmd, arg] = argv;
  switch (cmd) {
    case '--dry-run': return dryRun(deps);
    case '--pilot': return pilot(deps, arg ? Number(arg) : 1000);
    case '--submit': return submit(deps);
    case '--collect': return collect(deps);
    case '--seed-from': if (!arg) throw new Error('--seed-from needs a file'); return seedFrom(deps, arg);
    default: deps.log(HELP(deps.paths.cacheDir));
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const argv = process.argv.slice(2);
  const needsClient = ['--dry-run', '--pilot', '--submit', '--collect'].includes(argv[0]);
  const client = needsClient ? new (await import('@anthropic-ai/sdk')).default() : null;
  main(argv, {
    client, fs: realFs, paths: DEFAULT_PATHS, log: (s) => console.log(s), now: () => new Date(),
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
  }).catch((e) => { console.error(e.message); process.exit(1); });
}
