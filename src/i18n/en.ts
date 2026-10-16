/**
 * Every English string the site shows, in one place.
 *
 * Keys are `area.name`. Placeholders are `{name}` and must appear in the
 * Chinese string too (tests/i18n/parity.test.ts). Moving a string here must
 * not change it: the English page is the same page as before.
 */
export const en = {
  // Engine header and footer
  'app.title': 'Ulam',
  'app.subtitle': 'OEIS sequence visualizer',
  'app.tagline': 'Render an integer sequence, then measure how much of the picture comes from the numbers and how much from the way it is drawn.',
  'app.skip': 'Skip to the visualization',
  'nav.pages': 'Pages',
  'nav.examples': 'Worked examples',
  'nav.about': 'About',
  'attribution.before': 'Sequence data from ',
  'attribution.oeis': 'The On-Line Encyclopedia of Integer Sequences',
  'attribution.middle': '®, © OEIS Foundation Inc., used under ',
  'attribution.after': '.',
  'footer.contact': 'Contact: {email}',

  // Visualizer picker and families
  'viz.picker': 'Visualization technique',
  'viz.family.grid': 'grid',
  'viz.family.trajectory': 'trajectory',
  'viz.family.stats': 'stats',
  'viz.family.basic': 'basic',
  'explain.whatIs': 'What is the {name} view?',

  // Style controls
  'style.toggle': 'Style',
  'style.real': 'Real',
  'style.null': 'Null',
  'style.linked': 'Style: linked',
  'style.split': 'Style: split',
  'style.linkedTitle': 'Give the null model its own line and colour settings',
  'style.splitTitle': 'Draw the null model with the same settings as the real sequence',

  // Null model
  'null.title': 'Null model',
  'null.whatIs': 'What is a null model?',
  'null.explain1': 'Any drawing of a sequence is also a drawing of the drawing method. A null model is the control: the same sequence with one thing deliberately destroyed. If a feature is still there afterwards, it did not depend on the thing that was destroyed; if it goes, it did.',
  'null.explain2': 'Currently showing the {surrogate} surrogate. {long}',
  'null.explain3': 'One surrogate is one sample, and a single draw can mislead in either direction. Reshuffle draws another for a second opinion. Sweep runs a few hundred and reports where the real sequence falls against the whole spread, which is the number worth quoting.',
  'null.permutation.name': 'permutation',
  'null.difference.name': 'difference',
  'null.matched.name': 'matched',

  // Pinned-term readouts
  'pin.term': 'pinned {term}',
  'pin.sameTerm': 'same term',
  'pin.indexForIndex': 'index-for-index',
  'pin.realToNull': 'pinned {term} - {other} in null at n = {n}',
  'pin.nullToReal': 'pinned n = {n} - {other} in real at n = {m}',
  'pin.inNullSame': 'pinned in {surr} null at n = {n} - same term in real: {here}',
  'pin.inNullIndex': 'pinned in {surr} null at n = {n} - index-for-index in real: {here}',
  'pin.hereSame': 'pinned {here} - same term in {surr} null at n = {n}',
  'pin.hereIndex': 'pinned {here} - {surr} null does not preserve terms, showing n = {n}',

  // Export bar
  'export.copyCitation': 'Copy citation',
  'export.copyLink': 'Copy link',
  'export.showNumbers': 'Show the numbers',
  'export.hideNumbers': 'Hide the numbers',
  'export.markEnds': 'Mark ends',
  'export.endsHide': 'Hide the endpoint marks',
  'export.endsShow': 'Ring the first term and fill the last, so you can see where the drawing begins and ends',
  'export.svgSaved': 'Saved {mb} MB of SVG, {n} elements. ',
  'export.svgSlow': 'Editors get slow past a few hundred thousand - fewer terms, or a lower Mod b, makes a smaller file.',
  'export.citationCopied': 'Citation copied.',
  'export.citationFailed': 'Could not copy the citation.',
  'export.linkCopied': 'Link copied - it reproduces this exact view.',
  'export.linkFailed': 'Could not copy the link.',
  'draw.label': 'Draw the sequence',
  'draw.title': 'Untick to load and analyse large sequences without paying to render them. The numbers, exports, statistics and sweeps keep working.',

  // Zoom
  'zoom.who.both': ', both panels',
  'zoom.who.real': ', real panel',
  'zoom.who.null': ', null panel',
  'zoom.out': 'Zoom out{who}',
  'zoom.in': 'Zoom in{who}',
  'zoom.reset': 'Reset',
  'zoom.resetAria': 'Reset zoom and pan{who}',
  'panel.real': 'real',
  'panel.null': 'null',
  'view.linked': 'Pan/zoom: linked',
  'view.split': 'Pan/zoom: split',
  'view.linkedTitle': 'Let the null model be zoomed and panned on its own',
  'view.splitTitle': 'Zoom and pan both panels together',

  // Sweep
  'sweep.button': 'Sweep…',
  'sweep.noParams': 'This visualizer has no numeric parameters to sweep.',

  // Notices, errors, canvas text
  'notice.loadFirst': 'Load a sequence first.',
  'notice.addressBar': 'The address bar now points at this exact view. Bookmark it to come back, or use Copy link.',
  'notice.minTerms': '{name} works best with at least {min} terms (loaded: {loaded}).',
  'error.render': 'Render failed: {msg}',
  'error.ensemble': 'Ensemble failed: {msg}',
  'canvas.empty': 'Load a sequence to begin - try a preset on the left.',
  'canvas.drawingOff': 'Drawing is off.',
  'canvas.loadedNoDraw': '{n} terms loaded. The numbers, exports, statistics and sweeps all still work.',
  'canvas.ensembleFailed': 'Ensemble computation failed - will retry automatically.',
  'canvas.computing': 'Computing {n}-surrogate ensemble…',
  'canvas.rendering': 'Rendering…',
  'canvas.tickToDraw': 'Tick "Draw the sequence" in the bar below to draw it.',
  'canvas.realOver': '{identity} - real over {surrogate} null',
  'canvas.grey': ' (grey)',
  'canvas.aria': '{name} of {identity}. {long}',

  // Identity lines
  'identity.terms': '{who} · {n} terms',
  'identity.labelled': '{role} - {identity}',
  'identity.null': '{surrogate} null',
  'seq.pasted': 'Pasted sequence',

  // Load panel
  'panel.bfile.loadUpTo': 'Load up to {n} terms (b-file)',
} as const;

export type Key = keyof typeof en;
