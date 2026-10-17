// Type sidecar for scripts/translate-names.mjs, same arrangement as
// build-oeis-index.d.mts: the script stays plain Node ESM, tests import it
// from TypeScript.
export interface NameItem { a: string; en: string; }
export interface CacheEntry { a: string; en: string; zh: string; }
export const MODEL: string;
export const CHUNK: number;
export const EARLIEST_SPEND: string;
export const OUTPUT_SCHEMA: Record<string, unknown>;
export function SYSTEM_PROMPT(glossaryText: string): string;
export function readIndex(text: string): NameItem[];
export function readCache(text: string): Map<string, CacheEntry>;
export function writeCacheLines(entries: CacheEntry[]): string;
export function pendingWork(index: NameItem[], cache: Map<string, CacheEntry>): NameItem[];
export function chunk<T>(items: T[], size: number): T[][];
export function glossaryText(glossaryTs: string): string;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function requestFor(items: NameItem[], glossary: string, i: number): { custom_id: string; params: any };
export function parseResult(requestItems: NameItem[], message: unknown): { ok: CacheEntry[]; error?: undefined } | { error: string; ok?: undefined };
export function priceQuote(inputTokens: number, requests: number, outPerNameEstimate: number): { input_usd: number; output_usd_estimate: number; total_usd_estimate: number };
export function costFromUsage(usage: Record<string, number>): number;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function main(argv: string[], deps: any): Promise<unknown>;
