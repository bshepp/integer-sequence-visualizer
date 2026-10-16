# Simplified Chinese site (Part A) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Serve the whole site in Simplified Chinese at `/zh/` from the same code as the English `/`, with hand-translated names for the featured sequences, a bilingual review sheet, and the English page unchanged.

**Architecture:** One typed string table per language under `src/i18n/`, resolved by a `t()` function from the page's `<html lang>`. Vite builds two entry pages, `index.html` and `zh/index.html`, from one `main.ts`. The OEIS name layer gains an optional Chinese name per sequence, hand overrides in the repo, and a Chinese search index that falls back to the English one until Part B publishes it.

**Tech Stack:** TypeScript, Vite 8 multi-page build, Vitest 4 with jsdom, Node 22 scripts, AWS CLI for the deploy. No new runtime dependencies.

**Spec:** `docs/superpowers/specs/2026-10-15-mandarin-localisation-design.md`

**Ruling on spec §4.11:** the batch translator script (`scripts/translate-names.mjs`) moves from Part A to Plan B (`2026-10-15-mandarin-names-plan-b.md`). It shares no code with the site tasks and must be finished before 2026-10-22 either way. Everything else in §4.11 Part A is in this plan.

## Global Constraints

- Locale tag `zh-CN`, path `/zh/`, locale id `zh`. English stays at `/` with locale id `en`.
- The English page's rendered text must not change. Moving a string into `en.ts` is a no-op for the reader; a diff that alters English wording is a defect unless a task says otherwise.
- OEIS names are displayed Chinese first, English after: `素数 (The prime numbers)`; English alone when no Chinese exists. Citations, data exports, SVG metadata and filenames use the English name only.
- Terminology follows `src/i18n/glossary.zh.ts`. The OEIS is 整数数列线上大全 (OEIS), a sequence is 数列, a term is 项.
- Kept verbatim in Chinese: citation `text`, A-numbers, URLs, people's names, "Ulam", "NCurve", "SeqFan", "OEIS".
- Chinese strings use full-width punctuation （），。：；？！ between Chinese characters; half-width brackets and spaces around Latin words and numbers (`OEIS 数列`, `b 文件`, `10,000 项`).
- No automatic locale detection or redirect. The URL decides the language.
- `scripts/deploy.sh` must never use `--delete`.
- Nothing is posted anywhere on Brian's behalf. Deploying the site is authorised; changing CloudFront configuration needs Brian's yes.
- Every commit ends with the two attribution trailers the session uses.
- Run `npm test` and `npx tsc --noEmit` before every commit.

## Review Focus

1. A Chinese string whose phrasing drops a `{placeholder}` the English carries renders a sentence with the number missing. Pinned by the placeholder-parity test in Task 1.
2. Before Part B publishes `search-index.zh.txt`, the Chinese page's search must fall back to the English index and still work, not show a failed-to-load banner. Pinned in Task 10.
3. The language switch must land on the same view: `#about`, `#examples` and an engine hash all survive, and a hash present at click time (not at build time) is the one used. Pinned in Task 8.
4. A citation, a data export or an SVG export made on the Chinese page must carry the English name only, so a reference stays bibliographically stable. Pinned in Task 10.
5. A hand-translated name must apply to a bundled gallery sequence with no network at all, so the landing identity line reads Chinese on first paint. Pinned in Task 10.

---

## File structure

Created:
- `src/i18n/locale.ts` — `Locale`, `currentLocale()`, `setLocaleForTests()`, `localeTag()`, `fmtInt()`.
- `src/i18n/t.ts` — `t(key, vars?)`, `tHas()`.
- `src/i18n/en.ts` — every English string, flat map, `as const`.
- `src/i18n/zh.ts` — every Chinese string, `Record<Key, string>`.
- `src/i18n/glossary.zh.ts` — fixed term renderings, `{ en, zh, strict, note }`.
- `src/i18n/oeis-names.zh.ts` — hand translations for featured A-numbers.
- `src/i18n/names.ts` — `displayName()`, `nameZhFor()`, `applyHandNames()`.
- `src/ui/langSwitch.ts` — the link to the other locale.
- `zh/index.html` — the Chinese entry page.
- `public/zh/og-card.png` — the Chinese social card.
- `scripts/review-sheet.mjs` — bilingual review export.
- `docs/review/zh-review-sheet.md`, `docs/review/zh-review-sheet.csv` — generated.
- `tests/i18n/t.test.ts`, `tests/i18n/parity.test.ts`, `tests/i18n/names.test.ts`, `tests/i18n/glossary.test.ts`, `tests/ui/langSwitch.test.ts`, `tests/ui/zhHead.test.ts`, `tests/ui/zhPages.test.ts`, `tests/scripts/review-sheet.test.ts`, `tests/scripts/build-oeis-index-zh.test.ts`.

Modified:
- `index.html` — `hreflang` links.
- `vite.config.ts` — two inputs.
- `src/main.ts` — unchanged behaviour; no edit expected.
- `src/ui/app.ts`, `landing.ts`, `about.ts`, `sequencePanel.ts`, `paramControls.ts`, `styleControls.ts`, `comparison.ts`, `sweep.ts`, `dataTable.ts`, `exportData.ts`, `exportSvg.ts`, `exportImage.ts`, `readout.ts`, `inertModulus.ts`, `citation.ts`, `feedbackLink.ts`, `themeToggle.ts`, `explainPanel.ts`, `ogCard.ts`, `a11y.ts`, `viewport.ts` — strings → `t()`.
- `src/viz/*.ts`, `src/nullmodel/surrogates.ts`, `src/nullmodel/ladder.ts`, `src/nullmodel/ensemble.ts`, `src/viz/renderCost.ts`, `src/viz/svgSurface.ts`, `src/sequence/formula.ts`, `src/sequence/oeisClient.ts`, `src/sequence/pasteParser.ts`, `src/sequence/sequence.ts`, `src/sequence/presets.ts`, `src/examples/entries.ts` — strings → `t()`.
- `src/sequence/sequence.ts` — `nameZh?`, `nameZhSource?` on `Sequence`.
- `src/sequence/oeisClient.ts` — zh index loading, both-column search, fallback.
- `src/style.css` — `html[lang="zh-CN"]` rules.
- `public/404.html` — one Chinese line.
- `scripts/build-oeis-index.mjs` — optional `--names-zh <file>` input, zh outputs.
- `scripts/deploy.sh` — zh index upload, invalidation paths.
- `package.json` — `review-sheet` script.
- `README.md` — a "Chinese page" section.

---

### Task 1: Locale and `t()` core with parity tests

**Files:**
- Create: `src/i18n/locale.ts`, `src/i18n/t.ts`, `src/i18n/en.ts`, `src/i18n/zh.ts`
- Test: `tests/i18n/t.test.ts`, `tests/i18n/parity.test.ts`

**Interfaces:**
- Produces: `type Locale = 'en' | 'zh'`; `currentLocale(): Locale`; `setLocaleForTests(l: Locale | null): void`; `localeTag(): 'en-US' | 'zh-CN'`; `fmtInt(n: number): string`; `type Key = keyof typeof en`; `t(key: Key, vars?: Record<string, string | number>): string`; `tHas(key: string): key is Key`.
- Every later task adds keys to `en` and `zh` and is covered by the parity test written here.

- [ ] **Step 1: Write the failing tests**

`tests/i18n/t.test.ts`:

```ts
import { describe, it, expect, afterEach } from 'vitest';
import { t } from '../../src/i18n/t';
import { currentLocale, setLocaleForTests, localeTag, fmtInt } from '../../src/i18n/locale';

afterEach(() => setLocaleForTests(null));

describe('locale', () => {
  it('defaults to en outside a document', () => {
    expect(currentLocale()).toBe('en');
    expect(localeTag()).toBe('en-US');
  });
  it('can be forced for tests', () => {
    setLocaleForTests('zh');
    expect(currentLocale()).toBe('zh');
    expect(localeTag()).toBe('zh-CN');
  });
  it('formats integers with the locale tag, deterministically', () => {
    expect(fmtInt(10000)).toBe('10,000');
    setLocaleForTests('zh');
    expect(fmtInt(10000)).toBe('10,000');
  });
});

describe('t()', () => {
  it('returns the English string by default', () => {
    expect(t('app.title')).toBe('Ulam');
  });
  it('returns the Chinese string under zh', () => {
    setLocaleForTests('zh');
    expect(t('app.subtitle')).toBe('OEIS 数列可视化工具');
  });
  it('substitutes named placeholders', () => {
    expect(t('panel.bfile.loadUpTo', { n: '10,000' })).toBe('Load up to 10,000 terms (b-file)');
  });
  it('throws on a missing placeholder value rather than printing {n}', () => {
    expect(() => t('panel.bfile.loadUpTo')).toThrow(/placeholder "n"/);
  });
});
```

`tests/i18n/parity.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { en } from '../../src/i18n/en';
import { zh } from '../../src/i18n/zh';

const keys = Object.keys(en) as (keyof typeof en)[];
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();

/** Strings allowed to be identical in both languages: names, codes, URLs. */
const SAME_OK = /^(Ulam|NCurve|OEIS|SeqFan|A\d{6}|https?:\/\/\S+|[A-Za-z .,'&\-()0-9]*\d[A-Za-z .,'&\-()0-9]*)$/;

describe('en and zh carry the same keys', () => {
  it('every en key exists in zh and is non-empty', () => {
    for (const k of keys) {
      expect(typeof zh[k], `zh is missing "${k}"`).toBe('string');
      expect(zh[k].trim().length, `zh["${k}"] is empty`).toBeGreaterThan(0);
    }
  });
  it('zh has no keys en lacks', () => {
    for (const k of Object.keys(zh)) expect(k in en, `zh has stray key "${k}"`).toBe(true);
  });
  it('every key carries the same placeholders in both languages', () => {
    for (const k of keys) {
      expect(placeholders(zh[k]), `placeholders differ for "${k}"`).toEqual(placeholders(en[k]));
    }
  });
});

describe('the Chinese column is Chinese', () => {
  it('a zh string identical to its en string is a name, a code or a URL', () => {
    for (const k of keys) {
      if (zh[k] === en[k]) expect(en[k], `"${k}" is untranslated`).toMatch(SAME_OK);
    }
  });
  it('uses full-width punctuation between Chinese characters', () => {
    for (const k of keys) {
      const bad = /[一-鿿][,.;:?!][一-鿿]/.exec(zh[k]);
      expect(bad, `"${k}": half-width "${bad?.[0]}"`).toBeNull();
    }
  });
  it('a sentence-length zh string ends in full-width punctuation or a closing bracket', () => {
    for (const k of keys) {
      const s = zh[k].trim();
      if (!/[一-鿿]/.test(s) || s.length < 12) continue;
      if (/\{\w+\}$/.test(s)) continue; // ends on a value, e.g. "…{n}"
      expect(s, `"${k}" ends in half-width punctuation`).toMatch(/[。！？：；）」』…]$|[一-鿿）]$/);
    }
  });
});
```

- [ ] **Step 2: Run them to verify they fail**

Run: `npx vitest run tests/i18n`
Expected: FAIL, "Cannot find module '../../src/i18n/t'".

- [ ] **Step 3: Write the locale module**

`src/i18n/locale.ts`:

```ts
export type Locale = 'en' | 'zh';

let forced: Locale | null = null;

/**
 * One locale per page load, read from <html lang>. The entry page sets it
 * (index.html: "en", zh/index.html: "zh-CN"), so it is known before any
 * module runs. Node tests have no document and get 'en' unless a test
 * forces otherwise.
 */
export function currentLocale(): Locale {
  if (forced) return forced;
  if (typeof document === 'undefined') return 'en';
  const lang = document.documentElement.lang.toLowerCase();
  return lang.startsWith('zh') ? 'zh' : 'en';
}

/** Tests only. null restores detection. */
export function setLocaleForTests(l: Locale | null): void { forced = l; }

export function localeTag(): 'en-US' | 'zh-CN' {
  return currentLocale() === 'zh' ? 'zh-CN' : 'en-US';
}

/** Integers for prose. Explicit tag so output does not depend on the OS. */
export function fmtInt(n: number): string {
  return n.toLocaleString(localeTag());
}
```

- [ ] **Step 4: Write `en.ts`, `zh.ts` and `t.ts` with the first keys**

`src/i18n/en.ts` (the file every later task extends; keep keys grouped by area, alphabetical within an area):

```ts
/**
 * Every English string the site shows, in one place.
 *
 * Keys are `area.name`. Placeholders are `{name}` and must appear in the
 * Chinese string too (tests/i18n/parity.test.ts). Moving a string here must
 * not change it: the English page is the same page as before.
 */
export const en = {
  'app.title': 'Ulam',
  'app.subtitle': 'OEIS sequence visualizer',
  'panel.bfile.loadUpTo': 'Load up to {n} terms (b-file)',
} as const;

export type Key = keyof typeof en;
```

`src/i18n/zh.ts`:

```ts
import type { Key } from './en';

/** Simplified Chinese. Terms follow glossary.zh.ts; see docs/review/ for the review sheet. */
export const zh: Record<Key, string> = {
  'app.title': 'Ulam',
  'app.subtitle': 'OEIS 数列可视化工具',
  'panel.bfile.loadUpTo': '加载至多 {n} 项（b 文件）',
};
```

`src/i18n/t.ts`:

```ts
import { en, type Key } from './en';
import { zh } from './zh';
import { currentLocale } from './locale';

const TABLES = { en, zh } as const;

export function tHas(key: string): key is Key { return key in en; }

/** The string for `key` in the current locale, with `{name}` placeholders filled. */
export function t(key: Key, vars?: Record<string, string | number>): string {
  const s: string = TABLES[currentLocale()][key] ?? en[key];
  return s.replace(/\{(\w+)\}/g, (_, name: string) => {
    const v = vars?.[name];
    if (v === undefined) throw new Error(`t("${key}"): no value for placeholder "${name}"`);
    return String(v);
  });
}
```

- [ ] **Step 5: Run the tests**

Run: `npx vitest run tests/i18n && npx tsc --noEmit`
Expected: PASS, no type errors.

- [ ] **Step 6: Commit**

```bash
git add src/i18n tests/i18n
git commit -m "feat(i18n): locale detection, t() with placeholders, en/zh parity tests"
```

---

### Task 2: Glossary

**Files:**
- Create: `src/i18n/glossary.zh.ts`
- Test: `tests/i18n/glossary.test.ts`, extend `tests/i18n/parity.test.ts`

**Interfaces:**
- Produces: `export interface GlossaryEntry { en: string; zh: string; strict: boolean; note: string }`, `export const GLOSSARY_ZH: GlossaryEntry[]`.
- `strict: true` entries are enforced by the parity test: when the English string contains the term as a whole word, the Chinese string must contain the rendering.

- [ ] **Step 1: Write the failing test**

`tests/i18n/glossary.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { GLOSSARY_ZH } from '../../src/i18n/glossary.zh';

describe('glossary', () => {
  it('has unique English terms and non-empty Chinese renderings', () => {
    const ens = GLOSSARY_ZH.map((g) => g.en.toLowerCase());
    expect(new Set(ens).size).toBe(ens.length);
    for (const g of GLOSSARY_ZH) {
      expect(g.zh.trim().length, g.en).toBeGreaterThan(0);
      expect(g.note.trim().length, g.en).toBeGreaterThan(0);
    }
  });
  it('fixes the OEIS terms the spec names', () => {
    const by = Object.fromEntries(GLOSSARY_ZH.map((g) => [g.en, g.zh]));
    expect(by['OEIS']).toBe('整数数列线上大全');
    expect(by['sequence']).toBe('数列');
    expect(by['term']).toBe('项');
    expect(by['null model']).toBe('零模型');
  });
});
```

Add to `tests/i18n/parity.test.ts`:

```ts
import { GLOSSARY_ZH } from '../../src/i18n/glossary.zh';

describe('strict glossary terms are rendered the fixed way', () => {
  for (const g of GLOSSARY_ZH.filter((g) => g.strict)) {
    it(`"${g.en}" → "${g.zh}"`, () => {
      const re = new RegExp(`\\b${g.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?\\b`, 'i');
      for (const k of keys) {
        if (re.test(en[k])) expect(zh[k], `"${k}" should contain "${g.zh}"`).toContain(g.zh);
      }
    });
  }
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run tests/i18n/glossary.test.ts`
Expected: FAIL, module not found.

- [ ] **Step 3: Write the glossary**

`src/i18n/glossary.zh.ts`. Strict terms are the ones a reader meets as labels; prose terms stay non-strict so a sentence can be rephrased.

```ts
export interface GlossaryEntry { en: string; zh: string; strict: boolean; note: string }

/**
 * Fixed renderings. The hand translations, the review sheet and Plan B's
 * batch translator all read this list, so the featured names and the bulk
 * index agree. "OEIS" and "数列" follow oeis.org/?language=chineseS.
 */
export const GLOSSARY_ZH: GlossaryEntry[] = [
  { en: 'OEIS', zh: '整数数列线上大全', strict: false, note: "The OEIS's own Chinese name on its lookup page; shown as 整数数列线上大全 (OEIS) on first mention, OEIS after." },
  { en: 'sequence', zh: '数列', strict: false, note: 'Not 序列: 数列 is the OEIS and textbook term for a number sequence.' },
  { en: 'integer sequence', zh: '整数数列', strict: true, note: 'Matches the OEIS name.' },
  { en: 'term', zh: '项', strict: false, note: 'a(n) is the n-th 项.' },
  { en: 'terms', zh: '项', strict: false, note: 'No plural; counts read 10,000 项.' },
  { en: 'A-number', zh: 'A 编号', strict: true, note: 'Kept as a code with a space before the Latin letter.' },
  { en: 'b-file', zh: 'b 文件', strict: true, note: 'The OEIS file of extended terms; keep the lowercase b.' },
  { en: 'offset', zh: '偏移量', strict: true, note: 'OEIS offset field.' },
  { en: 'keyword', zh: '关键词', strict: true, note: 'OEIS keyword field and the search box label.' },
  { en: 'null model', zh: '零模型', strict: true, note: 'Standard statistics term; never 空模型.' },
  { en: 'surrogate', zh: '替代序列', strict: false, note: 'A generated stand-in for the sequence; 序列 here because it is a generic signal, not an OEIS 数列.' },
  { en: 'permutation', zh: '置换', strict: true, note: 'The permutation null: 置换零模型.' },
  { en: 'difference', zh: '差分', strict: false, note: 'Difference surrogate 差分替代; the differences view 差分图.' },
  { en: 'matched', zh: '匹配', strict: false, note: 'Matched-random surrogate 匹配随机替代.' },
  { en: 'shuffle', zh: '打乱', strict: false, note: 'Verb for randomising order; 洗牌 is reserved for the Reshuffle button.' },
  { en: 'Reshuffle', zh: '重新洗牌', strict: true, note: 'Button label.' },
  { en: 'Sweep', zh: '参数扫描', strict: true, note: 'The parameter sweep tool.' },
  { en: 'ensemble', zh: '样本集', strict: false, note: 'The set of null draws; 系综 is physics jargon.' },
  { en: 'band', zh: '区间', strict: false, note: 'The null band is the 零模型区间.' },
  { en: 'seed', zh: '随机种子', strict: true, note: 'The mulberry32 seed shown in the null bar.' },
  { en: 'statistic', zh: '统计量', strict: true, note: 'The measured number.' },
  { en: 'verdict', zh: '判定', strict: false, note: 'The gallery tag.' },
  { en: 'worked example', zh: '实例分析', strict: false, note: 'A measured gallery entry.' },
  { en: 'trend', zh: '趋势', strict: true, note: '' },
  { en: 'step', zh: '步长', strict: false, note: 'The difference between consecutive terms.' },
  { en: 'residue', zh: '余数', strict: true, note: 'a(n) mod m.' },
  { en: 'modulus', zh: '模数', strict: true, note: 'The m in mod m.' },
  { en: 'angle', zh: '角度', strict: true, note: '' },
  { en: 'median', zh: '中位数', strict: false, note: '' },
  { en: 'longest run', zh: '最长游程', strict: true, note: 'Run of identical terms.' },
  { en: 'alternation', zh: '交替率', strict: true, note: 'The alternation statistic.' },
  { en: 'switch rate', zh: '切换率', strict: true, note: '' },
  { en: 'autocorrelation', zh: '自相关', strict: true, note: 'View name.' },
  { en: 'histogram', zh: '直方图', strict: true, note: 'View name.' },
  { en: 'scatter', zh: '散点图', strict: true, note: 'View name.' },
  { en: 'Ulam spiral', zh: '乌拉姆螺旋', strict: true, note: 'View name; the standard Chinese rendering of Ulam.' },
  { en: 'turtle', zh: '海龟图', strict: false, note: 'Turtle graphics view.' },
  { en: 'polyarc', zh: '多弧曲线', strict: true, note: "NCurve's curve of arcs; view name 多弧曲线." },
  { en: 'digit walk', zh: '数字游走', strict: true, note: 'View name.' },
  { en: 'mod grid', zh: '模网格', strict: true, note: 'View name.' },
  { en: 'swept area', zh: '扫过面积', strict: true, note: 'View name.' },
  { en: 'prime numbers', zh: '素数', strict: true, note: 'Mainland usage; not 质数 on this site.' },
  { en: 'Fibonacci numbers', zh: '斐波那契数', strict: true, note: '' },
  { en: 'Kolakoski sequence', zh: '科拉科斯基数列', strict: true, note: '' },
  { en: 'Thue-Morse', zh: '图厄－摩斯', strict: false, note: 'Full-width dash between the names.' },
  { en: 'partition', zh: '分拆', strict: false, note: 'Integer partitions 整数分拆.' },
  { en: 'divisor', zh: '因数', strict: false, note: '' },
  { en: 'fold', zh: '折', strict: false, note: 'The fold count of a closed curve; n 折.' },
  { en: 'theme', zh: '主题', strict: false, note: 'Light/dark theme 浅色／深色主题.' },
];
```

- [ ] **Step 4: Run the tests**

Run: `npx vitest run tests/i18n && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/i18n/glossary.zh.ts tests/i18n
git commit -m "feat(i18n): Chinese glossary with strict-term enforcement"
```

---

### Task 3: Engine chrome strings in `app.ts`

**Files:**
- Modify: `src/ui/app.ts` (every string literal a user can see), `src/i18n/en.ts`, `src/i18n/zh.ts`
- Test: `tests/ui/zhPages.test.ts` (new), existing `tests/ui/ui.test.ts` stays green

**Interfaces:**
- Consumes: `t`, `fmtInt` from Task 1.
- Produces: keys with prefixes `app.`, `nav.`, `notice.`, `error.`, `export.`, `explain.`, `null.` in `en.ts`.

Procedure for this and every migration task (4–7): for each user-visible literal in the file, add a key to `en.ts` with the exact current English, add the Chinese to `zh.ts`, and replace the literal with `t('key')` or `t('key', { ... })`. Template literals with numbers become placeholders; `n.toLocaleString()` becomes `fmtInt(n)`. Comments stay where they are. Strings that are not user-visible (class names, hash keys, ids, console text) do not move.

- [ ] **Step 1: Inventory the literals**

Run: `grep -nE "textContent = |setAttribute\('aria-label'|showNotice\(|showError\(|placeholder = |\.title = |append\('|\`[^\`]*[a-z]{3,} [a-z]{2,}[^\`]*\`" src/ui/app.ts | wc -l`
Expected: around 70 lines. Work through them top to bottom.

- [ ] **Step 2: Write the failing zh page test**

`tests/ui/zhPages.test.ts`:

```ts
// @vitest-environment jsdom
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { setLocaleForTests } from '../../src/i18n/locale';

// Modules read the locale when they build DOM, so forcing it before the
// dynamic import is enough; entries.ts (Task 7) also reads it at load.
beforeAll(() => { setLocaleForTests('zh'); document.documentElement.lang = 'zh-CN'; });
afterAll(() => { setLocaleForTests(null); document.documentElement.lang = ''; });

describe('the engine under zh', () => {
  it('renders the header in Chinese', async () => {
    const { mountApp } = await import('../../src/ui/app');
    const root = document.createElement('div');
    document.body.appendChild(root);
    mountApp(root);
    expect(root.querySelector('.app-subtitle')!.textContent).toBe('OEIS 数列可视化工具');
    expect(root.querySelector('.app-tagline')!.textContent).toMatch(/数列/);
    const nav = [...root.querySelectorAll('.header-nav-button')].map((b) => b.textContent);
    expect(nav).toEqual(['实例分析', '关于']);
    expect(root.querySelector('.skip-link')!.textContent).toBe('跳到可视化区域');
  });
});
```

Run: `npx vitest run tests/ui/zhPages.test.ts`
Expected: FAIL on the subtitle assertion (still English).

- [ ] **Step 3: Migrate the header block** (lines 90–135 of `app.ts`)

```ts
skip.textContent = t('app.skip');
// ...
title.textContent = t('app.title');
subtitle.textContent = t('app.subtitle');
tagline.textContent = t('app.tagline');
headerNav.setAttribute('aria-label', t('nav.pages'));
navExamples.textContent = t('nav.examples');
navAbout.textContent = t('nav.about');
```

with keys:

```ts
'app.skip': 'Skip to the visualization',
'app.tagline': 'Render an integer sequence, then measure how much of the picture comes from the numbers and how much from the way it is drawn.',
'nav.pages': 'Pages',
'nav.examples': 'Worked examples',
'nav.about': 'About',
```

```ts
'app.skip': '跳到可视化区域',
'app.tagline': '绘制一个整数数列，然后测量图中有多少来自数字本身，有多少来自绘制方式。',
'nav.pages': '页面',
'nav.examples': '实例分析',
'nav.about': '关于',
```

- [ ] **Step 4: Migrate the rest of `app.ts`**

Work down the inventory. Representative conversions, which set the pattern for the whole file:

```ts
// before
o.textContent = `${v.family} · ${v.name}`;
// after: families are keys too
o.textContent = `${t(`viz.family.${v.family}` as Key)} · ${v.name}`;

// before
explainBtn.setAttribute('aria-label', `What is the ${current.name} view?`);
// after
explainBtn.setAttribute('aria-label', t('explain.whatIs', { name: current.name }));

// before
showNotice(`${viz.name} works best with at least ${viz.minTerms} terms (loaded: ${view.length}).`);
// after
showNotice(t('notice.minTerms', { name: viz.name, min: viz.minTerms, loaded: view.length }));

// before
showNotice(`Saved ${(bytes / 1e6).toFixed(1)} MB of SVG, ${elements.toLocaleString()} elements. ` + ...)
// after
showNotice(t('export.svgSaved', { mb: (bytes / 1e6).toFixed(1), n: fmtInt(elements) }) + ...)
```

Keys for those four:

```ts
'viz.family.grid': 'grid', 'viz.family.trajectory': 'trajectory', 'viz.family.stats': 'stats', 'viz.family.basic': 'basic',
'explain.whatIs': 'What is the {name} view?',
'notice.minTerms': '{name} works best with at least {min} terms (loaded: {loaded}).',
'export.svgSaved': 'Saved {mb} MB of SVG, {n} elements. ',
```

```ts
'viz.family.grid': '网格', 'viz.family.trajectory': '轨迹', 'viz.family.stats': '统计', 'viz.family.basic': '基础',
'explain.whatIs': '什么是{name}视图？',
'notice.minTerms': '{name}至少需要 {min} 项才有意义（当前已加载 {loaded} 项）。',
'export.svgSaved': '已保存 {mb} MB 的 SVG，共 {n} 个元素。',
```

The identity line (`app.ts:1235`) becomes `t('identity.terms', { who, n: fmtInt(seq.terms.length) })` with en `'{who} · {n} terms'` and zh `'{who} · {n} 项'`. The `real - ` / `… null` captions in `landing.ts` get the same keys in Task 6.

- [ ] **Step 5: Run everything**

Run: `npm test && npx tsc --noEmit`
Expected: PASS, including the zh page test and the untouched English suite.

- [ ] **Step 6: Commit**

```bash
git add src/ui/app.ts src/i18n tests/ui/zhPages.test.ts
git commit -m "feat(i18n): move the engine chrome strings into the string table"
```

---

### Task 4: Panel, controls, exports and small UI modules

**Files:**
- Modify: `src/ui/sequencePanel.ts`, `paramControls.ts`, `styleControls.ts`, `comparison.ts`, `sweep.ts`, `dataTable.ts`, `exportData.ts`, `exportSvg.ts`, `exportImage.ts`, `readout.ts`, `inertModulus.ts`, `citation.ts`, `feedbackLink.ts`, `themeToggle.ts`, `explainPanel.ts`, `a11y.ts`, `viewport.ts`, `messages.ts` (only if it has text), `src/i18n/en.ts`, `src/i18n/zh.ts`
- Test: extend `tests/ui/zhPages.test.ts`

**Interfaces:**
- Consumes: `t`, `fmtInt`.
- Produces: key prefixes `panel.`, `search.`, `preset.`, `param.`, `style.`, `compare.`, `sweep.`, `table.`, `export.`, `readout.`, `theme.`, `feedback.`, `cite.`.
- `FEEDBACK_LABEL` stays exported from `feedbackLink.ts` as `en['feedback.label']` for the tests that import it; the link renders `t('feedback.label')`.

- [ ] **Step 1: Extend the failing test**

```ts
  it('renders the load panel in Chinese', async () => {
    const { mountApp } = await import('../../src/ui/app');
    const root = document.createElement('div');
    document.body.appendChild(root);
    mountApp(root);
    const text = root.textContent ?? '';
    expect(text).toContain('加载数列');
    expect(text).toContain('按关键词搜索 OEIS');
    expect(text).toMatch(/加载至多 [\d,]+ 项（b 文件）/);
    expect(root.querySelector('.theme-toggle')!.textContent).toMatch(/^(浅色|深色)$/);
    expect(root.querySelector('.feedback-link, [class$="feedback-link"]')!.textContent).toBe('报告问题或提出建议');
  });
```

Run: `npx vitest run tests/ui/zhPages.test.ts`
Expected: FAIL on 加载数列.

- [ ] **Step 2: Migrate each file**

Fixed renderings for the labels a reader meets first (add every other literal the same way):

| key | en | zh |
|---|---|---|
| `panel.load` | Load Sequence | 加载数列 |
| `panel.aNumberPlaceholder` | A000045 | A000045 |
| `search.label` | Search OEIS by keyword | 按关键词搜索 OEIS |
| `search.placeholder` | e.g. partition numbers | 例如：分拆数 |
| `search.button` | Search | 搜索 |
| `search.loading` | Loading search index… | 正在加载搜索索引…… |
| `search.matches.one` | 1 match | 1 个匹配 |
| `search.matches.many` | {n} matches | {n} 个匹配 |
| `panel.pastePlaceholder` | Paste terms: 0, 1, 1, 2, 3, 5, … | 粘贴各项：0, 1, 1, 2, 3, 5, …… |
| `panel.loadPasted` | Load pasted | 加载粘贴的数列 |
| `panel.formulaPlaceholder` | Formula in n, e.g. n*n + n + 41 | 关于 n 的公式，例如 n*n + n + 41 |
| `panel.generate` | Generate | 生成 |
| `panel.bfile.load` | Load terms (b-file) | 加载更多项（b 文件） |
| `panel.bfile.hint` | Most sequences only get interesting with more terms - this fetches the full list from OEIS. | 大多数数列要有更多项才显出意思——这会从 OEIS 获取完整列表。 |
| `panel.bfile.pending` | Not fetched yet - press the button above. | 尚未获取——请按上方按钮。 |
| `panel.bfile.capped` | Capped at {n} - the b-file holds more. Raise the cap to fetch further. | 已截断到 {n} 项——b 文件还有更多。调高上限可继续获取。 |
| `panel.bfile.complete` | That is every term in the b-file. Raising the cap will not fetch more. | 这已是 b 文件的全部项。调高上限不会获取更多。 |
| `panel.bfile.cap` | Maximum terms to fetch | 获取项数上限 |
| `panel.bfile.loadFirst` | Load an OEIS sequence first | 请先加载一个 OEIS 数列 |
| `panel.meta` | {n} terms · {source} | {n} 项 · {source} |
| `theme.light` | Light | 浅色 |
| `theme.dark` | Dark | 深色 |
| `theme.switchTo` | Switch to the {name} theme | 切换到{name}主题 |
| `feedback.label` | Report a problem or make a suggestion | 报告问题或提出建议 |
| `cite.subject` | {a} ({name}) | {a} ({name}) |

`search.matches`: replace the inline plural with `hits.length === 1 ? t('search.matches.one') : t('search.matches.many', { n: hits.length })`.

Preset labels (`presets.ts` is in Task 5) are rendered in `sequencePanel.ts` line ~76 with `p.label`; leave that line, Task 5 changes what `label` holds.

- [ ] **Step 3: Run everything**

Run: `npm test && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/ui src/i18n tests/ui/zhPages.test.ts
git commit -m "feat(i18n): panel, controls, exports and small UI modules read the string table"
```

---

### Task 5: Visualizers, null models, sequence sources, presets

**Files:**
- Modify: `src/viz/polyarc.ts`, `ulamSpiral.ts`, `digitWalk.ts`, `turtle.ts`, `scatter.ts`, `autocorrelation.ts`, `modGrid.ts`, `differences.ts`, `histogram.ts`, `overlap.ts`, `sweptArea.ts` (whichever carry `name`, `explain`, param labels, option labels), `src/viz/renderCost.ts`, `src/viz/svgSurface.ts`, `src/nullmodel/surrogates.ts`, `ladder.ts`, `ensemble.ts`, `bands.ts`, `src/sequence/formula.ts`, `oeisClient.ts`, `pasteParser.ts`, `sequence.ts`, `presets.ts`, `src/i18n/en.ts`, `src/i18n/zh.ts`
- Test: `tests/viz/registry.test.ts` (existing, stays green), extend `tests/ui/zhPages.test.ts`

**Interfaces:**
- Produces: keys `viz.<id>.name`, `viz.<id>.short`, `viz.<id>.long`, `viz.<id>.param.<paramId>`, `viz.<id>.option.<paramId>.<value>`; `null.<surrogate>.name`, `null.<surrogate>.desc`; `cost.*`; `formula.error.*`; `oeis.error.*`; `paste.error.*`; `preset.<aNumber>` for preset labels.
- Visualizer objects keep the same fields; `name: t('viz.polyarc.name')` evaluated at module load. Select options keep their English `value` strings (they live in URLs); only the displayed label changes, so `ParamSpec` for `select` gains `optionLabels?: Record<string, string>` filled from `t()`, and `paramControls.ts` renders `spec.optionLabels?.[v] ?? v`.

- [ ] **Step 1: Extend the failing test**

```ts
  it('names the visualizers and surrogates in Chinese', async () => {
    const { registerAll } = await import('../../src/viz/all');
    const { getVisualizer, clearRegistry } = await import('../../src/viz/registry');
    clearRegistry(); registerAll();
    expect(getVisualizer('polyarc').name).toBe('多弧曲线');
    expect(getVisualizer('ulam').name).toBe('乌拉姆螺旋');
    expect(getVisualizer('polyarc').explain.short.length).toBeGreaterThan(4);
    const { PRESETS } = await import('../../src/sequence/presets');
    const zipper = PRESETS.find((p) => p.aNumber === 'A039685')!;
    expect(zipper.label).toBe('拉链 (Zipper)');
    expect(PRESETS.find((p) => p.aNumber === 'A001571')!.label).toBe('A001571');
  });
```

The nine visualizer ids are `autocorr`, `differences`, `digitwalk`, `histogram`, `modgrid`, `polyarc`, `scatter`, `turtle`, `ulam`.

- [ ] **Step 2: Migrate the visualizers**

Pattern in each view module:

```ts
import { t } from '../i18n/t';

export const polyarcViz: Visualizer = {
  id: 'polyarc',
  name: t('viz.polyarc.name'),
  family: 'trajectory',
  explain: { short: t('viz.polyarc.short'), long: t('viz.polyarc.long') },
  params: [
    { kind: 'number', id: 'angle', label: t('viz.polyarc.param.angle'), default: 30, min: 1, max: 120, step: 1 },
    // ...
    { kind: 'select', id: 'turn', label: t('viz.polyarc.param.turn'), default: 'ncurve', options: ['ncurve', 'maths'],
      optionLabels: { ncurve: t('viz.polyarc.option.turn.ncurve'), maths: t('viz.polyarc.option.turn.maths') } },
  ],
  // ...
};
```

View names, fixed by the glossary: polyarc 多弧曲线, Ulam spiral 乌拉姆螺旋, digit walk 数字游走, turtle 海龟图, scatter 散点图, autocorrelation 自相关, mod grid 模网格, differences 差分图, histogram 直方图, swept area 扫过面积, overlap 重叠图 (if it has a name). The `long` texts are the 508 descriptions: translate them in full, keeping every formula and parameter name.

Surrogate names: permutation 置换, difference 差分, matched 匹配随机. Their descriptions in `surrogates.ts` (the 333 words) become `null.<id>.desc`.

Errors thrown with user-facing messages (`formula.ts`, `pasteParser.ts`, `oeisClient.ts` such as `OEIS data request failed (HTTP {status}).` and `Failed to load the OEIS search index (HTTP {status}).`) become `t()` calls with placeholders; thrown `Error` messages reach the banner unchanged, so this is where they are translated.

Presets: `label: bilingual('拉链', 'Zipper')` where

```ts
import { currentLocale } from '../i18n/locale';
/** Nicknames follow the OEIS-name rule: Chinese first, English in brackets, English alone on the English page. */
const bilingual = (zh: string, en: string): string => currentLocale() === 'zh' ? `${zh} (${en})` : en;
```

All 27 preset labels. A label that is an A-number stays a bare A-number on both pages:

| aNumber | en label | zh |
|---|---|---|
| A000376 | French curve | 曲线板 |
| A000464 | Pie crust | 派皮 |
| A000828 | Propeller | 螺旋桨 |
| A001051 | Tire | 轮胎 |
| A001553 | Saw blade | 锯片 |
| A001571 | A001571 | (bare) |
| A001603 | A001603 | (bare) |
| A019488 | Sloane's find | 斯隆的发现 |
| A039188 | Record disc | 唱片 |
| A039685 | Zipper | 拉链 |
| A039970 | Slinky | 弹簧圈 |
| A000045 | Fibonacci | 斐波那契 |
| A000040 | Primes | 素数 |
| A005132 | Recamán | 雷卡曼 |
| A000002 | Kolakoski | 科拉科斯基 |
| A001511 | Ruler | 标尺 |
| A005811 | Binary runs | 二进制游程 |
| A000120 | Binary weight | 二进制权重 |
| A010060 | Thue–Morse | 图厄－摩斯 |
| A003849 | Fibonacci word | 斐波那契词 |
| A006337 | Beatty/√2 | 比蒂／√2 |
| A004718 | Per Nørgård's | 诺尔高 |
| A002487 | Stern | 斯特恩 |
| A000041 | Partitions | 分拆数 |
| A000108 | Catalan | 卡特兰 |
| A007318 | Pascal's | 帕斯卡 |

- [ ] **Step 3: Run everything**

Run: `npm test && npx tsc --noEmit`
Expected: PASS. `tests/viz/registry.test.ts` and `explain.test.ts` still see English under the default locale.

- [ ] **Step 4: Commit**

```bash
git add src/viz src/nullmodel src/sequence src/ui/paramControls.ts src/i18n tests
git commit -m "feat(i18n): visualizer, null-model, source and preset text read the string table"
```

---

### Task 6: Landing page

**Files:**
- Modify: `src/ui/landing.ts`, `src/i18n/en.ts`, `src/i18n/zh.ts`
- Test: extend `tests/ui/zhPages.test.ts`; `tests/ui/landing.test.ts` and `copy.test.ts` stay green

**Interfaces:**
- `HEADLINE` stays exported and equals `en['landing.headline']` (the copy test pins `index.html` to it). The h1 renders `t('landing.headline')`.
- Add `export const HEADLINE_ZH = zh['landing.headline']` for the zh head test in Task 8.
- `VERDICT_LABEL` becomes a function `verdictLabel(v)` returning `t(`verdict.${v}` as Key)`.
- Keys: `landing.*`, `verdict.*`, `identity.real`, `identity.null`.

- [ ] **Step 1: Extend the failing test**

```ts
  it('renders the landing in Chinese with the headline and verdict tags', async () => {
    const { buildLanding } = await import('../../src/ui/landing');
    const el = buildLanding({ onOpen() {}, onPick() {}, onAbout() {} });
    expect(el.querySelector('h1.landing-title')!.textContent).toBe('图中哪一部分才是数列？');
    expect(el.querySelector('.landing-open')!.textContent).toBe('打开完整引擎');
    const tags = [...el.querySelectorAll('.verdict')].map((e) => e.textContent);
    expect(tags.length).toBeGreaterThan(3);
    for (const tag of tags) expect(tag).toMatch(/[一-鿿]/);
    expect(el.querySelector('.hero-counts-label')!.textContent).toBe('用这么多素数绘制');
  });
```

- [ ] **Step 2: Migrate**

Fixed renderings:

| key | en | zh |
|---|---|---|
| `landing.headline` | Which part of the picture is the sequence? | 图中哪一部分才是数列？ |
| `landing.lede` | Integer sequences make beautiful pictures. Every pattern you see is really there; the question is which of them belong to the sequence and which to the way it is drawn. | 整数数列能画出美丽的图像。你看到的每一个图案都确实存在；问题在于，其中哪些属于数列，哪些属于绘制它的方式。 |
| `landing.credit.before` | Prompted by  | 缘起于 |
| `landing.credit.after` | , George Whale's OEIS curve visualizer, and the question he asked about it on the SeqFan mailing list. | ——George Whale 的 OEIS 曲线可视化工具——以及他在 SeqFan 邮件列表上就此提出的问题。 |
| `landing.open` | Open the full engine | 打开完整引擎 |
| `landing.about` | About & citations | 关于与参考文献 |
| `landing.drawWith` | Draw it with | 用这么多素数绘制 |
| `landing.primesUnit` | primes | （个） |
| `landing.heroNote.inline` | {n} primes - all the OEIS publishes inline - drawn in {ms} ms. | {n} 个素数——OEIS 页面内列出的全部——绘制耗时 {ms} 毫秒。 |
| `landing.heroNote.more` | {n} primes, drawn in {ms} ms. A longer walk is fitted smaller, so every coil shrinks: detail goes down, not up. The write-up below describes the {base}-term drawing. | {n} 个素数，绘制耗时 {ms} 毫秒。路径越长，缩放越小，每个线圈都随之变小：细节减少而非增加。下文说明的是 {base} 项的图。 |
| `landing.heroNote.drawing` | Drawing {n} primes... | 正在绘制 {n} 个素数…… |
| `landing.openHero` | Open {title} in the engine | 在引擎中打开{title} |
| `landing.openHeroAt` | Open {title}, {n} terms, in the engine | 在引擎中打开{title}（{n} 项） |
| `landing.heroAlt` | {title}. {caption} | {title}。{caption} |
| `landing.heroAltAt` | {title}, {n} terms. {caption} | {title}（{n} 项）。{caption} |
| `landing.countsLabel` | Redraw the hero with this many primes | 用这么多素数重绘主图 |
| `landing.countAria` | {n} primes | {n} 个素数 |
| `landing.strip.worked` | More worked examples: click any to open it in the engine | 更多实例分析：点击任一幅在引擎中打开 |
| `landing.strip.thread` | From the SeqFan thread: named, drawn, and never tested | 来自 SeqFan 讨论串：有名字、有图，但从未检验 |
| `landing.thread.before` | Sequences Bill McEachen picked out of  | Bill McEachen 从 |
| `landing.thread.after` |  and named, drawn at the settings NCurve printed on his own images. Each opens with a null model beside it, and nobody has run one yet - so you can be the first. | 中挑出并命名的数列，按 NCurve 印在他图上的设置绘制。每一幅打开时旁边都有一个零模型，而还没有人跑过——所以你可以做第一个。 |
| `landing.attribution.before` | Sequence data from  | 数列数据来自 |
| `landing.attribution.oeis` | The On-Line Encyclopedia of Integer Sequences | The On-Line Encyclopedia of Integer Sequences（整数数列线上大全） |
| `landing.attribution.middle` | ®, © OEIS Foundation Inc., used under  | ®，© OEIS Foundation Inc.，依 |
| `landing.attribution.after` | . | 许可使用。 |
| `verdict.survives-steps` | Survives all three nulls | 三种零模型均无法复现 |
| `verdict.explained-by-steps` | Explained by its steps | 可由步长解释 |
| `verdict.explained-by-trend` | Explained by its trend | 可由趋势解释 |
| `verdict.untestable` | No null can test it | 没有零模型能检验它 |
| `verdict.foregone` | Rejection was guaranteed | 拒绝是必然的 |
| `verdict.open` | Not yet measured | 尚未测量 |
| `identity.real` | real - {identity} | 真实 - {identity} |
| `identity.null` | {surrogate} null | {surrogate}零模型 |

In the hero count row, under zh the unit label after the buttons must not read "primes" twice; `landing.drawWith` already says 素数, so `landing.primesUnit` becomes `（个）`. The `NOTE_MAX_CHARS` test still applies; Chinese notes are shorter in characters.

`caption(`real - ${identity}`, 8)` → `caption(t('identity.real', { identity }), 8)`; `caption(`${entry.state.surrogate} null`, …)` → `caption(t('identity.null', { surrogate: t(`null.${entry.state.surrogate}.name` as Key) }), …)`.

- [ ] **Step 3: Run everything**

Run: `npm test && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/ui/landing.ts src/i18n tests
git commit -m "feat(i18n): landing page reads the string table"
```

---

### Task 7: Gallery essays and the About page

**Files:**
- Modify: `src/examples/entries.ts`, `src/ui/about.ts`, `src/i18n/en.ts`, `src/i18n/zh.ts`
- Test: extend `tests/ui/zhPages.test.ts`; `tests/examples/*.test.ts`, `tests/ui/copy.test.ts`, `tests/ui/credit.test.ts`, `tests/ui/citation.test.ts` stay green

**Interfaces:**
- `ExampleEntry.title|caption|body` stay plain string fields, filled at module load: `title: t('example.primes-polyarc.title')`.
- About keys: `about.title`, `about.who.*`, `about.section.*`, `about.p.<section>.<n>`, `about.cite.<n>.note`, `about.repo`, `about.thread`, `about.build.*`, `about.attribution.*`.
- `CITATIONS[i].text` stays verbatim; `note` becomes `t('about.cite.<n>.note')`.
- Add the licence sentence for Part B now (it is true once the names ship and harmless before): key `about.namesZh` rendered only under zh, in the Credit section: 本站的中文数列名称为机器翻译（Claude Opus 5.5），并非 OEIS 的译文；以英文原名为准。中文名称同样依 CC BY-SA 4.0 许可提供。 The English page does not render this paragraph.

- [ ] **Step 1: Extend the failing test**

```ts
  it('renders the gallery essays and the About page in Chinese', async () => {
    const { EXAMPLES } = await import('../../src/examples/entries');
    for (const e of EXAMPLES) {
      expect(e.title, e.id).toMatch(/[一-鿿]/);
      expect(e.caption, e.id).toMatch(/[一-鿿]/);
      expect(e.body.length, e.id).toBeGreaterThan(40);
    }
    const { buildAbout } = await import('../../src/ui/about');
    const el = buildAbout({ onExamples() {}, onEngine() {} });
    expect(el.querySelector('h1.about-title')!.textContent).toBe('关于 Ulam');
    expect(el.textContent).toContain('整数数列线上大全');
    expect(el.textContent).toContain('机器翻译');
    // Citations are bibliographic and stay exactly as published.
    expect(el.querySelector('.citation-text')!.textContent).toMatch(/Sloane/);
  });
```

- [ ] **Step 2: Migrate `entries.ts`**

For each of the 18 entries, three keys. The English values are the current literals, byte for byte. The Chinese bodies are full translations that keep every number, A-number, percentage, degree value and band (e.g. "66.4%", "-0.933", "45.7% 到 54.1%", "4 × 73 = 292 度") exactly, and render statistics by the glossary (最长游程, 交替率, 切换率). Register: explanatory, first person plural where the English says "we", 你 for "you".

- [ ] **Step 3: Migrate `about.ts`**

`PARA(t('about.p.question.1'))` and so on, one key per paragraph in document order. Section headings: The question 问题, The method 方法, How the randomness works 随机性如何运作, Citations 参考文献, Credit 致谢, How it was built 构建方式. `about.title`: 关于 Ulam. The two opening paragraphs about Stanisław Ulam are translated; his name renders 斯塔尼斯瓦夫·乌拉姆 (Stanislaw Ulam) on first mention.

Under zh only, after `about.p.credit.2`, append `PARA(t('about.namesZh'))` guarded by `if (currentLocale() === 'zh')`. The English key exists (parity) with the English wording "Chinese sequence names on the Chinese page are machine translations (Claude Opus 5.5), not OEIS text; the English name is authoritative. They are licensed CC BY-SA 4.0 as well." but is never rendered on the English page.

- [ ] **Step 4: Run everything**

Run: `npm test && npx tsc --noEmit`
Expected: PASS. If `copy.test.ts`'s banned-phrase scan trips on `en.ts`, the English was changed in transit: restore the exact original wording.

- [ ] **Step 5: Commit**

```bash
git add src/examples/entries.ts src/ui/about.ts src/i18n tests
git commit -m "feat(i18n): gallery essays and About page in both languages"
```

---

### Task 8: Two entry pages, language switch, head tests, 404

**Files:**
- Create: `zh/index.html`, `src/ui/langSwitch.ts`, `tests/ui/langSwitch.test.ts`, `tests/ui/zhHead.test.ts`
- Modify: `index.html`, `vite.config.ts`, `src/ui/app.ts` (header nav), `src/ui/landing.ts` (nav), `src/ui/about.ts` (page-nav), `public/404.html`, `src/style.css` (`.lang-switch`)

**Interfaces:**
- Produces: `buildLangSwitch(): HTMLAnchorElement` with class `lang-switch`, `hreflang` and `lang` attributes set to the target locale, text 中文 on en and English on zh, `href` = other base + current hash, refreshed on `hashchange` and on `click`.
- `otherLocaleHref(hash: string, locale = currentLocale()): string` exported for tests: `('#about', 'en') → '/zh/#about'`, `('#about', 'zh') → '/#about'`, `('', 'en') → '/zh/'`.

- [ ] **Step 1: Write the failing tests**

`tests/ui/langSwitch.test.ts`:

```ts
// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { buildLangSwitch, otherLocaleHref } from '../../src/ui/langSwitch';
import { setLocaleForTests } from '../../src/i18n/locale';

afterEach(() => { setLocaleForTests(null); location.hash = ''; });

describe('otherLocaleHref', () => {
  it('maps en to /zh/ and zh to / with the hash kept', () => {
    expect(otherLocaleHref('#about', 'en')).toBe('/zh/#about');
    expect(otherLocaleHref('#seq=A000002&viz=turtle', 'zh')).toBe('/#seq=A000002&viz=turtle');
    expect(otherLocaleHref('', 'en')).toBe('/zh/');
    expect(otherLocaleHref('#examples', 'zh')).toBe('/#examples');
  });
});

describe('buildLangSwitch', () => {
  it('reads 中文 on the English page and points at /zh/', () => {
    const a = buildLangSwitch();
    expect(a.textContent).toBe('中文');
    expect(a.getAttribute('hreflang')).toBe('zh-CN');
    expect(a.getAttribute('lang')).toBe('zh-CN');
    expect(a.getAttribute('href')).toBe('/zh/');
  });
  it('reads English on the Chinese page', () => {
    setLocaleForTests('zh');
    const a = buildLangSwitch();
    expect(a.textContent).toBe('English');
    expect(a.getAttribute('hreflang')).toBe('en');
    expect(a.getAttribute('href')).toBe('/');
  });
  it('uses the hash present at click time, not at build time', () => {
    const a = buildLangSwitch();
    location.hash = '#about';
    a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(a.getAttribute('href')).toBe('/zh/#about');
  });
});
```

`tests/ui/zhHead.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { HEADLINE_ZH } from '../../src/ui/landing';

const root = resolve(__dirname, '../..');
const en = readFileSync(resolve(root, 'index.html'), 'utf8');
const zh = readFileSync(resolve(root, 'zh/index.html'), 'utf8');

describe('zh/index.html head', () => {
  it('declares the locale and its own metadata', () => {
    expect(zh).toContain('<html lang="zh-CN">');
    expect(zh).toContain('<title>Ulam - ' + HEADLINE_ZH);
    expect(zh).toContain('og:title" content="Ulam - ' + HEADLINE_ZH);
    expect(zh).toContain('og:url" content="https://ulam.briansheppard.com/zh/"');
    expect(zh).toContain('og:image" content="https://ulam.briansheppard.com/zh/og-card.png"');
    expect(zh).toContain('og:locale" content="zh_CN"');
    expect(zh).toContain('<script type="module" src="/src/main.ts">');
  });
  it('both pages carry the hreflang pair and x-default', () => {
    for (const html of [en, zh]) {
      expect(html).toContain('rel="alternate" hreflang="en" href="https://ulam.briansheppard.com/"');
      expect(html).toContain('rel="alternate" hreflang="zh-CN" href="https://ulam.briansheppard.com/zh/"');
      expect(html).toContain('rel="alternate" hreflang="x-default" href="https://ulam.briansheppard.com/"');
    }
  });
  it('the Chinese card exists', () => {
    expect(existsSync(resolve(root, 'public/zh/og-card.png'))).toBe(true);
  });
  it('the 404 page offers the Chinese entry', () => {
    const nf = readFileSync(resolve(root, 'public/404.html'), 'utf8');
    expect(nf).toContain('href="/zh/"');
    expect(nf).toMatch(/[一-鿿]/);
  });
});
```

Run: `npx vitest run tests/ui/langSwitch.test.ts tests/ui/zhHead.test.ts`
Expected: FAIL, modules and files missing.

- [ ] **Step 2: Write `langSwitch.ts`**

```ts
import { currentLocale, type Locale } from '../i18n/locale';

const BASE: Record<Locale, string> = { en: '/', zh: '/zh/' };

/** The same view in the other language. The hash is the view, so it travels. */
export function otherLocaleHref(hash: string, locale: Locale = currentLocale()): string {
  const other: Locale = locale === 'zh' ? 'en' : 'zh';
  return BASE[other] + (hash.startsWith('#') ? hash : hash ? '#' + hash : '');
}

/**
 * One link, not a toggle: switching language is a navigation to the other
 * entry page, which is what makes the Chinese page indexable and linkable.
 * The href is recomputed on hashchange and again on click, because the hash
 * at click time is the view the reader is looking at.
 */
export function buildLangSwitch(): HTMLAnchorElement {
  const a = document.createElement('a');
  a.className = 'lang-switch';
  const other: Locale = currentLocale() === 'zh' ? 'en' : 'zh';
  a.textContent = other === 'zh' ? '中文' : 'English';
  a.setAttribute('lang', other === 'zh' ? 'zh-CN' : 'en');
  a.setAttribute('hreflang', other === 'zh' ? 'zh-CN' : 'en');
  const refresh = () => a.setAttribute('href', otherLocaleHref(location.hash));
  refresh();
  window.addEventListener('hashchange', refresh);
  a.addEventListener('click', refresh);
  return a;
}
```

Place it: in `app.ts` after the theme toggle in `headerNav` (`headerNav.append(buildLangSwitch())` before the two nav buttons); in `landing.ts` inside the `landing-nav` div (create the div even when `themeToggle` is absent); in `about.ts` at the end of `page-nav`.

- [ ] **Step 3: Write `zh/index.html`**

Copy `index.html`, then change: `<html lang="zh-CN">`; title `Ulam - 图中哪一部分才是数列？`; description `绘制 OEIS 整数数列，然后测量图中有多少来自数字本身，有多少来自绘制方式。`; `og:site_name` Ulam; `og:title` same as title; `og:description` `你看到的每一个图案都确实存在。问题在于它属于数列还是属于绘制方式——所以把两者并排看。`; `og:url` `https://ulam.briansheppard.com/zh/`; `og:image` `https://ulam.briansheppard.com/zh/og-card.png`; add `<meta property="og:locale" content="zh_CN" />`; `og:image:alt` `一个整数数列被画成紧凑的折叠路径，旁边是同样各项打乱后的图，散开成一片。`; twitter title and description likewise. Keep every icon link and the script tag unchanged (absolute paths work from `/zh/`).

Add to both pages' `<head>`:

```html
    <link rel="alternate" hreflang="en" href="https://ulam.briansheppard.com/" />
    <link rel="alternate" hreflang="zh-CN" href="https://ulam.briansheppard.com/zh/" />
    <link rel="alternate" hreflang="x-default" href="https://ulam.briansheppard.com/" />
```

- [ ] **Step 4: Vite inputs**

`vite.config.ts`:

```ts
/// <reference types="vitest" />
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: `${here}index.html`,
        zh: `${here}zh/index.html`,
      },
    },
  },
  server: { proxy: { '/api': { target: 'https://oeis.org', changeOrigin: true, rewrite: (p) => p.replace(/^\/api/, '') } } },
  test: { environment: 'node' },
});
```

Run: `npm run build && ls dist dist/zh`
Expected: `dist/index.html` and `dist/zh/index.html` both present, sharing `dist/assets/*`.

- [ ] **Step 5: 404 page and CSS**

`public/404.html`: after the existing second paragraph add
`<p lang="zh-CN">中文版在 <a href="/zh/">ulam.briansheppard.com/zh/</a>。</p>`.

`src/style.css`: `.lang-switch { font-size: 13px; color: var(--muted); text-decoration: none; padding: 4px 8px; border-radius: 4px; } .lang-switch:hover { color: var(--text); text-decoration: underline; }`.

- [ ] **Step 6: The Chinese social card**

`src/ui/ogCard.ts`: replace the three literals with `t('og.headline')` (= `landing.headline`'s value; reuse `t('landing.headline')`), `t('og.subline')` (en `Left: an OEIS sequence. Right: the same terms, shuffled.`, zh `左：一个 OEIS 数列。右：同样的各项，打乱顺序。`), and the font strings with `'bold 34px system-ui, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif'` (and 20px variants). Make the download name locale-aware: `a.download = currentLocale() === 'zh' ? 'zh-og-card.png' : 'og-card.png'`.

Then generate: `npm run dev` (do not kill an existing dev server on 5173; if one is running, open its URL), open `http://localhost:5173/zh/?ogcard` in Chrome, save the download as `public/zh/og-card.png`. Check it by eye: Chinese headline, Chinese subline, URL at bottom right.

- [ ] **Step 7: Run everything**

Run: `npm test && npx tsc --noEmit && npm run build`
Expected: PASS; build emits both pages.

- [ ] **Step 8: Commit**

```bash
git add index.html zh/index.html vite.config.ts src/ui/langSwitch.ts src/ui/app.ts src/ui/landing.ts src/ui/about.ts src/ui/ogCard.ts src/style.css public/404.html public/zh/og-card.png src/i18n tests
git commit -m "feat(zh): second entry page at /zh/, language switch, hreflang, Chinese social card"
```

---

### Task 9: Chinese typography

**Files:**
- Modify: `src/style.css`
- Test: extend `tests/ui/zhHead.test.ts` with a CSS presence check

- [ ] **Step 1: Write the failing test**

```ts
  it('style.css scopes Chinese typography to html[lang="zh-CN"]', () => {
    const css = readFileSync(resolve(root, 'src/style.css'), 'utf8');
    expect(css).toContain('html[lang="zh-CN"]');
    expect(css).toMatch(/html\[lang="zh-CN"\][^{]*\{[^}]*line-height:\s*1\.7/);
    expect(css).toMatch(/"Noto Sans CJK SC"/);
  });
```

- [ ] **Step 2: Add the rules** (at the end of `style.css`)

```css
/* Chinese page only. The English page's CSS is untouched by anything below. */
html[lang="zh-CN"] body { font-family: system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif; }
html[lang="zh-CN"] .landing-lede,
html[lang="zh-CN"] .landing-hero-body,
html[lang="zh-CN"] .about-body p,
html[lang="zh-CN"] .about-who,
html[lang="zh-CN"] .citation-note,
html[lang="zh-CN"] .info-card { line-height: 1.7; }
html[lang="zh-CN"] h1, html[lang="zh-CN"] h2, html[lang="zh-CN"] .app-title, html[lang="zh-CN"] .app-subtitle,
html[lang="zh-CN"] .section-label, html[lang="zh-CN"] .verdict { letter-spacing: 0; }
html[lang="zh-CN"] em, html[lang="zh-CN"] i { font-style: normal; font-weight: 600; }
html[lang="zh-CN"] .section-label, html[lang="zh-CN"] .verdict { text-transform: none; }
```

- [ ] **Step 3: Run, look, commit**

Run: `npm test`, then open `http://localhost:5173/zh/` and `/` side by side and confirm the English page looks exactly as before.

```bash
git add src/style.css tests/ui/zhHead.test.ts
git commit -m "feat(zh): Chinese typography scoped to the zh page"
```

---

### Task 10: Chinese OEIS names in the client

**Files:**
- Create: `src/i18n/oeis-names.zh.json`, `src/i18n/oeis-names.zh.ts`, `src/i18n/names.ts`, `tests/i18n/names.test.ts`
- Modify: `src/sequence/sequence.ts`, `src/sequence/oeisClient.ts`, `src/ui/sequencePanel.ts`, `src/ui/landing.ts` (identity), `src/examples/entries.ts` (apply hand names to bundled sequences), `src/ui/citation.ts` / `exportData.ts` / `exportSvg.ts` (assert English name), `src/style.css` (`.name-zh`, `.name-en`, `.mt-mark`), `src/i18n/en.ts`, `src/i18n/zh.ts`
- Test: `tests/sequence/oeisClient.test.ts` (existing file, extend), `tests/ui/zhPages.test.ts`

**Interfaces:**
- `Sequence` gains `nameZh?: string; nameZhSource?: 'hand' | 'machine'`.
- `OeisSearchHit` gains `nameZh?: string`.
- `HAND_NAMES_ZH: Record<string, { zh: string; en: string; note: string }>` in `oeis-names.zh.ts`, backed by `oeis-names.zh.json`.
- `names.ts`: `nameZhFor(aNumber: string | undefined, machine?: string): { zh: string; source: 'hand' | 'machine' } | null`; `applyHandNames<T extends Sequence>(seq: T): T` (fills `nameZh` from the hand map when absent); `displayName(seq: Pick<Sequence, 'name' | 'nameZh'>): string` → `${nameZh} (${name})` under zh when `nameZh` exists, else `name`; under en always `name`.
- `oeisClient.ts`: `loadSearchIndex` fetches `/data/search-index.zh.txt` under zh; on any non-OK response it falls back to `/data/search-index.txt` (and remembers the fallback for the page). Lines are `A\tzh\ten` (zh index) or `A\ten` (English); a zh line with an empty middle column means no translation. `search()` matches `name` or `nameZh`. `lookupById` reads shard field `z` into `nameZh` with source `machine`, then `applyHandNames`.

- [ ] **Step 1: Write the failing tests**

`tests/i18n/names.test.ts`:

```ts
import { describe, it, expect, afterEach } from 'vitest';
import { displayName, nameZhFor, applyHandNames } from '../../src/i18n/names';
import { HAND_NAMES_ZH } from '../../src/i18n/oeis-names.zh';
import { setLocaleForTests } from '../../src/i18n/locale';
import { EXAMPLES } from '../../src/examples/entries';
import { PRESETS } from '../../src/sequence/presets';

afterEach(() => setLocaleForTests(null));

describe('hand names', () => {
  it('cover every gallery sequence and every preset', () => {
    const need = new Set<string>();
    for (const e of EXAMPLES) if (e.sequence.aNumber) need.add(e.sequence.aNumber);
    for (const p of PRESETS) need.add(p.aNumber);
    for (const a of need) expect(HAND_NAMES_ZH[a], `${a} has no hand translation`).toBeDefined();
  });
  it('win over a machine name', () => {
    expect(nameZhFor('A000040', '质数')).toEqual({ zh: '素数', source: 'hand' });
    expect(nameZhFor('A999999', '机器名')).toEqual({ zh: '机器名', source: 'machine' });
    expect(nameZhFor('A999999')).toBeNull();
  });
});

describe('displayName', () => {
  const seq = { name: 'The prime numbers.', nameZh: '素数' };
  it('is English on the English page', () => { expect(displayName(seq)).toBe('The prime numbers.'); });
  it('is Chinese first on the Chinese page', () => {
    setLocaleForTests('zh');
    expect(displayName(seq)).toBe('素数 (The prime numbers.)');
    expect(displayName({ name: 'No translation' })).toBe('No translation');
  });
  it('applies to a bundled sequence without any network', () => {
    setLocaleForTests('zh');
    const hero = applyHandNames(EXAMPLES[0]!.sequence);
    expect(hero.nameZh).toBe('素数');
    expect(hero.nameZhSource).toBe('hand');
  });
});
```

Extend `tests/sequence/oeisClient.test.ts` (read the existing fake-fetch helper first and reuse it):

```ts
describe('search under zh', () => {
  afterEach(() => { setLocaleForTests(null); clearSearchIndexCache(); });
  const zhIndex = 'A000040\t素数\tThe prime numbers.\nA000045\t\tFibonacci numbers\n';
  it('loads the zh index and matches either column', async () => {
    setLocaleForTests('zh');
    const fetchFn = fakeFetch({ '/data/search-index.zh.txt': zhIndex });
    expect((await search('素数', fetchFn)).map((h) => h.aNumber)).toEqual(['A000040']);
    expect((await search('prime', fetchFn)).map((h) => h.aNumber)).toEqual(['A000040']);
    const fib = (await search('Fibonacci', fetchFn))[0]!;
    expect(fib.nameZh).toBeUndefined();
  });
  it('falls back to the English index when the zh one is missing', async () => {
    setLocaleForTests('zh');
    const fetchFn = fakeFetch({ '/data/search-index.txt': 'A000040\tThe prime numbers.\n' }); // zh → 404
    expect((await search('prime', fetchFn)).map((h) => h.aNumber)).toEqual(['A000040']);
  });
  it('the English page never requests the zh index', async () => {
    const calls: string[] = [];
    const fetchFn = fakeFetch({ '/data/search-index.txt': 'A000040\tThe prime numbers.\n' }, calls);
    await search('prime', fetchFn);
    expect(calls).toEqual(['/data/search-index.txt']);
  });
});
```

Extend `tests/ui/zhPages.test.ts`:

```ts
  it('shows the hero identity with its Chinese name and keeps citations English', async () => {
    const { EXAMPLES } = await import('../../src/examples/entries');
    const { displayName } = await import('../../src/i18n/names');
    const { citationFor } = await import('../../src/ui/citation');
    const hero = EXAMPLES[0]!.sequence;
    expect(displayName(hero)).toMatch(/^素数 \(/);
    const cite = citationFor({ seq: hero, vizName: '多弧曲线', url: 'https://ulam.briansheppard.com/zh/#seq=A000040', accessed: '2026-10-15' });
    expect(cite).toContain('A000040 (The prime numbers');
    expect(cite).not.toContain('素数');
  });
```

`citationFor` takes `{ seq, vizName, url, accessed }` and builds its subject from `seq.name`; the test pins that it keeps doing so. `exportData.ts` writes `name: seq.name` at line 97 and `dataTable.ts` titles with `current.name`; leave both and add the comment.

Run: `npx vitest run tests/i18n/names.test.ts tests/sequence/oeisClient.test.ts`
Expected: FAIL.

- [ ] **Step 2: Hand names**

The hand map is JSON so that Node scripts (Task 11, Plan B) can read it without a TypeScript loader. `src/i18n/oeis-names.zh.json` holds `{ "A000040": { "zh": "素数", "en": "The prime numbers.", "note": "..." }, ... }`; `src/i18n/oeis-names.zh.ts` is

```ts
import names from './oeis-names.zh.json';
export interface HandName { zh: string; en: string; note: string }
/** Reviewed translations of the OEIS names the site features. They override the machine index everywhere. */
export const HAND_NAMES_ZH: Record<string, HandName> = names;
```

`en` is the OEIS name at the time of translation, kept so a reviewer sees both and so a renamed sequence is noticed. The 28 entries (the 15 gallery sequences and the 27 presets overlap). Translate the whole OEIS name, formulas untouched, full-width punctuation around Chinese:

| A | zh |
|---|---|
| A000002 | 科拉科斯基数列：a(n) 为第 n 个游程的长度；a(1) = 1；数列仅由 1 和 2 组成。 |
| A000040 | 素数 |
| A000041 | a(n) 为 n 的分拆数（分拆数列）。 |
| A000045 | 斐波那契数：F(n) = F(n-1) + F(n-2)，F(0) = 0，F(1) = 1。 |
| A000108 | 卡特兰数：C(n) = binomial(2n,n)/(n+1) = (2n)!/(n!(n+1)!)。 |
| A000120 | 计 1 数列：n 的二进制展开中 1 的个数（即 n 的二进制权重）。 |
| A000376 | Topswops（2）：将标有 1..n 的 n 张牌洗乱。若顶牌为 m，则把最上面 m 张牌的顺序反转。重复直到 1 到达顶部为止。假设此时整副牌已排好序（否则舍弃此情形）。a(n) 为 1 到达顶部前的最大步数。 |
| A000464 | 指数生成函数 sin(x)/cos(2*x) 的展开式。 |
| A000828 | 指数生成函数 cos(x)/(cos(x) - sin(x))。 |
| A001051 | 正交群 O(3) 中 n 阶子群的个数。 |
| A001477 | 非负整数。 |
| A001511 | 标尺函数：整除 2n 的 2 的最高次幂的指数。等价地，2n 的 2 进赋值。 |
| A001553 | a(n) = 1^n + 2^n + ... + 6^n。 |
| A001571 | a(n) = 4*a(n-1) - a(n-2) + 1，a(0) = 0，a(1) = 2。 |
| A001603 | A124296 的奇数下标项。 |
| A002487 | 斯特恩双原子数列（或斯特恩－布罗科数列）：a(0) = 0，a(1) = 1；n > 0 时 a(2*n) = a(n)，a(2*n+1) = a(n) + a(n+1)。 |
| A003849 | 无限斐波那契词（从 0 开始，施加 0->01，1->0，取极限）。 |
| A004718 | 丹麦作曲家佩尔·诺尔高的“无穷数列”，意在以完美的方式统一重复与变化：a(2n) = -a(n)，a(2n+1) = a(n) + 1，a(0) = 0。 |
| A005132 | 雷卡曼数列：a(0) = 0；n > 0 时，若 a(n-1) - n 非负且尚未出现在数列中，则 a(n) = a(n-1) - n，否则 a(n) = a(n-1) + n。 |
| A005811 | n 的二进制展开中游程的个数（n>0）；n 的格雷码中 1 的个数。 |
| A006337 | 一个“η 数列”：a(n) = floor( (n+1)*sqrt(2) ) - floor( n*sqrt(2) )。 |
| A007318 | 按行读取的帕斯卡三角形：C(n,k) = binomial(n,k) = n!/(k!*(n-k)!)，0 <= k <= n。 |
| A010060 | 图厄－摩斯数列：设 A_k 为前 2^k 项；A_0 = 0，且对 k >= 0，A_{k+1} = A_k B_k，其中 B_k 由 A_k 交换 0 与 1 得到。 |
| A019488 | 1/((1-4*x)*(1-6*x)*(1-11*x)) 的展开式。 |
| A039188 | 十一进制表示中 3 与 10 的个数相同的数。 |
| A039685 | 使 m^2 以 444 结尾的数 m。 |
| A039970 | d-完美数列的一个例子：a(2*n) = 0，a(2*n+1) = Catalan(n) mod 3。 |

The `en` column is the current line for each A-number in `public/data/search-index.txt` (`grep "^A000040<TAB>"`). Notes: A000040 "Mainland standard; 质数 is the Taiwan school term"; A000002 "Transliteration 科拉科斯基"; A004718 "Composer's name transliterated 诺尔高"; others may be empty strings.

- [ ] **Step 3: `names.ts`**

```ts
import { currentLocale } from './locale';
import { HAND_NAMES_ZH } from './oeis-names.zh';
import type { Sequence } from '../sequence/sequence';

export function nameZhFor(aNumber: string | undefined, machine?: string): { zh: string; source: 'hand' | 'machine' } | null {
  if (aNumber && HAND_NAMES_ZH[aNumber]) return { zh: HAND_NAMES_ZH[aNumber]!.zh, source: 'hand' };
  if (machine) return { zh: machine, source: 'machine' };
  return null;
}

/** Fills nameZh from the hand map. Bundled gallery sequences get theirs here, with no network. */
export function applyHandNames<T extends Sequence>(seq: T): T {
  const r = nameZhFor(seq.aNumber, seq.nameZh);
  return r ? { ...seq, nameZh: r.zh, nameZhSource: r.source } : seq;
}

/** Chinese first, English after; English alone where no Chinese exists or on the English page. */
export function displayName(seq: Pick<Sequence, 'name' | 'nameZh'>): string {
  if (currentLocale() === 'zh' && seq.nameZh) return `${seq.nameZh} (${seq.name})`;
  return seq.name;
}
```

In `entries.ts`, wrap each bundled sequence: `sequence: applyHandNames(oeisSeq('A000040', 'The prime numbers', primes(58)))`, or simpler, make `oeisSeq()` in `sequences.ts` call `applyHandNames` on its result.

- [ ] **Step 4: Client search and lookup**

In `oeisClient.ts`:

```ts
const INDEX_EN = '/data/search-index.txt';
const INDEX_ZH = '/data/search-index.zh.txt';

function parseIndexLine(line: string, zhIndex: boolean): OeisSearchHit | null {
  const a = line.indexOf('\t'); if (a < 0) return null;
  const aNumber = copyStr(line.slice(0, a));
  if (!zhIndex) return { aNumber, name: copyStr(line.slice(a + 1)) };
  const b = line.indexOf('\t', a + 1); if (b < 0) return { aNumber, name: copyStr(line.slice(a + 1)) };
  const zh = line.slice(a + 1, b);
  const hit: OeisSearchHit = { aNumber, name: copyStr(line.slice(b + 1)) };
  if (zh) hit.nameZh = copyStr(zh);
  return hit;
}

async function fetchIndexText(fetchFn: FetchLike): Promise<{ text: string; zh: boolean }> {
  if (currentLocale() === 'zh') {
    const res = await fetchFn(INDEX_ZH);
    if (res.ok) return { text: await res.text(), zh: true };
    // Part A ships before the Chinese index exists; the English one still works.
  }
  const res = await fetchFn(INDEX_EN);
  if (!res.ok) throw new Error(t('oeis.error.index', { status: res.status }));
  return { text: await res.text(), zh: false };
}
```

`search()` matches `hit.name.toLowerCase().includes(qLower) || (hit.nameZh?.includes(q) ?? false)`. `lookupById` adds `nameZh: entry.z` when present and returns `applyHandNames(...)`.

- [ ] **Step 5: Display**

`sequencePanel.ts` `setInfo`: the `.info-name` div renders `displayName(seq)`; under zh, when `seq.nameZhSource === 'machine'`, append `<span class="mt-mark" title="机器翻译，以英文原名为准">机译</span>`; when the page is zh, add once (outside `setInfo`, under the info card) a `<p class="info-names-note">` with `t('panel.namesNote')` (en `Chinese names are this site's translations; the English OEIS name is authoritative.`, zh `中文名称为本站翻译，以 OEIS 英文原名为准。`), rendered only when `currentLocale() === 'zh'`.
Search results: `a.textContent = …` becomes two spans when `hit.nameZh` exists: `<span class="name-zh">素数</span> <span class="name-en">A000040 · The prime numbers.</span>`; otherwise the existing single line.
`landing.ts` identity: `const who = entry.sequence.aNumber ?? entry.sequence.name;` stays (the A-number is the identity on canvas); the thumbnail `aria-label`s use `displayName`.
Citations, exports, SVG metadata and filenames: confirm they read `seq.name` and add a one-line comment saying why they must keep doing so.

CSS: `.name-zh { display: block; } .name-en { display: block; font-size: 11px; color: var(--muted); } .mt-mark { margin-left: 6px; font-size: 10px; color: var(--muted); border: 1px solid var(--muted); border-radius: 3px; padding: 0 3px; vertical-align: middle; }`.

- [ ] **Step 6: Run everything**

Run: `npm test && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src tests
git commit -m "feat(zh): bilingual OEIS names, hand translations for featured sequences, zh search index with English fallback"
```

---

### Task 11: Index builder emits the Chinese files from a names cache

**Files:**
- Modify: `scripts/build-oeis-index.mjs`
- Test: `tests/scripts/build-oeis-index-zh.test.ts`

**Interfaces:**
- New flag `--names-zh <path>`: a JSONL file, one `{"a":"A000045","en":"Fibonacci numbers…","zh":"斐波那契数"}` per line (Plan B writes it). Exported pure helpers for tests: `loadNamesZh(text): Map<string, {en, zh}>`, `zhIndexLines(nameMap, zhMap, handMap): string[]`, `namesZhMeta(zhMap, handMap, model, generatedAt): object`.
- Hand overrides come from `src/i18n/oeis-names.zh.json` (Task 10), read with `createRequire` since Node cannot import the TS wrapper.
- A machine zh entry is used only when its `en` equals the current OEIS name exactly; a renamed sequence shows English until Plan B retranslates it.
- Outputs: `search-index.zh.txt` (`A\tzh\ten`, zh empty when none), shard records gain `z` only when a Chinese name exists, `meta.json.names_zh = { generated, model, count, hand_count, license: 'CC BY-SA 4.0', notice }`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest';
import { loadNamesZh, zhIndexLines, namesZhMeta } from '../../scripts/build-oeis-index.mjs';

const nameMap = new Map([['A000040', 'The prime numbers.'], ['A000045', 'Fibonacci numbers: F(n) = F(n-1) + F(n-2).'], ['A000001', 'Number of groups of order n.']]);
const cache = loadNamesZh('{"a":"A000040","en":"The prime numbers.","zh":"质数"}\n{"a":"A000045","en":"OLD NAME","zh":"旧译"}\n');
const hand = { A000040: { zh: '素数', en: 'The prime numbers.', note: '' } };

describe('zh index emission', () => {
  it('hand beats machine, stale machine entries are dropped, missing stays empty', () => {
    expect(zhIndexLines(nameMap, cache, hand)).toEqual([
      'A000040\t素数\tThe prime numbers.',
      'A000045\t\tFibonacci numbers: F(n) = F(n-1) + F(n-2).',
      'A000001\t\tNumber of groups of order n.',
    ]);
  });
  it('metadata counts and licence', () => {
    const m = namesZhMeta(nameMap, cache, hand, 'claude-opus-5-5', '2026-10-22T00:00:00.000Z') as Record<string, unknown>;
    expect(m).toMatchObject({ count: 1, hand_count: 1, machine_count: 0, license: 'CC BY-SA 4.0', model: 'claude-opus-5-5' });
    expect(String(m.notice)).toMatch(/machine translations/);
    expect(String(m.notice)).toMatch(/creativecommons\.org\/licenses\/by-sa\/4\.0/);
  });
});
```

- [ ] **Step 2: Implement**

Add to `build-oeis-index.mjs`:

```js
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

export function loadNamesZh(text) {
  const map = new Map();
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    const r = JSON.parse(line);
    if (r.a && r.en && r.zh) map.set(r.a, { en: r.en, zh: r.zh });
  }
  return map;
}

export function zhNameFor(id, enName, zhMap, handMap) {
  if (handMap[id]) return handMap[id].zh;
  const m = zhMap.get(id);
  return m && m.en === enName ? m.zh : '';
}

export function zhIndexLines(nameMap, zhMap, handMap) {
  const out = [];
  for (const [id, name] of nameMap) out.push(`${id}\t${zhNameFor(id, name, zhMap, handMap)}\t${name}`);
  return out;
}

export function namesZhMeta(nameMap, zhMap, handMap, model, generated) {
  let hand = 0, machine = 0;
  for (const [id, name] of nameMap) {
    if (handMap[id]) hand++;
    else if (zhNameFor(id, name, zhMap, handMap)) machine++;
  }
  return {
    generated, model, count: hand + machine, hand_count: hand, machine_count: machine,
    license: 'CC BY-SA 4.0',
    notice: `Chinese sequence names are machine translations produced for ulam.briansheppard.com with ${model}; they are not OEIS text and the English name is authoritative. Adapted from the OEIS names file under CC BY-SA 4.0 and licensed the same way: https://creativecommons.org/licenses/by-sa/4.0/`,
  };
}
```

In `parseArgs`: `--names-zh <path>`. In `main()`, after `nameMap` is built: if the flag is set, `zhMap = loadNamesZh(readFileSync(path,'utf8'))`, `handMap = require('../src/i18n/oeis-names.zh.json')`; write `search-index.zh.txt` from `zhIndexLines`; in `buildShards`, add `z` when `zhNameFor(...)` is non-empty; add `names_zh: namesZhMeta(...)` to `meta` with `model` from `--names-zh-model` (default `claude-opus-5-5`). Without the flag, behaviour is byte-identical to today. Extend the end-of-build U+FFFD guard to the zh file.

- [ ] **Step 3: Run**

Run: `npx vitest run tests/scripts && node scripts/build-oeis-index.mjs --from-cache .oeis-cache --help`
Expected: PASS; help lists the new flag.

- [ ] **Step 4: Commit**

```bash
git add scripts/build-oeis-index.mjs tests/scripts/build-oeis-index-zh.test.ts src/i18n
git commit -m "feat(data): optional Chinese names input; zh search index, shard z field, names_zh metadata"
```

---

### Task 12: Review sheet export

**Files:**
- Create: `scripts/review-sheet.mjs`, `tests/scripts/review-sheet.test.ts`, `docs/review/zh-review-sheet.md`, `docs/review/zh-review-sheet.csv`
- Modify: `package.json` (`"review-sheet": "node scripts/review-sheet.mjs"`)

**Interfaces:**
- The script cannot import TS, so it reads `src/i18n/en.ts` and `src/i18n/zh.ts` as text and parses the `'key': 'value',` lines with a small tolerant parser (keys are single-quoted, values are single- or template-quoted, one per line, escaped `\'` allowed). Exported for tests: `parseTable(tsText): Record<string, string>`, `renderMarkdown(rows): string`, `renderCsv(rows): string`, `whereFor(key): string` from the area map.
- Area map: `app` → Engine header, `nav` → Navigation, `panel`/`search`/`preset` → Load panel, `param`/`style`/`compare`/`sweep` → Controls, `export`/`table`/`cite` → Exports, `notice`/`error`/`oeis`/`formula`/`paste` → Messages, `viz` → Visualizer names and help, `null` → Null models, `landing`/`verdict`/`identity` → Landing page, `example` → Gallery essays, `about` → About page, `og` → Social card, `theme`/`feedback` → Footer.
- Output rows: `key | where | English | Chinese | correction (blank)`, then a glossary section, then the hand sequence names.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest';
import { parseTable, renderCsv, whereFor } from '../../scripts/review-sheet.mjs';

describe('review sheet', () => {
  it('parses the string table files', () => {
    const t = parseTable("export const en = {\n  'a.b': 'Hello {n}',\n  'c.d': 'It\\'s fine',\n} as const;\n");
    expect(t).toEqual({ 'a.b': 'Hello {n}', 'c.d': "It's fine" });
  });
  it('maps areas to screens', () => {
    expect(whereFor('landing.headline')).toBe('Landing page');
    expect(whereFor('example.kolakoski-spiral.body')).toBe('Gallery essays');
  });
  it('writes CSV with quoted fields', () => {
    const csv = renderCsv([{ key: 'k', where: 'W', en: 'a, "b"', zh: '中' }]);
    expect(csv.split('\n')[1]).toBe('"k","W","a, ""b""","中",""');
  });
});
```

- [ ] **Step 2: Implement** the script with those three helpers, a `main()` that writes both files for the locale given as `process.argv[2]` (default `zh`) and prints row counts, guarded by the same `isMain` pattern as `build-oeis-index.mjs`. Append the glossary (`en | zh | note`, parsed the same way from `glossary.zh.ts`) and the hand names (from the JSON).

- [ ] **Step 3: Generate and commit**

Run: `npm run review-sheet && npx vitest run tests/scripts/review-sheet.test.ts && wc -l docs/review/zh-review-sheet.csv`
Expected: PASS; several hundred rows.

```bash
git add scripts/review-sheet.mjs tests/scripts/review-sheet.test.ts docs/review package.json
git commit -m "feat(i18n): bilingual review sheet export for the human reviewer"
```

---

### Task 13: Deploy script, CloudFront check, README, deploy

**Files:**
- Modify: `scripts/deploy.sh`, `README.md`
- Test: `tests/scripts/deploy.test.ts` (new, text assertions on the script)

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const sh = readFileSync(resolve(__dirname, '../../scripts/deploy.sh'), 'utf8');

describe('deploy.sh', () => {
  it('never deletes', () => { expect(sh).not.toMatch(/--delete/); });
  it('uploads the Chinese index pre-compressed and invalidates the zh paths', () => {
    expect(sh).toContain('data/search-index.zh.txt');
    expect(sh).toMatch(/"\/zh\/"/);
    expect(sh).toMatch(/"\/zh\/index\.html"/);
  });
});
```

- [ ] **Step 2: Edit `deploy.sh`**

Make the pre-compressed upload a loop over both index keys, skipping a key whose file is absent in `dist/` (Part A deploys without the zh index):

```bash
INDEX_KEYS="data/search-index.txt data/search-index.zh.txt"
# ... sync excludes both:
aws s3 sync dist/ "s3://$BUCKET/" --exclude "data/search-index.txt" --exclude "data/search-index.zh.txt" --only-show-errors
for key in $INDEX_KEYS; do
  [ -f "dist/$key" ] || { echo "   (no dist/$key; skipping)"; continue; }
  tmp=$(mktemp -t search-index.XXXXXX.gz)
  gzip -9 -c "dist/$key" > "$tmp"
  aws s3 cp "$tmp" "s3://$BUCKET/$key" --content-encoding gzip --content-type "text/plain; charset=utf-8" --cache-control "public, max-age=86400" --only-show-errors
  rm -f "$tmp"
done
```

Invalidation paths: add `"/zh/" "/zh/index.html" "/zh/*"`.

- [ ] **Step 3: Check how CloudFront resolves `/zh/`**

Run: `aws cloudfront get-distribution-config --id E24RI80DXLMTA4 --query "DistributionConfig.{Origins:Origins.Items[].DomainName,Root:DefaultRootObject,Fns:DefaultCacheBehavior.FunctionAssociations}"`

- If the origin domain contains `s3-website`, the S3 website endpoint serves `zh/index.html` for `/zh/`. Nothing to do.
- Otherwise read the viewer-request function (`aws cloudfront describe-function --name <name>` then `get-function --name <name> --stage LIVE out.js`) and, if it does not already append `index.html` to URIs ending in `/`, show Brian the two-line addition (`if (uri.endsWith('/')) request.uri = uri + 'index.html';` inside the existing handler, before the `/api/` branch returns) and apply it only after his yes with `update-function` + `publish-function`. Record what was found and done in the private infrastructure notes directory, not in this repo.

- [ ] **Step 4: README**

Add a section "Chinese page" after the deploy notes: `/zh/` is built from `zh/index.html` by the same `npm run build`; strings live in `src/i18n/`; `npm run review-sheet` exports the reviewer's sheet; `npm run build:data -- --names-zh <cache>` adds the Chinese names (Plan B); the social card for zh is regenerated from `/zh/?ogcard`.

- [ ] **Step 5: Build, test, deploy, verify**

Run: `npm test && npx tsc --noEmit && bash scripts/deploy.sh`
Then: `curl -sI https://ulam.briansheppard.com/zh/ | head -5` → `200`, `content-type: text/html`; `curl -s https://ulam.briansheppard.com/zh/ | grep -c 'lang="zh-CN"'` → `1`; open both pages in Chrome, switch language both ways from `#about` and from an engine view, search 素数 on the Chinese page (expect English-index fallback to work), load A000040 and see `素数 (The prime numbers.)`.

- [ ] **Step 6: Commit**

```bash
git add scripts/deploy.sh tests/scripts/deploy.test.ts README.md
git commit -m "chore(deploy): ship /zh/, pre-compress both indexes, invalidate the zh paths"
```

Push only when Brian asks.
