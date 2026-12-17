import { globSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { IComponentSide } from '@mosetta/react';
import { renderTile } from '@mosetta/testing';
import { describe, expect, it, vi } from 'vitest';

const components = globSync('tiles/**/*.component.tsx').sort();

describe('Tile previews', () => {
  it('discovers the palette', () => {
    expect(components.length).toBeGreaterThanOrEqual(5);
  });

  it('reserves the sample slide proportions before the images load', async () => {
    const { default: slider } = await import('../tiles/slider/slider.editor');
    expect(slider.preview).toMatchObject({
      children: [{ children: Array.from({ length: 3 }, () => ({
        settings: { styles: { root: { base: { aspectRatio: '3 / 2' } } } },
      })) }],
    });
  });

  for (const file of components) {
    const name = basename(file, '.component.tsx');
    it.each(['palette', true] as const)(name + ' renders offline in preview %s', async (previewMode) => {
      const { default: tile } = await import(pathToFileURL(resolve(file)).href) as { default: IComponentSide<Record<string, unknown>> };
      const fetch = vi.fn().mockRejectedValue(new Error('Unexpected request in preview'));
      vi.stubGlobal('fetch', fetch);
      const errors = vi.spyOn(console, 'error');
      try {
        await using view = await renderTile(tile, { previewMode, reference: '@preview/kit@0.0.1/' + name });
        await view.flush(6);
        expect(errors).not.toHaveBeenCalled();
        expect(fetch).not.toHaveBeenCalled();
        expect(view.actionCalls).toEqual([]);
        // The script tile is headless on a page, but still needs a visible specimen.
        if (previewMode === true && name === 'script') return;
        expect(view.text().trim() || view.query('img, video, svg, canvas, iframe, input, textarea, button, hr')).toBeTruthy();
      } finally {
        errors.mockRestore();
        vi.unstubAllGlobals();
      }
    });
  }
});
