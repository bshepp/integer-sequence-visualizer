// Type sidecar for scripts/review-sheet.mjs, same arrangement as
// build-oeis-index.d.mts: the script stays plain Node ESM, tests import it
// from TypeScript.
export interface SheetRow { key: string; where: string; en: string; zh: string; }
export interface GlossaryRow { en: string; zh: string; strict: boolean; note: string; }
export function parseTable(tsText: string): Record<string, string>;
export function parseGlossary(tsText: string): GlossaryRow[];
export function whereFor(key: string): string;
export function renderCsv(rows: SheetRow[]): string;
export function renderMarkdown(rows: SheetRow[]): string;
export function buildRows(en: Record<string, string>, zh: Record<string, string>): SheetRow[];
