// Type declarations for the handful of build-oeis-index.mjs exports that
// tests/scripts/build-oeis-index.test.ts imports. The script itself stays
// plain, untyped Node ESM per its brief ("no new npm dependencies... plain
// Node ESM script") — this sidecar exists solely so `tsc --noEmit` can
// resolve the import from a .ts test file without widening allowJs (and
// therefore JS type-checking laxness) onto the whole project.
export function readLinesFromStream(
  stream: NodeJS.ReadableStream,
  onLine: (line: string) => void,
): Promise<void>;

export function countReplacementChars(text: string): number;

export function countNonAsciiLines(text: string): number;

// Chinese-name helpers (see --names-zh in the script).
export interface NamesZhEntry { en: string; zh: string; }
export interface HandNameEntry { zh: string; en: string; note: string; }
export function loadNamesZh(text: string): Map<string, NamesZhEntry>;
export function zhNameFor(id: string, enName: string, zhMap: Map<string, NamesZhEntry>, handMap: Record<string, HandNameEntry>): string;
export function zhIndexLines(nameMap: Map<string, string>, zhMap: Map<string, NamesZhEntry>, handMap: Record<string, HandNameEntry>): string[];
export function namesZhMeta(
  nameMap: Map<string, string>, zhMap: Map<string, NamesZhEntry>, handMap: Record<string, HandNameEntry>,
  model: string, generated: string,
): { generated: string; model: string; count: number; hand_count: number; machine_count: number; license: string; notice: string };
