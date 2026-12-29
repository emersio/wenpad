import elkLayouts from '@mermaid-js/layout-elk';
import handDrawn from '@mermaid-js/plugin-hand-drawn';
import math from '@mermaid-js/plugin-math';
import mermaid from 'mermaid';
const plugins = mermaid.registerPlugins([elkLayouts, handDrawn, math]);
let next = 0;
/** Pie slices, git branches, plots, radar curves and Venn sets take these in turn. */
const series = ['--accent', '--syntax-keyword', '--syntax-string', '--syntax-url', '--syntax-number', '--danger',
  '--syntax-comment', '--muted'];
/** Replace each diagram's source with Mermaid's SVG; a diagram Mermaid cannot parse keeps its source. */
export async function renderDiagrams(figures: HTMLElement[]) {
  await plugins;
  // Preview can close while this module loads; a detached figure has no colors to read.
  if (!figures[0].isConnected) return;
  const palette = getComputedStyle(figures[0]), color = (name: string) => palette.getPropertyValue(name);
  const fills = Array.from({ length: 12 }, (_, i) => color(series[i % series.length]));
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    suppressErrorRendering: true,
    theme: 'base',
    themeVariables: {
      fontFamily: palette.fontFamily,
      background: color('--surface'),
      tertiaryColor: color('--surface'),
      primaryColor: color('--code'),
      primaryTextColor: color('--ink'),
      titleColor: color('--ink'),
      noteTextColor: color('--ink'),
      primaryBorderColor: color('--accent'),
      lineColor: color('--muted'),
      secondaryColor: color('--warm'),
      noteBkgColor: color('--warm'),
      noteBorderColor: color('--line'),
      rowOdd: color('--surface'),
      erMarkerFill: color('--surface'),
      doneTaskBkgColor: color('--warm'),
      activeTaskBkgColor: color('--selected'),
      critBkgColor: color('--removed'),
      critBorderColor: color('--danger'),
      critTextColor: color('--ink'),
      pieSectionTextColor: color('--action-ink'),
      pieOpacity: '1',
      taskTextClickableColor: color('--ink'),
      archGroupBorderColor: color('--muted'),
      archEdgeColor: color('--muted'),
      archEdgeArrowColor: color('--muted'),
      secondaryBorderColor: color('--muted'),
      tertiaryBorderColor: color('--muted'),
      wardleyEvolutionColor: color('--danger'),
      secondBkg: color('--warm'),
      labelBackground: color('--warm'),
      emSwimlaneBackgroundOdd: color('--warm'),
      emSwimlaneBackgroundStroke: color('--line'),
      ...Object.fromEntries(['Ui', 'Processor', 'ReadModel', 'Command', 'Event'].map(box => [`em${box}Fill`, color('--code')])),
      cynefin: {
        complexBg: color('--selected'),
        complicatedBg: color('--code'),
        clearBg: color('--added'),
        chaoticBg: color('--removed'),
        confusionBg: color('--warm'),
        cliffColor: color('--danger'),
      },
      xyChart: { plotColorPalette: fills.join() },
      packet: {
        startByteColor: color('--ink'),
        endByteColor: color('--ink'),
        labelColor: color('--ink'),
        titleColor: color('--ink'),
        blockStrokeColor: color('--ink'),
        blockFillColor: color('--code'),
      },
      ...Object.fromEntries(fills.flatMap((fill, i) =>
        [['pie' + (i + 1), fill], ['venn' + (i + 1), fill], ['git' + i, fill], ['gitBranchLabel' + i, color('--action-ink')],
          ['cScale' + i, color('--line')]])),
      useGradient: false,
      dropShadow: 'none',
    },
  });
  for (const figure of figures) {
    try {
      const { svg } = await mermaid.render('wenpad-diagram-' + ++next, figure.dataset.mermaid ?? '');
      figure.innerHTML = svg;
    } catch {
      // The colored source already inside the figure stays visible.
    }
  }
}
