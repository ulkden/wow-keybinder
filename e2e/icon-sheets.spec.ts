import { expect, test, type Page } from '@playwright/test';
import { cellOf, ICON_EDGE, ICON_SIZE } from '../src/core/icon-sheets.ts';
import { drawSheet } from '../tools/icons.ts';

test.skip(
  ({ browserName }) => browserName !== 'chromium',
  'npm run icons uses only Chromium, and no other browser has to write WebP',
);

type Colour = readonly [red: number, green: number, blue: number];
const RED: Colour = [200, 30, 30];
const GREEN: Colour = [30, 160, 60];
const BLUE: Colour = [40, 60, 200];

/** A PNG whose left and right halves have these colours. */
async function picture(page: Page, size: number, left: Colour, right = left): Promise<Buffer> {
  const url = await page.evaluate(
    ({ size, left, right }) => {
      const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
      const context = canvas.getContext('2d')!;
      context.fillStyle = `rgb(${left.join()})`;
      context.fillRect(0, 0, size, size);
      context.fillStyle = `rgb(${right.join()})`;
      context.fillRect(size / 2, 0, size / 2, size);
      return canvas.toDataURL('image/png');
    },
    { size, left, right },
  );
  return Buffer.from(url.split(',')[1]!, 'base64');
}

/** The size of a picture, and its pixels as red, green, blue and alpha. */
const read = (page: Page, webp: Buffer) =>
  page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/webp;base64,${base64}`;
    await image.decode();
    const { width, height } = image;
    const canvas = Object.assign(document.createElement('canvas'), { width, height });
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    return { width, height, pixels: [...context.getImageData(0, 0, width, height).data] };
  }, webp.toString('base64'));

test('each icon is in its cell, with its edge repeated around it', async ({ page }) => {
  // Two rows. The last one is larger, and has two colours to show that all of it is there.
  const ids = Array.from({ length: 17 }, (_, index) => 1000 + index);
  const colours = ids.map((_, index) => [RED, GREEN, BLUE][index % 3]!);
  const icons = new Map<number, Buffer>();
  for (const [index, id] of ids.entries()) {
    const last = index === 16;
    icons.set(id, await picture(page, last ? 128 : 64, colours[index]!, last ? RED : undefined));
  }

  const { width, height, pixels } = await read(page, await drawSheet(page, icons));

  const wrong: string[] = [];
  for (const [index, id] of ids.entries()) {
    const { x, y, sheetWidth, sheetHeight } = cellOf(ids, id)!;
    expect([width, height]).toEqual([sheetWidth, sheetHeight]);
    for (let down = -ICON_EDGE; down < ICON_SIZE + ICON_EDGE; down += 1) {
      for (let right = -ICON_EDGE; right < ICON_SIZE + ICON_EDGE; right += 1) {
        const half = index === 16 ? right - ICON_SIZE / 2 : -ICON_SIZE;
        if (half >= -4 && half < 4) continue; // WebP blurs where two colours meet.
        const colour = half < 0 ? colours[index]! : RED;
        const at = ((y + down) * width + x + right) * 4;
        const off = [...colour, 255].map((value, part) => Math.abs(value - pixels[at + part]!));
        // WebP mixes the outermost px of a cell with the next one: that is what the edge is for.
        const outermost = [right, down].some((px) => px === -ICON_EDGE || px === ICON_SIZE + 1);
        if (Math.max(...off) > (outermost ? 80 : 12))
          wrong.push(`${id} at ${right}, ${down}: off by ${off.join()}`);
      }
    }
  }
  expect(wrong).toEqual([]);
});

test('a picture that cannot be read is an error that names it', async ({ page }) => {
  const good = await picture(page, 64, RED);
  const icons = new Map([
    [1000, good],
    [1001, good.subarray(0, 30)],
  ]);
  await expect(drawSheet(page, icons)).rejects.toThrow("icon 1001 can't be read");
});
