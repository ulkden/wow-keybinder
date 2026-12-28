import { test } from '@playwright/test';

test('probe', async ({ page, browserName }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Mage', exact: true }).click();
  await page.getByRole('button', { name: 'Fire', exact: true }).click();
  await page.evaluate(() => {
    const log = document.documentElement.dataset;
    for (const type of ['pointerdown', 'dragstart', 'pointercancel', 'pointerup', 'click'])
      addEventListener(type, () => (log.seen = `${log.seen ?? ''} ${type}`), true);
  });
  const key = page.locator('[data-key="KeyQ"]');
  for (const [all, style, wait, dx] of [
    [false, '', 600, 8],
    [true, '', 600, 0],
    [true, '', 600, 3],
    [true, '', 600, 8],
    [true, '', 0, 8],
    [true, 'none', 600, 8],
  ] as const) {
    await page.evaluate(
      ([value]) => {
        getSelection()!.removeAllRanges();
        delete document.documentElement.dataset.seen;
        for (const one of document.querySelectorAll<HTMLElement>('.slot'))
          one.style.setProperty('-webkit-user-select', value);
      },
      [style],
    );
    if (all) await page.keyboard.press('ControlOrMeta+a');
    const { x, y, width, height } = (await key.boundingBox())!;
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.down();
    await page.waitForTimeout(wait);
    if (dx) await page.mouse.move(x + width / 2 + dx, y + height / 2, { steps: 4 });
    await page.mouse.up();
    await page.waitForTimeout(200);
    const seen = await page.evaluate(() => document.documentElement.dataset.seen);
    console.log(`PROBE ${browserName} all=${all} style=${style} wait=${wait} dx=${dx}:${seen}`);
    await page.keyboard.press('Escape');
  }
});
