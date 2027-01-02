// The parts of `npm run icons` that can be tested without the game's icons.
import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { cellOf, ICON_EDGE, ICON_SIZE, type Sheets } from '../src/core/icon-sheets.ts';

/** Takes the texts of `src/data/` by file name. Every `icon` in a file is in its sheet. */
export function wantedIcons(files: ReadonlyMap<string, string>): Sheets {
  const sheets: Record<string, number[]> = {};
  for (const [file, text] of files) {
    const icons = new Set<number>();
    JSON.parse(text, (key, value: unknown) => {
      if (key === 'icon' && typeof value === 'number') icons.add(value);
      return value;
    });
    sheets[file.replace(/\.json$/, '')] = [...icons].sort((a, b) => a - b);
  }
  return sheets;
}

/** For wow.export, which lists a texture as `interface/icons/<name>.blp [<id>]`. */
export function filterFor(ids: readonly number[]): string {
  return `\\[(${ids.join('|')})\\]$`;
}

const PNG_START = Buffer.from('\x89PNG\r\n\x1a\n\0\0\0\rIHDR', 'latin1');
const PNG_END = Buffer.from('0000000049454e44ae426082', 'hex');

/** Whether it is a PNG, square as its header says, and not cut off: an export can stop midway. */
export function isUsable(png: Buffer): boolean {
  if (png.length < 24 || !png.subarray(0, PNG_START.length).equals(PNG_START)) return false;
  if (!png.subarray(-PNG_END.length).equals(PNG_END)) return false;
  const width = png.readUInt32BE(16);
  return width > 0 && width === png.readUInt32BE(20);
}

/** The wanted icons that have no usable picture, in ascending order. */
export function missingIcons(
  wanted: ReadonlySet<number>,
  pictures: ReadonlyMap<number, Buffer>,
): number[] {
  const isMissing = (id: number) => !isUsable(pictures.get(id) ?? Buffer.alloc(0));
  return [...wanted].filter(isMissing).sort((a, b) => a - b);
}

/** Draws the PNGs on a canvas of the page, which must be Chromium's, and returns a WebP. */
export async function drawSheet(page: Page, icons: ReadonlyMap<number, Buffer>): Promise<Buffer> {
  const ids = [...icons.keys()];
  const pictures = [...icons].map(([id, png]) => ({
    id,
    url: `data:image/png;base64,${png.toString('base64')}`,
    ...cellOf(ids, id)!,
  }));
  const url = await page.evaluate(
    async ({ pictures, size, edge }) => {
      const canvasOf = (width: number, height: number) => {
        const canvas = Object.assign(document.createElement('canvas'), { width, height });
        // Drawn without the graphics card, so that it gives the same bytes everywhere.
        const context = canvas.getContext('2d', { willReadFrequently: true })!;
        context.imageSmoothingQuality = 'high';
        return { canvas, context };
      };
      const sheet = canvasOf(pictures[0]!.sheetWidth, pictures[0]!.sheetHeight);
      // Where the left edge, the icon and the right edge start and how long they are: first in the
      // icon, then in its cell. The same from top to bottom.
      const parts = [
        [0, 1, -edge, edge],
        [0, size, 0, size],
        [size - 1, 1, size, edge],
      ] as const;
      for (const { id, url, x, y } of pictures) {
        const image = new Image();
        image.src = url;
        await image.decode().catch(() => {
          throw new Error(`icon ${id} can't be read`);
        });
        const icon = canvasOf(size, size);
        icon.context.drawImage(image, 0, 0, size, size);
        for (const [fromX, width, toX, toWidth] of parts) {
          for (const [fromY, height, toY, toHeight] of parts) {
            const to = [x + toX, y + toY, toWidth, toHeight] as const;
            sheet.context.drawImage(icon.canvas, fromX, fromY, width, height, ...to);
          }
        }
      }
      return sheet.canvas.toDataURL('image/webp', 0.9);
    },
    { pictures, size: ICON_SIZE, edge: ICON_EDGE },
  );
  const [type, base64] = url.split(',');
  // A browser that can't write WebP gives a PNG, without an error.
  if (type !== 'data:image/webp;base64') throw new Error(`the browser made ${type}, not a WebP`);
  return Buffer.from(base64!, 'base64');
}

/**
 * Puts exactly these files into the folder. They are written beside it first and then swapped in, so
 * that an error leaves the folder as it was.
 */
export function replaceFolder(folder: string, files: ReadonlyMap<string, string | Buffer>): void {
  const [fresh, old] = [`${folder}.new`, `${folder}.old`];
  const remove = (path: string) => rmSync(path, { recursive: true, force: true });
  // What a killed run left. Without the folder itself, it was killed in the middle of the swap.
  if (!existsSync(folder) && existsSync(old)) renameSync(old, folder);
  remove(fresh);
  remove(old);
  const replaces = existsSync(folder);
  try {
    mkdirSync(fresh);
    for (const [name, content] of files) writeFileSync(join(fresh, name), content);
    if (replaces) renameSync(folder, old);
    try {
      renameSync(fresh, folder);
    } catch (error) {
      if (replaces) renameSync(old, folder);
      throw error;
    }
  } catch (error) {
    remove(fresh);
    throw error;
  }
  try {
    remove(old);
  } catch {
    // The new folder is in place. The next run removes the old one, or says why it can't.
  }
}
