import type { SequenceView } from '../sequence/sequence';
import type { Params, Size, Visualizer } from './types';
import { spiralLayout } from './gridUtils';
import { strokeColorAt, styleFromParams, type RenderStyle } from './style';
import { canvasTheme } from './theme';
import { t } from '../i18n/t';

function cellColor(
  seq: SequenceView, i: number, colorBy: string, modulus: number, maxLog: number, style: RenderStyle,
): string {
  // 'none' removes colour as a variable entirely, so any structure still
  // visible cannot be an artifact of the palette - which is the whole reason
  // the mode exists. It overrides colorBy, since every colorBy is a palette.
  if (style.colorMode === 'none') {
    const shade = maxLog > 0 ? (seq.logMagnitude(i) / maxLog) * 45 + 25 : 45;
    return colorBy === 'magnitude' ? `rgb(${shade * 2.4}, ${shade * 2.4}, ${shade * 2.4})`
      : seq.mod(i, 2) === 0 ? canvasTheme().grid : canvasTheme().muted;
  }
  if (colorBy === 'parity') return seq.mod(i, 2) === 0 ? canvasTheme().panel : canvasTheme().accent;
  if (colorBy === 'magnitude') {
    const l = maxLog > 0 ? (seq.logMagnitude(i) / maxLog) * 60 + 15 : 40;
    return `hsl(220, 60%, ${l}%)`;
  }
  return strokeColorAt(style, seq.mod(i, modulus) / modulus);
}

export const ulamViz: Visualizer = {
  id: 'ulam',
  name: t('viz.ulam.name'),
  family: 'grid',
  minTerms: 4,
  explain: {
    short: t('viz.ulam.short'),
    long: t('viz.ulam.long'),
  },
  params: [
    { kind: 'select', id: 'colorBy', label: t('viz.ulam.param.colorBy'), default: 'mod', options: ['mod', 'parity', 'magnitude'], optionLabels: { mod: t('viz.ulam.option.colorBy.mod'), parity: t('viz.ulam.option.colorBy.parity'), magnitude: t('viz.ulam.option.colorBy.magnitude') } },
    { kind: 'number', id: 'modulus', label: t('viz.ulam.param.modulus'), default: 6, min: 2, max: 32, step: 1 },
  ],
  render(seq: SequenceView, params: Params, ctx: CanvasRenderingContext2D, size: Size) {
    const n = seq.length;
    const style = styleFromParams(params);
    const L = spiralLayout(n, size);
    let maxLog = 0;
    for (let i = 0; i < n; i++) maxLog = Math.max(maxLog, seq.logMagnitude(i));
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = cellColor(seq, i, String(params.colorBy), Number(params.modulus), maxLog, style);
      const c = L.coords[i]!;
      // canvas y grows downward; flip so the spiral matches math orientation
      ctx.fillRect(L.ox + (c.x - L.minX) * L.cell, L.oy + (L.maxY - c.y) * L.cell, L.cell, L.cell);
    }
  },
  position(seq: SequenceView, _params: Params, size: Size, index: number) {
    if (index < 0 || index >= seq.length) return null;
    const L = spiralLayout(seq.length, size);
    const c = L.coords[index]!;
    // Centre of the cell, so locate() maps it back unambiguously.
    return {
      x: L.ox + (c.x - L.minX) * L.cell + L.cell / 2,
      y: L.oy + (L.maxY - c.y) * L.cell + L.cell / 2,
    };
  },
  locate(seq: SequenceView, _params: Params, size: Size, x: number, y: number) {
    const L = spiralLayout(seq.length, size);
    const col = Math.floor((x - L.ox) / L.cell);
    const row = Math.floor((y - L.oy) / L.cell);
    if (col < 0 || row < 0 || col >= L.cols || row >= L.rows) return null;
    const cx = col + L.minX, cy = L.maxY - row;
    // Linear scan rather than a Map: building a Map costs O(n) allocations on
    // every pointer move, and n here is the term count (never the digit-walk
    // blow-up), so the scan allocates nothing and is cheaper in practice.
    for (let i = 0; i < L.coords.length; i++) {
      const c = L.coords[i]!;
      if (c.x === cx && c.y === cy) return { kind: 'term' as const, index: i };
    }
    return null;
  },
};
