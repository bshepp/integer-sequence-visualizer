# Simplified Chinese localisation of ulam.briansheppard.com — design

Date: 2026-10-15. Status: draft for Brian's review.

## 1. Intent

Put the whole site in front of Mandarin readers in their own language, with the
English site unchanged for everyone else, and build it so that the next language
is a data change rather than another engineering job. Brian's words: make Ulam
"blow up world wide". Simplified Chinese (zh-CN) is the first and only language
built under this spec.

Success looks like: a Chinese reader opens `https://ulam.briansheppard.com/zh/`,
reads the landing essays, the about page and every control in Chinese, searches
the OEIS in Chinese or English, sees each sequence's Chinese name beside its
English one, and can share a drawing with a link that opens in Chinese. The
English page at `/` is byte-identical in behaviour to today's.

## 2. Decisions already taken (2026-10-15)

- Scope: everything on the site. The markdown essays in `docs/` live on GitHub,
  not on the site, and are out of scope.
- Script: Simplified Chinese, locale tag `zh-CN`, path `/zh/`.
- OEIS names are shown bilingually, Chinese first, English after:
  `素数 (The prime numbers)`. English alone where no Chinese exists yet.
- The full OEIS name index (398,432 names on 2026-08-05; 400,361 sequences on
  oeis.org today) is machine-translated with **Claude Opus 5.5 through the
  Batch API**. The run happens on or after **2026-10-22** and only on Brian's
  word. Estimated one-off cost about $180; daily top-ups cost cents.
- About thirty featured sequences (the 15 gallery sequences, the presets, the
  hero) get hand translations in the repo that override the machine ones.
- Terminology follows the OEIS's own Chinese lookup page: the OEIS is
  整数数列线上大全, a sequence is 数列. A glossary file fixes the rest.
- A human reviewer with a mathematics background checks the Chinese pages from
  an exported bilingual sheet, not by clicking through the site. Budgeted at
  roughly $200–600 for about 8,000 words. Nobody reviews 400,000 names; the
  bulk index gets a sampled spot check and a machine-translation marker.
- Build approach: option 1 of three, two entry pages from one codebase.

## 3. What exists today

- No translation layer. About 7,000 words of English sit as string literals in
  roughly 40 files under `src/`. The largest holders: `src/examples/entries.ts`
  (gallery titles, captions, essays: 2,800 words), `src/ui/about.ts` (1,500),
  `src/ui/app.ts` (540), the visualizer `explain` blocks and parameter labels
  (1,200 across `src/viz/*.ts`), `src/nullmodel/surrogates.ts`,
  `src/ui/landing.ts`, `src/ui/sequencePanel.ts`.
- `index.html` is hand-written and carries the title, description and social
  card text; `tests/ui/copy.test.ts` and `tests/ui/head.test.ts` police it.
- Routing is by hash (`#about`, `#examples`, `#seq=...`); one Vite entry.
- OEIS data: `scripts/build-oeis-index.mjs` turns OEIS's `names.gz` and
  `stripped.gz` into `public/data/seq/<shard>.json`, `search-index.txt`
  (`A000045\t<name>` per line, 38.8 MB) and `meta.json`. The client loads the
  index once per page and substring-matches names. Every displayed sequence
  links to `https://oeis.org/<A-number>`.
- Deploy: `scripts/deploy.sh` syncs `dist/` to S3 without `--delete`, uploads
  the index pre-gzipped (CloudFront will not compress files over 10 MB), and
  invalidates a fixed path list. The CloudFront configuration lives outside the
  public repo.

## 4. Architecture

### 4.1 Locale model

- `Locale = 'en' | 'zh'`. Exactly one locale per page load, read once from
  `document.documentElement.lang` (`zh-CN` → `zh`, anything else → `en`). No
  runtime switching inside a page; switching is a navigation to the other entry
  page. In Node tests the locale defaults to `en` and a test helper sets it.
- Numbers format with an explicit tag per locale (`en-US`, `zh-CN`) instead of
  the browser default, so output is deterministic. Arabic numerals in both.
- Adding a language later means: a new strings file, a new entry page, a glossary,
  and a names cache. Nothing else.

### 4.2 One string table, one file per language

- `src/i18n/en.ts` holds every user-facing string as a flat map
  `{ 'area.key': 'text' }`, declared `as const`; its key type is the contract.
  `src/i18n/zh.ts` is `Record<Key, string>` over the same keys, so a missing
  Chinese key is a compile error.
- `t(key, vars?)` looks the key up in the current locale and substitutes named
  placeholders written `{name}`. Both files must use the same placeholder set
  per key; a test enforces it.
- Everything moves: UI labels, notices, errors, export text, visualizer names,
  `explain.short` and `explain.long`, parameter labels, surrogate and null-model
  text, verdict wording, preset labels, the headline, the 404 line, and the long
  prose. Gallery entries keep their ids, states, evidence and bundled terms in
  `entries.ts`; their `title`, `caption` and `body` become keys
  `example.<id>.title|caption|body` resolved through `t()` when the landing
  builds. The about page's prose becomes keys the same way.
- Kept verbatim, not translated: citation `text` (bibliographic, "keep exactly
  as published"), A-numbers, URLs, people's names, the headline wordmark
  "Ulam". Citation `note` lines are translated.
- Preset labels are nicknames (Bill McEachen's "Zipper" and friends). They
  follow the bilingual name rule: Chinese rendering first, English in
  parentheses.
- Visualizer modules keep their shape; `name`, `explain` and parameter `label`
  fields are filled by `t()` at module load. The registry and every test that
  reads a visualizer's name keep working in English under the test locale.
- `src/i18n/glossary.zh.md` lists each recurring term with its fixed Chinese
  rendering and a one-line reason (null model → 零模型, surrogate → 替代序列,
  permutation null → 置换零模型, autocorrelation → 自相关, Ulam spiral →
  乌拉姆螺旋, b-file → b 文件, offset → 偏移量, keyword → 关键词, and so on).
  The hand translations use it, the batch translator sends it in every request,
  and the reviewer receives it with the sheet.
- The existing English copy tests keep scanning `src/`, so the English column
  stays under the same rules. A parallel rule set for Chinese lives in a new
  test (see 4.9).

### 4.3 Two entry pages from one build

- `index.html` (English, unchanged apart from `hreflang` links and the language
  switch target) and `zh/index.html` (Chinese) are both Vite inputs. Both load
  `/src/main.ts`. Vite's dev server serves `/zh/` from the second file with no
  extra config.
- `zh/index.html` has `lang="zh-CN"`, its own `<title>`, description, Open Graph
  and Twitter text, `og:url` of `https://ulam.briansheppard.com/zh/`,
  `og:image` of `/zh/og-card.png`, and `og:locale` `zh_CN`. Both pages carry
  `<link rel="alternate" hreflang="en" href="https://ulam.briansheppard.com/">`,
  `hreflang="zh-CN"` for `/zh/`, and `hreflang="x-default"` pointing at `/`.
- A language switch sits in the engine header and on the landing page: on the
  English page it reads 中文, on the Chinese page English. It links to the other
  entry page with the current hash appended, so a drawing, `#about` and
  `#examples` all survive the switch. No automatic redirect by browser language;
  the URL decides.
- `public/zh/og-card.png`, 1200×630, is generated by the existing dev-only
  exporter at `/zh/?ogcard`, which draws the hero through the real render path
  and labels it with the Chinese strings. The canvas font list gains CJK
  fallbacks (`"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC"`) so the
  label renders in Chinese wherever the card is exported.
- `public/404.html` gains one Chinese sentence linking to `/zh/`.
- Sitemap: none exists today; none is added. `hreflang` links on both pages are
  sufficient for indexing.

### 4.4 Chinese OEIS names: data

- `scripts/translate-names.mjs` (Node, `@anthropic-ai/sdk` as a dev dependency,
  model `claude-opus-5-5`, Batch API). Input: the English index. Output: a
  cache of `{a, en, zh}` records keyed by A-number plus English name, so a
  renamed sequence is retranslated and an unchanged one is never sent twice.
  - Subcommands: `--dry-run` (counts input tokens with the free counting
    endpoint and prints the request count, the exact input cost and an output
    estimate), `--pilot N` (submits N names, default 1,000, to measure real
    output tokens per name and let Brian read a sample before the full run),
    `--submit` (creates the batch or batches and records their ids),
    `--collect` (fetches results, validates, merges into the cache), and
    `--seed-from <file|url>` (pre-fills the cache from a previously published
    `search-index.zh.txt`, so the cache never has to be reconstructed from
    scratch and is never the only copy).
  - Request shape: one hundred names per request, the system prompt holds the
    instructions and the full glossary under a cache breakpoint, the user turn
    is a JSON array of `{a, name}`, and structured output (`output_config.format`)
    constrains the reply to an array of `{a, zh}` so nothing is misparsed.
    `output_config.effort` is `low`: these are terse names and thinking tokens
    are billed as output. The pilot run confirms both quality and cost before
    the full submission.
  - Instructions to the model, in brief: translate into Simplified Chinese
    mathematical register; keep every formula, variable, function name,
    A-number and citation untouched; follow the glossary exactly; use full-width
    Chinese punctuation; do not add commentary; leave a name English when it is
    purely a formula.
  - Limits respected: a batch holds at most 100,000 requests or 256 MB; the full
    index is roughly 4,000 requests, so one batch. Results arrive within 24 h;
    `--collect` polls with backoff. Results are keyed by `custom_id`, never by
    position.
  - The API key comes from the environment (`ANTHROPIC_API_KEY` or an
    `ant auth login` profile). It never enters the repo, the logs or the chat.
  - The cache lives in `F:\experimental-projects\ulam-workbench\data\names-zh\`
    (outside the public repo) and is published as part of the data files, so the
    deployed `search-index.zh.txt` is its backup.
- `src/i18n/oeis-names.zh.ts`: the hand translations, a map from A-number to
  `{ zh, note? }`, with a comment per entry on the choice. These win over the
  machine cache at build time and at run time (the gallery's bundled sequences
  never touch the network).
- `scripts/build-oeis-index.mjs` gains an optional names cache input. With it,
  it emits `public/data/search-index.zh.txt` (`A000045\t<zh>\t<en>` per line),
  adds a `z` field to each shard record that has a Chinese name, and writes a
  `names_zh` block into `meta.json`: `generated`, `model`, `count`,
  `hand_count`, `license: "CC BY-SA 4.0"`, and a `notice` string. Without the
  cache it emits what it does today and the Chinese page shows English names.

### 4.5 Chinese OEIS names: client

- `Sequence` gains optional `nameZh?: string` and `nameZhSource?: 'hand' |
  'machine'`. `OeisSearchHit` gains `nameZh?`.
- On the Chinese page the client loads `search-index.zh.txt` instead of the
  English one and matches the query against both columns, so 素数 and "prime"
  both find A000040. A-number matching is unchanged. The English page loads
  exactly what it loads today.
- `displayName(seq)` returns `${nameZh} (${name})` when a Chinese name exists,
  otherwise `name`. It is used everywhere a name is shown inline: the sequence
  panel, the landing identity line, exports, citations and the data table.
  Search results show the Chinese name as the main line and the English name as
  a smaller second line, because two names on one line do not fit a dropdown.
- Machine-translated names carry a small muted marker 机译 with a title text
  机器翻译，以英文原名为准. The sequence panel on the Chinese page states once,
  near the OEIS link, that the Chinese names are not the OEIS's and that the
  English name is the authoritative one. Hand-translated names carry no marker.
- Every name, Chinese or English, keeps its link to `https://oeis.org/<A-number>`.

### 4.6 Licensing and attribution (checked 2026-10-15)

Sources read: the OEIS End-User License Agreement (approved 2023-02-24), the
OEIS Terms of Use (2015), the OEIS Download wiki page, and the CC BY-SA 4.0
legal code. What they require and how the design meets it:

- The OEIS is licensed CC BY-SA 4.0. Attribution should credit "The On-Line
  Encyclopedia of Integer Sequences" and give a URL to oeis.org or to the
  specific sequence page. → Both pages' about sections credit the OEIS by its
  English name with 整数数列线上大全 beside it, link to oeis.org, and every
  sequence links to its own OEIS page, as today.
- The Terms of Use grant a licence to copy and redistribute content "in
  connection with non-commercial works, provided that you provide appropriate
  acknowledgment of the OEIS and a link to the Site", and forbid asserting or
  implying OEIS sponsorship or endorsement. → The site stays non-commercial
  (MIT code, no ads, no accounts). The Chinese names are labelled as this
  site's machine translations, not the OEIS's, in the UI, in `meta.json` and
  on the about page.
- The Terms forbid scraping, automated use not provided for, and undue load. →
  Names come from the bulk files the Download page publishes for exactly this
  purpose. Nothing in this work touches oeis.org's search or sequence pages
  programmatically. The existing per-user b-file proxy is unchanged.
- Under CC BY-SA 4.0 a translation is Adapted Material. The adapter must
  license it under CC BY-SA 4.0 (or later, or a compatible licence), indicate
  that the material was modified, keep earlier modification notices, and link
  the licence. → `meta.json`'s `names_zh.notice` reads, in substance: "Chinese
  names are machine translations produced for ulam.briansheppard.com with
  Claude Opus 5.5 on <date> from the OEIS names file of <date>; they are not
  OEIS text. Licensed CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/."
  The about page says the same in both languages and links the licence. The
  English names and terms are redistributed unmodified.
- Trademark: "OEIS" and the full name are OEIS marks. → Used only to name the
  source, never in the site's own name or as an endorsement.

### 4.7 Typography

- `html[lang="zh-CN"]` scopes every Chinese rule, so the English page's CSS is
  unchanged: body line height 1.7 for prose blocks, no letter spacing on
  headings, no italics (Chinese has none; emphasis uses weight), CJK fallbacks
  appended to the font stack after `system-ui`. Full-width punctuation lives in
  the strings themselves, not in CSS.
- The `lang` attribute also makes browsers choose a Chinese font and Chinese
  line breaking for canvas-adjacent HTML; canvas text gets the explicit CJK
  fallbacks from 4.3.

### 4.8 Review export

- `scripts/review-sheet.mjs <locale>` writes `docs/review/<locale>-review-sheet.md`
  and `.csv` with columns: key, English, Chinese, where it appears (derived from
  the key's area prefix plus a hand-written map of areas to screens), and a
  blank "correction" column. The glossary and the hand-translated sequence names
  are appended. The sheet is what the human reviewer gets. Corrections come back
  as an edited sheet and are applied to `zh.ts` by hand; the parity tests
  confirm nothing broke.

### 4.9 Testing

- Key parity: every key in `en.ts` exists in `zh.ts`, no empty values, identical
  placeholder sets per key.
- Chinese copy rules: a Chinese string identical to its English counterpart must
  be on an allowlist (URLs, A-numbers, names, citation text); Chinese sentences
  end in full-width punctuation; no half-width comma or period between Chinese
  characters; glossary terms appear in their fixed form wherever their English
  appears in the source string.
- `zh/index.html` head: same guards as the English head test, plus `lang`,
  `hreflang` pairs on both pages, the Chinese headline matching the Chinese
  title and social cards, and the card image existing.
- Landing and about build in the `zh` locale under jsdom and contain Chinese
  headings; the language switch on each page targets the other page with the
  hash preserved.
- `displayName` cases: hand name, machine name, none. Search on the Chinese
  index matches either column; the English index path is unchanged.
- `translate-names.mjs` with a fake client: chunking into 100-name requests,
  `custom_id` round trip, cache merge, renamed sequence retranslated, hand
  override precedence, malformed result rejected.
- `build-oeis-index.mjs` from a fixture cache emits the zh index, shard `z`
  fields and the `names_zh` metadata; without the cache it is unchanged.
- The whole existing suite stays green with the test locale `en`.

### 4.10 Deploy and infrastructure

- `scripts/deploy.sh`: the sync already carries `zh/index.html` and the zh card.
  Add the pre-gzipped upload for `data/search-index.zh.txt` (same reason as the
  English one: it exceeds CloudFront's 10 MB compression limit) and add `/zh/`,
  `/zh/index.html`, `/zh/*` and the zh index key to the invalidation list.
  Still no `--delete`.
- **To verify before the first deploy:** whether the distribution serves
  `/zh/` as `zh/index.html`. An S3 website endpoint does this by itself; a REST
  origin behind origin access control does not, and the viewer-request
  function that already proxies `/api/*` would need one more rule to append
  `index.html` to directory requests. The configuration lives outside the public
  repo, so this is checked with the AWS CLI at implementation time and recorded
  in the private infrastructure notes, not here.
- Cost: one more index file of roughly 12 MB gzipped on S3 and CloudFront. No
  new service, no new monthly cost.

### 4.11 Rollout in two parts

- **Part A** (buildable now): string table, both entry pages, hand-translated
  names, typography, review sheet, tests, deploy script changes, licence
  notices. Deploys with the Chinese page showing English names for everything
  outside the hand set. Also within Part A: the translator script with its dry
  run and pilot subcommands, tested against a fake client.
- **Part B** (from 2026-10-22, on Brian's word): the Opus 5.5 pilot, Brian reads
  the sample, then the full batch, `build:data` with the cache, deploy. The
  human review of the site text can be commissioned any time after Part A
  ships, from the exported sheet.

## 5. Out of scope

- Traditional Chinese, and any language beyond Simplified Chinese.
- The markdown documents in `docs/`, the 3D developer tool, the SeqFan draft.
- Translating OEIS content beyond names (comments, formulas, references).
- Automatic locale detection or redirects.
- Translating b-file contents or OEIS error messages fetched live.
- A sitemap, analytics, or any visitor logging.

## 6. Risks and how they are handled

- Chinese mathematical prose by a non-native translator: the glossary, the
  OEIS's own terminology, and a paid native review with a maths background.
- Machine names that are wrong: the marker, the authoritative-English notice,
  the hand set for everything the site features, the pilot read by Brian before
  the full run, and a cheap rerun path since the cache is keyed by name.
- Cost overrun on the batch: the dry run prices input exactly, the pilot
  measures real output tokens per name, and nothing is submitted without
  Brian's go on the printed number.
- Drift between the two language files as the English changes: compile-time
  key parity, the placeholder test, and the review sheet regenerated on demand.
- The English page regressing: it is the same code under a different locale, so
  the existing suite guards it, and the string move is reviewable as a diff
  that changes no English text.
