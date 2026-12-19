# Chinese OEIS names pipeline (Part B) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Translate all OEIS sequence names into Simplified Chinese with Claude Opus 5.5 through the Batch API, cache the result outside the public repo, and publish the Chinese search index and per-sequence names the Part A site already knows how to read.

**Architecture:** One Node script, `scripts/translate-names.mjs`, with five subcommands (dry-run, pilot, submit, collect, seed-from) over a JSONL cache keyed by A-number and English name. The index builder from Part A consumes the cache. Nothing is submitted to the API before 2026-10-22 and before Brian has seen the dry-run price and the pilot sample.

**Tech Stack:** Node 22, `@anthropic-ai/sdk` (dev dependency), Message Batches API, structured output with a JSON schema, `count_tokens` for the quote, Vitest with a fake client.

**Spec:** `docs/superpowers/specs/2026-10-15-mandarin-localisation-design.md` §4.4, §4.6, §4.11 Part B.

**Depends on:** Plan A Task 2 (glossary), Task 10 (hand names JSON), Task 11 (`--names-zh` in the index builder), Task 13 (deploy script).

## Global Constraints

- Model `claude-opus-5-5`, Batch API only, `output_config.effort: 'low'`, one hundred names per request, `max_tokens: 8000` per request.
- The API key comes from `ANTHROPIC_API_KEY` or an `ant auth login` profile. It is never written to a file in the repo, printed, or pasted into chat.
- Run order is fixed: `--dry-run` → Brian reads the price → `--pilot` → Brian reads the sample → `--submit` → `--collect` → `build:data` → deploy. No step runs before the one before it is approved.
- Earliest submission date: 2026-10-22. The dry run may be done earlier; it is free.
- Cache location: `F:\experimental-projects\ulam-workbench\data\names-zh\cache.jsonl` (not a git repo). Batch ids are recorded beside it in `batches.json`.
- Translations keep every formula, variable, function name, A-number, citation and number untouched; glossary renderings are mandatory; full-width punctuation between Chinese characters; a purely formulaic name stays English (the model returns the English unchanged and the script stores it as `zh: ""`).
- The published `search-index.zh.txt` and `meta.json.names_zh` carry the CC BY-SA 4.0 notice from Plan A Task 11.
- Spend is reported to Brian in dollars before and after the run, from `usage` fields, not estimates.

## Review Focus

1. A result whose `a` values do not match the request's `a` values (model dropped or reordered a name) must be rejected for that request, not merged misaligned. Pinned in Task 1.
2. A renamed OEIS sequence must not keep a stale Chinese name: the cache key is `a` plus the exact English name, and `--dry-run` must count renamed sequences as work. Pinned in Task 1.
3. A refusal, an `errored`, or an `expired` result must leave the cache untouched for those names and be listed for resubmission; `--submit` must then send only the missing ones. Pinned in Task 1.
4. The full run's input tokens must be computed by the API, and the printed dollar figure must use Batch prices ($2.00 in, $10.00 out per million for Opus 5.5 at 50%), with the output side labelled as an estimate until the pilot measures it. Pinned in Task 1 and checked by Brian in Task 2.
5. The pilot must be read by a person before the full run: at least 50 names across easy (prime numbers), formulaic (e.g.f. expansions), and prose-heavy (group-theory counts) classes, shown English beside Chinese. Task 3.

---

### Task 1: The translator script, tested against a fake client

**Files:**
- Create: `scripts/translate-names.mjs`, `tests/scripts/translate-names.test.ts`
- Modify: `package.json` (devDependency `@anthropic-ai/sdk`, script `"translate-names": "node scripts/translate-names.mjs"`)

**Interfaces (all exported for tests):**
- `readIndex(text): Array<{a, en}>` from `public/data/search-index.txt`.
- `readCache(text): Map<string, {a, en, zh}>` keyed by `a`; `writeCacheLines(entries): string`.
- `pendingWork(index, cache): Array<{a, en}>` — names with no cache entry or whose cached `en` differs.
- `chunk(items, 100): Array<Array<{a,en}>>`; `requestFor(chunkItems, glossaryText, i): BatchRequest` with `custom_id: \`names-${i}\``.
- `SYSTEM_PROMPT(glossaryText): string`; `OUTPUT_SCHEMA` (JSON schema: `{ type: 'object', properties: { items: { type: 'array', items: { type: 'object', properties: { a: string, zh: string }, required: ['a','zh'], additionalProperties: false } } }, required: ['items'], additionalProperties: false }`).
- `parseResult(requestItems, resultMessage): { ok: Array<{a,en,zh}> } | { error: string }` — rejects when the returned `a` set differs from the request's; maps a `zh` equal to `en` to `zh: ""`.
- `priceQuote(inputTokens, requests, outPerNameEstimate): { input_usd, output_usd_estimate, total_usd_estimate }` at Batch prices.
- `main(argv, deps)` where `deps = { client, fs, now, log }` so the test injects a fake client exposing `messages.countTokens`, `messages.batches.create/retrieve/results`.

- [x] **Step 1: Install the SDK**

Run: `npm i -D @anthropic-ai/sdk` and check `node -e "import('@anthropic-ai/sdk').then(m=>console.log(typeof m.default))"` prints `function`.

- [x] **Step 2: Write the failing tests**

```ts
import { describe, it, expect } from 'vitest';
import { readIndex, readCache, pendingWork, chunk, requestFor, parseResult, priceQuote, OUTPUT_SCHEMA } from '../../scripts/translate-names.mjs';

const index = readIndex('A000040\tThe prime numbers.\nA000045\tFibonacci numbers.\nA000001\tNumber of groups of order n.\n');

describe('work selection', () => {
  it('sends names missing from the cache and names whose English changed', () => {
    const cache = readCache('{"a":"A000040","en":"The prime numbers.","zh":"素数"}\n{"a":"A000045","en":"OLD","zh":"旧"}\n');
    expect(pendingWork(index, cache).map((w) => w.a)).toEqual(['A000045', 'A000001']);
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
  const msg = (json: unknown) => ({ content: [{ type: 'text', text: JSON.stringify(json) }], stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 5 } });
  it('accepts an aligned result and blanks an untranslated name', () => {
    const r = parseResult(items, msg({ items: [{ a: 'A000040', zh: '素数' }, { a: 'A000001', zh: 'Number of groups of order n.' }] }));
    expect(r).toEqual({ ok: [{ a: 'A000040', en: 'The prime numbers.', zh: '素数' }, { a: 'A000001', en: 'Number of groups of order n.', zh: '' }] });
  });
  it('rejects a dropped or reordered name', () => {
    expect(parseResult(items, msg({ items: [{ a: 'A000040', zh: '素数' }] }))).toMatchObject({ error: expect.stringMatching(/A000001/) });
  });
  it('rejects a refusal', () => {
    expect(parseResult(items, { ...msg({}), stop_reason: 'refusal', content: [] })).toMatchObject({ error: expect.stringMatching(/refusal/) });
  });
});

describe('price quote', () => {
  it('uses Batch prices for Opus 5.5', () => {
    const q = priceQuote(12_000_000, 4000, 40);
    expect(q.input_usd).toBeCloseTo(24, 2);              // 12M × $2.00/M
    expect(q.output_usd_estimate).toBeCloseTo(4000 * 100 * 40 / 1e6 * 10, 2);
  });
});
```

Run: `npx vitest run tests/scripts/translate-names.test.ts`
Expected: FAIL, module missing.

- [x] **Step 3: Write the script**

Skeleton (fill every function per the interfaces above):

```js
#!/usr/bin/env node
// Translate OEIS names into Simplified Chinese with Claude Opus 5.5 via the
// Batch API. Subcommands: --dry-run | --pilot [N] | --submit | --collect |
// --seed-from <file|url>. Cache: ulam-workbench/data/names-zh/cache.jsonl.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MODEL = 'claude-opus-5-5';
export const CHUNK = 100;
const PRICE_IN = 4.00 / 2, PRICE_OUT = 20.00 / 2; // Batch = 50% of $4 / $20 per MTok
const CACHE_DIR = 'F:/experimental-projects/ulam-workbench/data/names-zh';

export const OUTPUT_SCHEMA = { type: 'object', additionalProperties: false, required: ['items'],
  properties: { items: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['a', 'zh'],
    properties: { a: { type: 'string' }, zh: { type: 'string' } } } } } };

export function SYSTEM_PROMPT(glossaryText) {
  return [
    'You translate names of integer sequences from the OEIS (整数数列线上大全) into Simplified Chinese for a mathematics website.',
    'Rules: mathematical register; keep every formula, variable, function name (e.g.f., g.f., phi(n), sigma(n)), A-number, citation and number exactly as written; translate the words around them.',
    'Use the glossary renderings exactly. Use full-width punctuation between Chinese characters and half-width spaces around Latin words and numbers.',
    'If a name is purely a formula with no translatable words, return it unchanged.',
    'Return every input name, in the same order, with the same "a" value. No commentary.',
    '', 'GLOSSARY (English → Chinese):', glossaryText,
  ].join('\n');
}

export function requestFor(items, glossaryText, i) {
  return { custom_id: `names-${i}`, params: {
    model: MODEL, max_tokens: 8000,
    output_config: { effort: 'low', format: { type: 'json_schema', schema: OUTPUT_SCHEMA } },
    system: [{ type: 'text', text: SYSTEM_PROMPT(glossaryText), cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: JSON.stringify({ items: items.map(({ a, en }) => ({ a, name: en })) }) }],
  } };
}
```

`parseResult`: if `stop_reason === 'refusal'` → `{ error: 'refusal' }`; find the text block, `JSON.parse`, compare `items.map(i=>i.a)` to the request's in order, else `{ error: \`misaligned: expected ${…} got ${…}\` }`; `zh = out.zh.trim() === en.trim() ? '' : out.zh.trim()`.

`main(argv, deps)`:
- `--seed-from`: read a `search-index.zh.txt` (lines `A\tzh\ten`) or a JSONL and merge into the cache (never overwrite an existing `a` with an empty `zh`).
- `--dry-run`: compute `pendingWork`, chunk, and count tokens with `deps.client.messages.countTokens({ model: MODEL, system: req.params.system, messages: req.params.messages })` for every request (free; print progress every 200), sum, print requests, input tokens, `priceQuote(sum, requests, 40)` with the output side marked ESTIMATE, and the glossary size.
- `--pilot N`: take the first N pending names spread across the index (every `floor(pending/N)`-th), submit one small batch, poll until `ended` (sleep 30 s between polls), collect, write `pilot.jsonl` and `pilot-review.md` (English | Chinese table), print real `usage` totals and the measured output tokens per name, and the dollar cost from usage.
- `--submit`: chunk all pending work, create batches of at most 10,000 requests each (the API allows 100,000; smaller batches collect sooner), append `{id, created, requests}` to `batches.json`.
- `--collect`: for each batch id not yet collected, `retrieve`; if `ended`, iterate `results()`, `parseResult` each against the request items (persist request items per batch in `batches.json` so collect can align after a restart), append ok entries to the cache, list errors with `custom_id`; print `usage` totals and cost from usage.
- Glossary text is read from `src/i18n/glossary.zh.ts` by the same tolerant parser Plan A's review sheet uses (import it from `scripts/review-sheet.mjs`).

- [x] **Step 4: Run the tests**

Run: `npx vitest run tests/scripts/translate-names.test.ts && node scripts/translate-names.mjs --help`
Expected: PASS; help prints the five subcommands and the cache path.

- [x] **Step 5: Commit**

```bash
git add scripts/translate-names.mjs tests/scripts/translate-names.test.ts package.json package-lock.json
git commit -m "feat(data): Opus 5.5 batch translator for OEIS names with dry-run, pilot, submit, collect"
```

---

### Task 2: Dry run and the real quote (any day; free)

- [x] **Step 1:** `npm run build:data` if `public/data/search-index.txt` is older than a day, so the quote covers today's names.
- [x] **Step 2:** Confirm credentials without printing them: `ant auth status` or `node -e "console.log(Boolean(process.env.ANTHROPIC_API_KEY))"`.
- [x] **Step 3:** `npm run translate-names -- --dry-run` and report to Brian: request count, exact input tokens, input dollars, output estimate, total estimate, and the date he said the run may happen.
- [ ] **Step 4:** Wait for his go. Nothing else in this plan runs until he gives it, and not before 2026-10-22.

**Result, 2026-12-19.** Index rebuilt that day: 403,499 names, none cached, 4,035 requests of up to 100.
24,206,962 input tokens counted by the API, $48.41 at Batch prices ($2 per MTok; the script's price
constants were checked against the pricing page the same day). Output estimate at 40 tokens per name:
$161.40, unmeasured until the pilot. Total estimate: $209.81. Glossary: 49 terms. Nothing was submitted;
Brian has not given the go and the run is still held on cost.

### Task 3: Pilot (on or after 2026-10-22, on Brian's go)

- [ ] **Step 1:** `npm run translate-names -- --pilot 1000`. Expected wall time under an hour.
- [ ] **Step 2:** Open `pilot-review.md`, read all 1,000 yourself first, and list for Brian: any glossary violation, any formula altered, any half-width punctuation between Chinese characters, any name that came back empty or English though translatable. Fix the system prompt or glossary if a pattern appears, and rerun the pilot on a fresh slice (another few cents).
- [ ] **Step 3:** Give Brian the measured output tokens per name and the pilot's real cost, and the recomputed full-run total from the dry run's input count plus the measured output rate.
- [ ] **Step 4:** Wait for his go on the full run.

### Task 4: Full run, collect, verify

- [ ] **Step 1:** `npm run translate-names -- --submit`. Record batch ids (printed and saved).
- [ ] **Step 2:** Poll with `npm run translate-names -- --collect` every hour (`Monitor` tool with an until-loop, not a sleep chain). Each collect prints progress and appends to the cache.
- [ ] **Step 3:** When every batch is collected: count cache lines (`expect ≈ index lines`), count empty `zh` (formulaic names; report the percentage), count errors; resubmit errors with `--submit` (it only sends pending work) and collect again.
- [ ] **Step 4:** Spot check: `node -e` sample 200 random cache lines to `spot.md`, read them, note anything wrong for Brian, and fix glossary-level problems by a targeted retranslation (delete the affected lines from the cache, `--submit`, `--collect`).
- [ ] **Step 5:** Report total spend from the collected `usage` figures.

### Task 5: Build the data and deploy

- [ ] **Step 1:** `node scripts/build-oeis-index.mjs --names-zh F:/experimental-projects/ulam-workbench/data/names-zh/cache.jsonl`. Check the printed `names_zh` counts, that the U+FFFD guard passed for both indexes, and `head -3 public/data/search-index.zh.txt`.
- [ ] **Step 2:** `npm test` (the zh client tests use fixtures; the build does not change them) and a manual dev check: open `/zh/`, search 素数, 斐波那契, "groups of order", load A000001 and see the machine name with the 机译 marker; load A000040 and see the hand name without it.
- [ ] **Step 3:** `bash scripts/deploy.sh`. Then `curl -sI https://ulam.briansheppard.com/data/search-index.zh.txt | grep -i "content-encoding: gzip"` and a search on the live Chinese page.
- [ ] **Step 4:** Copy the deployed `search-index.zh.txt` beside the cache as `published-YYYY-MM-DD.txt` (the cache's backup is the deployed file; keep one local copy too).
- [ ] **Step 5:** Update the memory file `mandarin-localisation-decisions.md` with the run date, cost and counts, and tell Brian the numbers.

### Task 6: Daily top-ups (how to rerun later)

- `npm run build:data` (new English names) → `npm run translate-names -- --dry-run` (shows only the new or renamed ones, usually a few hundred) → `--submit` → `--collect` → `build:data --names-zh …` → deploy. Cents per run. No approval step is needed for a top-up under one dollar once Brian has said so; until then, ask.
