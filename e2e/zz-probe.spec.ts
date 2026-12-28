import { test } from '@playwright/test';

// Temporary, for CI only: which events WebKit sends when the wheel scrolls during a press.
for (let run = 0; run < 12; run++) {
  test(`probe ${run}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'webkit');
    await page.setViewportSize({ width: 1024, height: 720 });
    await page.addInitScript(() => {
      const log: string[] = [];
      Object.assign(window, { log });
      for (const type of [
        ...['pointermove', 'pointerover', 'pointercancel', 'pointerup', 'pointerdown', 'mousemove'],
        ...['blur', 'dragstart', 'wheel', 'scroll', 'keydown', 'contextmenu'],
      ])
        addEventListener(
          type,
          (event) => {
            const { buttons, clientX, clientY, pointerType } = event as PointerEvent;
            const on = event.target instanceof Element ? event.target.closest('[data-key]') : null;
            const label = document.querySelector('main > .panel')?.textContent.trim();
            log.push(
              `${Math.round(event.timeStamp)} ${type} b${buttons} ${clientX},${clientY} ${pointerType} t=${event.isTrusted} on=${on?.getAttribute('data-key')} label=${label}`,
            );
          },
          true,
        );
    });
    await page.goto('./');
    await page.getByRole('button', { name: 'Mage', exact: true }).click();
    await page.getByRole('button', { name: 'Fire', exact: true }).click();
    const middle = async (selector: string) => {
      const one = page.locator(selector).first();
      await one.scrollIntoViewIfNeeded();
      const { x, y, width, height } = (await one.boundingBox())!;
      return [x + width / 2, y + height / 2] as const;
    };
    await page.mouse.move(...(await middle('li > .row:has-text("Fireball")')), { steps: 5 });
    await page.mouse.down();
    const [x, y] = await middle('[data-key="KeyT"]');
    await page.mouse.move(x, y, { steps: 5 });
    await page.evaluate(() => (window as unknown as { log: string[] }).log.push('--- wheel'));
    await page.mouse.wheel(300, 0);
    await page.waitForTimeout(run % 2 ? 1500 : 150);
    await page.evaluate(() => (window as unknown as { log: string[] }).log.push('--- 1 px'));
    await page.mouse.move(x, y + 1);
    await page.waitForTimeout(300);
    const log = await page.evaluate(() => (window as unknown as { log: string[] }).log);
    const hover = await page.locator('.slot:hover').count();
    console.log(
      `PROBE ${run} hover=${hover}\n${log.slice(log.indexOf('--- wheel') - 3).join('\n')}`,
    );
  });
}
