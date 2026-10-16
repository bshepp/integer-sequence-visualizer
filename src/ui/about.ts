import { buildFeedbackLink } from './feedbackLink';
import { buildLangSwitch } from './langSwitch';
import { NCURVE_URL } from './links';
import { t } from '../i18n/t';
import { currentLocale } from '../i18n/locale';

export interface Citation {
  /** Rendered verbatim; keep exactly as published. */
  text: string;
  href?: string;
  /** Why it is here - one line, shown under the reference. */
  note: string;
}

/**
 * The mathematical lineage of this class of picture.
 *
 * Six of these were handed over by the SeqFan thread rather than found here,
 * which is worth recording as a fact about the thread: post a construction to
 * that list and its precedents arrive within days. Jean-Paul Allouche supplied
 * the two 1980s papers and both Zantema references, reproduced as he gave them,
 * and the Moore-van der Poorten paper, whose record is Project Euclid's because
 * he gave a link rather than a reference; Ed Pegg identified Pickover's
 * curlicues as the 1995 precedent for a technique the thread had been
 * discussing as new.
 *
 * As Allouche noted, neither 1980s paper appears to be linked from the relevant
 * OEIS entries - a real and easy contribution still going spare.
 */
export const CITATIONS: Citation[] = [
  {
    text: 'N. J. A. Sloane, The On-Line Encyclopedia of Integer Sequences (OEIS).',
    href: 'https://oeis.org/',
    note: t('about.cite.0.note'),
  },
  {
    text: 'F. M. Dekking, M. Mendès France, "Uniform distribution modulo one: a geometrical viewpoint", J. Reine Angew. Math. 329 (1981), 143–153. [cf. pp. 149 and 151]',
    note: t('about.cite.1.note'),
  },
  {
    text: 'J.-M. Deshouillers, "Geometric aspect of Weyl sums", in Elementary and Analytic Theory of Numbers (Warsaw, 1982), Banach Center Publ. 17, PWN, Warsaw, 1985, pp. 75–82.',
    href: 'https://bibliotekanauki.pl/articles/721340.pdf',
    note: t('about.cite.2.note'),
  },
  {
    // Allouche gave the PDF link on the thread, 11 August 2026, with the
    // authors but not the reference; volume, year and pages are Project
    // Euclid's record (euclid.pcma/1416406253), checked against the PDF.
    text: 'R. R. Moore, A. J. van der Poorten, "On the thermodynamics of curves and other curlicues", Miniconference on Geometry and Physics, Proc. Centre Math. Appl. Austral. Nat. Univ. 22 (1989), 82–109.',
    href: 'https://maths.anu.edu.au/files/CMAProcVol22-MoorePoorten.pdf',
    note: t('about.cite.3.note'),
  },
  {
    // Raised by Ed Pegg on the SeqFan thread, 11 August 2026, as the precedent
    // for a construction the thread had been treating as new. Attribution and
    // date are his words; the links are the two he gave.
    text: 'Clifford A. Pickover, Curlicue fractals (1995).',
    href: 'https://mathworld.wolfram.com/CurlicueFractal.html',
    note: t('about.cite.4.note'),
  },
  {
    text: 'H. Zantema, "Turtle graphics of morphic sequences", Fractals 24 (2016), no. 1.',
    href: 'https://hzantema.win.tue.nl/turtle.pdf',
    note: t('about.cite.5.note'),
  },
  {
    text: 'H. Zantema, Playing with Infinity: Turtles, Patterns and Pictures, CRC Press, Taylor & Francis group, 2024.',
    note: t('about.cite.6.note'),
  },
  {
    text: 'M. L. Stein, S. M. Ulam, M. B. Wells, "A visual display of some properties of the distribution of primes", American Mathematical Monthly 71 (1964), 516–520.',
    note: t('about.cite.7.note'),
  },
  {
    text: 'W. Kolakoski, Problem 5304, American Mathematical Monthly 72 (1965), 674.',
    href: 'https://oeis.org/A000002',
    note: t('about.cite.8.note'),
  },
  {
    text: 'George Whale, NCurve - an app rendering OEIS sequences as polyarc curves.',
    href: NCURVE_URL,
    note: t('about.cite.9.note'),
  },
];

const PARA = (text: string): HTMLParagraphElement => {
  const p = document.createElement('p');
  p.textContent = text;
  return p;
};

function section(title: string, id: string): HTMLElement {
  const h = document.createElement('h2');
  h.textContent = title;
  h.id = id;
  return h;
}

function link(href: string, text: string): HTMLAnchorElement {
  const a = document.createElement('a');
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.textContent = text;
  return a;
}

/**
 * The opening paragraph, built by hand rather than through PARA so that the
 * first mention of NCurve is the link. It is named three times on this page
 * and was reachable only from the citation list at the bottom, which is a long
 * way from where a reader first wonders what it is.
 */
function questionOpening(): HTMLParagraphElement {
  const p = document.createElement('p');
  p.append(t('about.question.before'));
  p.appendChild(link(NCURVE_URL, 'NCurve'));
  p.append(t('about.question.after'));
  return p;
}

export interface AboutOptions {
  onExamples(): void;
  onEngine(): void;
  /**
   * The theme switch, built by the caller so there is one implementation of
   * it. This page covers the engine and marks it inert, so without a copy
   * here the switch is simply unreachable from the About page.
   */
  themeToggle?: HTMLElement;
}

export function buildAbout(opts: AboutOptions): HTMLElement {
  const el = document.createElement('div');
  el.className = 'about';

  const h1 = document.createElement('h1');
  h1.className = 'about-title';
  h1.textContent = t('about.title');

  // "About Ulam" reads as a biography until you know otherwise, and the site
  // is named after a person most visitors will not be able to place. These two
  // paragraphs settle who he was, why his name is on this, and that the page
  // is about the software.
  const who = document.createElement('p');
  who.className = 'about-who';
  who.append(t('about.who.before'));
  who.appendChild(link('https://en.wikipedia.org/wiki/Stanis%C5%82aw_Ulam', t('about.who.name')));
  who.append(t('about.who.after'));

  const whyName = document.createElement('p');
  whyName.className = 'about-who';
  whyName.textContent = t('about.whyName');

  const nav = document.createElement('div');
  nav.className = 'page-nav';
  const toExamples = document.createElement('button');
  toExamples.className = 'page-nav-button';
  toExamples.type = 'button';
  toExamples.textContent = t('nav.examples');
  toExamples.addEventListener('click', () => opts.onExamples());
  const toEngine = document.createElement('button');
  toEngine.className = 'page-nav-button page-nav-button--primary';
  toEngine.type = 'button';
  toEngine.textContent = t('about.openEngine');
  toEngine.addEventListener('click', () => opts.onEngine());
  nav.append(toExamples, toEngine);
  // Trailing, and set apart in CSS: it is a display preference sitting beside
  // two navigation actions, and grouping it with them implied it was a third
  // way to leave the page. Also keeps it clear of the initial focus target,
  // which is the first .page-nav-button.
  nav.append(buildLangSwitch());
  if (opts.themeToggle) nav.append(opts.themeToggle);

  const body = document.createElement('div');
  body.className = 'about-body';

  body.append(
    section(t('about.section.question'), 'about-question'),
    questionOpening(),
    PARA(t('about.p.question.1')),
    // Kept out of the opening deliberately. George asked the question and it is
    // his thread; putting the chairman of the OEIS in the first paragraph gives
    // the page a borrowed authority it has not earned, and reads as leaning on
    // a name. It belongs here, where it is doing work: evidence that the
    // question is worth asking, from someone who would know.
    PARA(t('about.p.question.2')),

    section(t('about.section.method'), 'about-method'),
    PARA(t('about.p.method.1')),
    PARA(t('about.p.method.2')),
    // Issue #4's second half, and the harder one to keep in view: the site's
    // best entry is entirely about this gap, and the copy above it used to
    // flatten exactly the distinction that entry exists to draw.
    PARA(t('about.p.method.3')),

    section(t('about.section.randomness'), 'about-randomness'),
    PARA(t('about.p.random.1')),
    PARA(t('about.p.random.2')),
    PARA(t('about.p.random.3')),
  );

  const citeHead = section(t('about.section.citations'), 'about-citations');
  citeHead.className = 'about-citations-head';
  body.append(citeHead);
  body.append(PARA(t('about.cite.intro')));

  const list = document.createElement('ol');
  list.className = 'citation-list';
  for (const c of CITATIONS) {
    const li = document.createElement('li');
    const ref = document.createElement('p');
    ref.className = 'citation-text';
    if (c.href) ref.appendChild(link(c.href, c.text));
    else ref.textContent = c.text;
    const note = document.createElement('p');
    note.className = 'citation-note';
    note.textContent = c.note;
    li.append(ref, note);
    list.appendChild(li);
  }
  body.appendChild(list);

  body.append(
    section(t('about.section.credit'), 'about-credit'),
    PARA(t('about.p.credit.1')),
    PARA(t('about.p.credit.2')),
    // The Chinese page says where its sequence names come from; the English page has none to explain.
    ...(currentLocale() === 'zh' ? [PARA(t('about.namesZh'))] : []),
  );

  const threadLink = document.createElement('p');
  threadLink.append(t('about.thread.before'));
  threadLink.appendChild(link('https://groups.google.com/d/topic/seqfan/vGfMma6DkDk', '[SeqFan] A new visualization tool for OEIS sequences'));
  body.appendChild(threadLink);

  body.append(
    section(t('about.section.build'), 'about-build'),
    PARA(t('about.p.build.1')),
    PARA(t('about.p.build.2')),
  );

  const repo = document.createElement('p');
  repo.append(t('about.repo.before'));
  repo.appendChild(link('https://github.com/bshepp/integer-sequence-visualizer', 'github.com/bshepp/integer-sequence-visualizer'));
  body.appendChild(repo);

  const attribution = document.createElement('p');
  attribution.className = 'about-attribution';
  attribution.append(t('attribution.before'));
  attribution.appendChild(link('https://oeis.org/', t('attribution.oeis')));
  attribution.append(t('attribution.middle'));
  attribution.appendChild(link('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0'));
  attribution.append(t('attribution.after'));
  body.appendChild(attribution);

  const feedback = document.createElement('p');
  feedback.className = 'about-feedback';
  feedback.appendChild(buildFeedbackLink('about-feedback-link'));
  body.appendChild(feedback);

  // One measure for the whole page: per-element max-width in `ch` units
  // misaligns, because a ch is relative to the element's own font size and the
  // heading is twice the body size.
  const inner = document.createElement('div');
  inner.className = 'about-inner';
  inner.append(nav, h1, who, whyName, body);
  el.append(inner);
  return el;
}
