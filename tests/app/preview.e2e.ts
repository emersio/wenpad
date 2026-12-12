import { basename } from 'node:path';
import { $, $$, browser, expect } from '@wdio/globals';
import { folder, openFile, openFolder, pageErrors, reset } from './kit';

const dot = [...Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')];
const showPreview = () => $('[aria-label="Document view"] [data-mode="preview"]').click();

describe('preview', () => {
  beforeEach(reset);
  afterEach(async () => expect(await pageErrors()).toEqual([]));

  it('folder images show in Preview', async () => {
    const root = await folder({ 'a.md': '![Dot](images/dot.png)\n', 'images/dot.png': dot });
    await openFolder(root);
    await $(`dialog[aria-label="Open a file in ${basename(root)}"] button[title="a.md"]`).click();
    await expect($('#document-title')).toHaveText('a.md');
    await showPreview();
    await browser.waitUntil(() => browser.execute(() => {
      const image = document.querySelector<HTMLImageElement>('#editor [data-readable] img[alt="Dot"]');
      return !!image?.complete && image.naturalWidth === 1;
    }), { timeoutMsg: 'the image never showed' });
  });

  it('a Mermaid diagram draws, and an invalid one stays as source', async () => {
    await openFile('d.md', '```mermaid\nnot a diagram\n```\n\n```mermaid\ngraph TD\n  A --> B\n```\n');
    await showPreview();
    const [invalid, valid] = await $$('#editor [data-readable] .preview-diagram');
    // Diagrams draw in order, so the invalid one has had its turn once the valid one is drawn.
    await expect(valid.$('svg')).toBeExisting();
    await expect(invalid.$('svg')).not.toBeExisting();
    await expect(invalid.$('pre')).toHaveText('not a diagram');
  });
});
