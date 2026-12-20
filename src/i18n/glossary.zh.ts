export interface GlossaryEntry { en: string; zh: string; strict: boolean; note: string }

/**
 * Fixed renderings. The hand translations, the review sheet and the batch
 * translator for the OEIS name index all read this list, so the featured
 * names and the bulk index agree. "OEIS" and "数列" follow the OEIS's own
 * Chinese lookup page (oeis.org/?language=chineseS).
 *
 * `strict` terms are enforced by tests/i18n/parity.test.ts: wherever the
 * English string contains the word, the Chinese string must contain the
 * rendering. Prose terms stay non-strict so a sentence can be rephrased.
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
  { en: 'trend', zh: '趋势', strict: true, note: 'The slow component a matched or difference surrogate preserves.' },
  { en: 'step', zh: '步长', strict: false, note: 'The difference between consecutive terms.' },
  { en: 'residue', zh: '余数', strict: true, note: 'a(n) mod m.' },
  { en: 'modulus', zh: '模数', strict: true, note: 'The m in mod m.' },
  { en: 'angle', zh: '角度', strict: true, note: 'The turning angle of a curve view.' },
  { en: 'median', zh: '中位数', strict: false, note: 'Centre of a null band.' },
  { en: 'longest run', zh: '最长游程', strict: true, note: 'Run of identical terms.' },
  { en: 'alternation', zh: '交替率', strict: true, note: 'The alternation statistic.' },
  { en: 'switch rate', zh: '切换率', strict: true, note: 'Share of adjacent pairs that differ.' },
  { en: 'autocorrelation', zh: '自相关', strict: true, note: 'View name.' },
  { en: 'histogram', zh: '直方图', strict: true, note: 'View name.' },
  { en: 'scatter', zh: '散点图', strict: false, note: 'View name; not strict because the verb "scatters" appears in prose.' },
  { en: 'Ulam spiral', zh: '乌拉姆螺旋', strict: true, note: 'View name; the standard Chinese rendering of Ulam.' },
  { en: 'turtle', zh: '海龟图', strict: false, note: 'Turtle graphics view.' },
  { en: 'polyarc', zh: '多弧曲线', strict: true, note: "NCurve's curve of arcs; view name 多弧曲线." },
  { en: 'digit walk', zh: '数字游走', strict: true, note: 'View name.' },
  { en: 'mod grid', zh: '模网格', strict: true, note: 'View name.' },
  { en: 'swept area', zh: '扫过面积', strict: true, note: 'View name.' },
  { en: 'prime numbers', zh: '素数', strict: true, note: 'Mainland usage; not 质数 on this site.' },
  { en: 'Fibonacci numbers', zh: '斐波那契数', strict: true, note: 'Standard transliteration.' },
  { en: 'Kolakoski sequence', zh: '科拉科斯基数列', strict: true, note: 'Transliteration.' },
  { en: 'Thue-Morse', zh: '图厄－摩斯', strict: false, note: 'Full-width dash between the names.' },
  { en: 'partition', zh: '分拆', strict: false, note: 'Integer partitions 整数分拆.' },
  { en: 'divisor', zh: '因数', strict: false, note: 'Not 约数 on this site.' },
  { en: 'fold', zh: '折', strict: false, note: 'The fold count of a closed curve; n 折.' },
  { en: 'theme', zh: '主题', strict: false, note: 'Light/dark theme 浅色／深色主题.' },
];
