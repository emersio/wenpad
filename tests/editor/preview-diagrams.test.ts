// @vitest-environment jsdom
import { vi } from 'vitest';
import { renderDiagrams } from '@/preview-diagrams';
const palette = { '--accent': '#111111', '--action-ink': '#222222', '--ink': '#333333', '--line': '#444444', '--surface': '#555555' };
beforeEach(() => { vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null); });
afterEach(() => { vi.restoreAllMocks(); });
async function render(source: string) {
  const figure = document.createElement('figure');
  figure.dataset.mermaid = source;
  figure.textContent = source;
  for (const [name, value] of Object.entries(palette)) figure.style.setProperty(name, value);
  document.body.replaceChildren(figure);
  await renderDiagrams([figure]);
  return figure;
}
it.each([
  ['radar curves', 'radar-beta\n axis a["A"], b["B"], c["C"]\n curve x["X"]{3,4,5}\n curve y["Y"]{5,2,3}',
    ['.radarCurve-0', '.radarCurve-1', '.radarLegendBox-0', '.radarLegendBox-1']],
  ['chart bars', 'xychart-beta\n x-axis [a, b]\n bar [3, 6]', ['[class*="bar-plot"] rect']],
  ['mind map lines', 'mindmap\n root((Root))\n  One', ['[class*="section-edge"]']],
])('draws the %s that document.css colors', async (_, source, selectors) => {
  const figure = await render(source);
  for (const selector of selectors) expect(figure.querySelector(selector), selector).not.toBeNull();
});
it('labels git branches in the ink for accent fills', async () => {
  const figure = await render('gitGraph\n commit\n branch dev\n commit');
  expect([...figure.querySelectorAll('.branchLabel text')].map(label => label.getAttribute('fill'))).toEqual(['#222222', '#222222']);
});
it('keeps the source of a diagram Mermaid cannot parse', async () => {
  const figure = await render('graph LR\n A[[[ -->');
  expect(figure.querySelector('svg')).toBeNull();
  expect(figure.textContent).toBe('graph LR\n A[[[ -->');
});
it.each([
  ['math labels', 'graph LR\n A["$$x^2$$"] --> B', '[role="math"]'],
  ['the hand-drawn look', '---\nconfig:\n  look: handDrawn\n---\ngraph LR\n A --> B', '.node path'],
])('draws %s', async (_, source, selector) => {
  expect((await render(source)).querySelector(selector)).not.toBeNull();
});
it('lays a diagram out with ELK when it asks for it', async () => {
  const graph = 'graph TD\n A --> B & C & D\n B --> E\n C --> E & F\n D --> F\n F --> A\n subgraph S\n B\n C\n end';
  const layout = async (source: string) => [...(await render(source)).querySelectorAll('.node')].map(node => node.getAttribute('transform'));
  expect(await layout('---\nconfig:\n  layout: elk\n---\n' + graph)).not.toEqual(await layout(graph));
});
