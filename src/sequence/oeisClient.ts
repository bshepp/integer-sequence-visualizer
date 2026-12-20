import type { Sequence } from './sequence';
import { t } from '../i18n/t';
import { currentLocale } from '../i18n/locale';
import { applyHandNames } from '../i18n/names';

export type FetchLike = (url: string) => Promise<{
  ok: boolean; status: number;
  json(): Promise<unknown>; text(): Promise<string>;
}>;

const defaultFetch: FetchLike = (url) => fetch(url);

export function normalizeANumber(input: string): string {
  const m = input.trim().match(/^[Aa]?(\d{1,6})$/);
  if (!m) throw new Error(t('oeis.notANumber', { input }));
  return 'A' + m[1]!.padStart(6, '0');
}

export interface OeisSearchHit { aNumber: string; name: string; nameZh?: string; }

// Static data hosted at /data/, built by scripts/build-oeis-index.mjs from
// OEIS's own daily bulk downloads (names.gz + stripped.gz). OEIS's /search
// endpoint 403s for datacenter IPs behind Cloudflare's bot challenge, so the
// deployed app cannot proxy it; these static files are the documented path
// for bulk consumers instead. See the task-19b brief for the full story.
interface ShardEntry { n: string; d: string; z?: string; }
type ShardFile = Record<string, ShardEntry>;

function shardFor(aNumber: string): string {
  const n = Number(aNumber.slice(1));
  return String(Math.floor(n / 1000)).padStart(3, '0');
}

function parseTerms(termsCsv: string): bigint[] {
  if (!termsCsv) return [];
  return termsCsv.split(',').map((t) => BigInt(t));
}

export async function lookupById(aNumber: string, fetchFn: FetchLike = defaultFetch): Promise<Sequence> {
  const id = normalizeANumber(aNumber);
  const notFound = () => new Error(t('oeis.notFound', { id }));
  const res = await fetchFn(`/data/seq/${shardFor(id)}.json`);
  if (!res.ok) {
    // A 5xx means the /data/* origin itself is broken (bad deploy, outage),
    // which would otherwise look identical to "every sequence is missing" -
    // surface that distinctly rather than folding it into the not-found
    // message. A missing shard normally 404s (unknown/out-of-range id) and
    // is treated the same as a present-shard-but-missing-key below.
    if (res.status >= 500) throw new Error(t('oeis.dataFailed', { status: res.status }));
    throw notFound();
  }
  const shard = (await res.json()) as ShardFile;
  const entry = shard[id];
  if (!entry) throw notFound();
  const seq: Sequence = { terms: parseTerms(entry.d), aNumber: id, name: entry.n, offset: 0, source: 'oeis' };
  if (entry.z) { seq.nameZh = entry.z; seq.nameZhSource = 'machine'; }
  return applyHandNames(seq);
}

// The search index (/data/search-index.txt, one "A000045\tname" line per
// sequence) is tens of MB uncompressed. It is fetched at most once per page
// load and cached in this module-level promise; every search() call reuses
// it. clearSearchIndexCache() exists solely so tests can reset that cache
// between cases - production code never needs to call it.
let searchIndexPromise: Promise<OeisSearchHit[]> | null = null;

export function clearSearchIndexCache(): void {
  searchIndexPromise = null;
}

// V8 can implement String#slice() as a SlicedString view into its parent
// string's backing buffer rather than a fresh copy, once the slice is long
// enough (short slices like most A-numbers are copied outright, but OEIS
// names routinely aren't). Left alone, the ~400k `name` slices below would
// each keep the entire ~30+ MB search-index text pinned in memory for the
// rest of the page's life, even though only the small hit objects were
// meant to be retained. Concatenating onto a fresh string and re-slicing
// that (uniquely-owned, not-the-parent) result forces a real, small copy.
function copyStr(s: string): string {
  return (' ' + s).slice(1);
}

const INDEX_EN = '/data/search-index.txt';
// "A000045\t<zh>\t<en>" per line; the zh column is empty where no translation exists.
const INDEX_ZH = '/data/search-index.zh.txt';

function parseIndexLine(line: string, zhIndex: boolean): OeisSearchHit | null {
  const a = line.indexOf('\t');
  if (a < 0) return null;
  const aNumber = copyStr(line.slice(0, a));
  if (!zhIndex) return { aNumber, name: copyStr(line.slice(a + 1)) };
  const b = line.indexOf('\t', a + 1);
  if (b < 0) return { aNumber, name: copyStr(line.slice(a + 1)) };
  const zh = line.slice(a + 1, b);
  const hit: OeisSearchHit = { aNumber, name: copyStr(line.slice(b + 1)) };
  if (zh) hit.nameZh = copyStr(zh);
  return hit;
}

/**
 * The Chinese page asks for its own index first. Until Plan B publishes it
 * the English one is there, and search must keep working rather than show a
 * failed-to-load banner, so any non-OK answer falls through.
 */
async function fetchIndexText(fetchFn: FetchLike): Promise<{ text: string; zh: boolean }> {
  if (currentLocale() === 'zh') {
    const res = await fetchFn(INDEX_ZH);
    if (res.ok) {
      const text = await res.text();
      // A host that answers a missing file with an HTML page and a 200 would
      // otherwise yield an empty index and silent "no matches". A real zh
      // index line has two tabs.
      const first = text.slice(0, text.indexOf('\n') >>> 0);
      if (first.split('\t').length === 3) return { text, zh: true };
    }
  }
  const res = await fetchFn(INDEX_EN);
  if (!res.ok) throw new Error(t('oeis.indexFailed', { status: res.status }));
  return { text: await res.text(), zh: false };
}

function loadSearchIndex(fetchFn: FetchLike): Promise<OeisSearchHit[]> {
  if (!searchIndexPromise) {
    searchIndexPromise = (async () => {
      const { text, zh } = await fetchIndexText(fetchFn);
      const hits: OeisSearchHit[] = [];
      for (const line of text.split('\n')) {
        if (!line) continue;
        const hit = parseIndexLine(line, zh);
        if (hit) hits.push(hit);
      }
      return hits;
    })().catch((err: unknown) => {
      searchIndexPromise = null; // allow a retry on the next search
      throw err;
    });
  }
  return searchIndexPromise;
}

export async function search(query: string, fetchFn: FetchLike = defaultFetch): Promise<OeisSearchHit[]> {
  const index = await loadSearchIndex(fetchFn);
  const q = query.trim();
  if (!q) return [];
  const qLower = q.toLowerCase();
  let idQuery: string | null = null;
  try { idQuery = normalizeANumber(q); } catch { idQuery = null; }

  const hits: OeisSearchHit[] = [];
  for (const hit of index) {
    const matches = hit.name.toLowerCase().includes(qLower) || (hit.nameZh?.includes(q) ?? false) ||
      (idQuery !== null && hit.aNumber.startsWith(idQuery));
    if (matches) {
      hits.push(hit);
      if (hits.length >= 50) break;
    }
  }
  return hits;
}

export function parseBFile(text: string, cap: number): bigint[] {
  // Number('') === 0 (and a cleared/garbage cap input can also produce NaN
  // or a negative number), so a caller that forwards a blindly-coerced UI
  // field can ask for `cap: 0` - which used to silently succeed, returning
  // zero terms only for the pathological "no data lines" case but otherwise
  // returning whatever `terms.length >= cap` (0 >= 0, true on the very first
  // parsed line) allows, i.e. a one-term sequence with no visible error.
  // Reject outright instead so the caller's mistake surfaces immediately.
  if (!Number.isFinite(cap) || cap < 1) throw new Error(`parseBFile: cap must be >= 1, got ${cap}.`);
  const terms: bigint[] = [];
  let expectedIndex: bigint | null = null;
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim();
    if (line === '' || line.startsWith('#')) continue;
    const m = line.match(/^(-?\d+)\s+(-?\d+)$/);
    if (!m) continue; // tolerate stray non-data lines
    const idx = BigInt(m[1]!);
    if (expectedIndex !== null && idx !== expectedIndex) break; // discontinuity
    terms.push(BigInt(m[2]!));
    expectedIndex = idx + 1n;
    if (terms.length >= cap) break;
  }
  if (terms.length === 0) throw new Error(t('oeis.bfileEmpty'));
  return terms;
}

/**
 * What a b-file fetch found, rather than only what it kept.
 *
 * `truncated` is the fact the UI could not previously state: whether the cap
 * stopped the parse or the file simply ran out. Without it "10,000 terms"
 * means either "the first ten thousand of far more" or "every term OEIS
 * publishes", and A000040 is genuinely the second - its b-file ends at the
 * 10,000th prime - so guessing from `terms.length === cap` gets that exact
 * case wrong, which is the case most likely to be looked at.
 *
 * When it comes back false, `terms.length` is the whole b-file, and the
 * caller can stop offering to fetch more than that.
 */
export interface BFileResult {
  terms: bigint[];
  /** True if the b-file held more terms than the cap allowed through. */
  truncated: boolean;
}

export async function fetchBFile(
  aNumber: string,
  cap = 10000,
  fetchFn: FetchLike = defaultFetch,
): Promise<BFileResult> {
  const id = normalizeANumber(aNumber);
  const res = await fetchFn(`/api/${id}/b${id.slice(1)}.txt`);
  if (!res.ok) throw new Error(t('oeis.bfileFailed', { status: res.status }));
  // Parsed one past the cap, so overrun is observable without a second pass
  // over the text or a duplicate of parseBFile's line rules - the discontinuity
  // break included, which a naive line count would get wrong.
  const probe = parseBFile(await res.text(), cap + 1);
  return { terms: probe.slice(0, cap), truncated: probe.length > cap };
}

export function withTerms(seq: Sequence, terms: bigint[]): Sequence {
  return { ...seq, terms };
}
