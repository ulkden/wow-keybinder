import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { watchChanges } from './checks.ts';

const toolbar = (page: Page, name: string) => page.getByRole('toolbar', { name, exact: true });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const remove = (page: Page) => button(page, 'Remove a mouse button');
const add = (page: Page) => button(page, 'Add a mouse button');

const M3 = 'Middle Mouse M3';

/** Checks the row and the number beside it. */
async function expectRow(page: Page, count: number, prefix = '') {
  const names = Array.from({ length: count }, (_, i) => (i === 2 ? M3 : `M${i + 1}`));
  const row = toolbar(page, 'Mouse').getByRole('button');
  expect(await row.evaluateAll((all) => all.map((one) => one.ariaLabel))).toEqual(
    [...names, 'Wheel Up', 'Wheel Down'].map((name) => prefix + name),
  );
  await expect(page.getByRole('status').filter({ hasText: 'Mouse' })).toHaveText(
    `Mouse buttons: ${count}`,
  );
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await button(page, 'Mage').click();
});

test('has five buttons and the wheel, on every layer', async ({ page }, testInfo) => {
  await expectRow(page, 5);
  await button(page, 'Shift').click();
  await expectRow(page, 5, 'Shift+');
  await page.screenshot({ path: testInfo.outputPath('mouse.png') });
});

test('the count goes from 1 to 20, and the control stays in place', async ({ page }, testInfo) => {
  for (const [control, limit, steps] of [
    [remove(page), 1, 4],
    [add(page), 20, 19],
  ] as const) {
    const { x } = (await control.boundingBox())!;
    for (let step = 0; step < steps; step++) await control.click();
    expect((await control.boundingBox())!.x).toBeCloseTo(x, 1);
    await expectRow(page, limit);
    // At the limit it keeps the focus and does nothing.
    await expect(control).toHaveAttribute('aria-disabled', 'true');
    await control.focus();
    await page.keyboard.press('Enter');
    await expect(control).toBeFocused();
    await expectRow(page, limit);
  }
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({ path: testInfo.outputPath('mouse-20.png'), fullPage: true });
  await button(page, 'Change class').click();
  await button(page, 'Druid').click();
  await expectRow(page, 20);
});

test('the middle button says what it is, in full when nothing is on it', async ({
  page,
}, testInfo) => {
  const m3 = button(page, M3);
  await expect(m3).toHaveText('Middle Mouse (M3)');
  const tooBig = await m3.evaluate((key) => [
    key.scrollWidth - key.clientWidth,
    key.scrollHeight - key.clientHeight,
  ]);
  expect(tooBig).toEqual([0, 0]);
  await page.screenshot({ path: testInfo.outputPath('m3.png') });
});

for (const width of [1280, 1024, 768]) {
  test(`"−" and "+" stay under a still mouse, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 });
    const toEnd = () =>
      page.evaluate(() => {
        scrollTo(0, document.body.scrollHeight);
        return scrollY;
      });
    /** From the top of the window: a key, "−" and "+" */
    const places = () =>
      page
        .locator('[data-key=KeyC], .count > button')
        .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().y));
    for (const [control, limit] of [
      [add(page), 20],
      [remove(page), 1],
    ] as const) {
      expect(await toEnd()).toBeGreaterThan(0);
      const before = await places();
      expect(before).toHaveLength(3);
      const { x, y } = (await control.boundingBox())!;
      for (let step = 0; step < 19; step++) {
        await page.mouse.click(x + 10, y + 10);
        expect(await places()).toEqual(before);
      }
      await expectRow(page, limit);
    }
  });
}

test('the arrow keys move in the row, and only there', async ({ page }) => {
  await button(page, 'M2').click();
  for (const [arrow, name] of [
    ['Right', M3],
    ['Right', 'M4'],
    ['Left', M3],
    ['Right', 'M4'],
    ['Right', 'M5'],
    ['Right', 'Wheel Up'],
    ['Up', 'Wheel Up'],
    ['Right', 'Wheel Down'],
    ['Right', 'Wheel Down'],
    ['Left', 'Wheel Up'],
    ['Left', 'M5'],
  ] as const) {
    await page.keyboard.press(`Arrow${arrow}`);
    await expect(button(page, name)).toBeFocused();
  }
});

test('a removed button hands on its focus and its Tab stop', async ({ page }) => {
  const press = (control: ReturnType<typeof add>) =>
    control.evaluate((element) => (element as HTMLElement).click()); // leaves the focus alone
  await button(page, 'M5').click();
  await press(remove(page));
  await expect(button(page, 'M4')).toBeFocused();
  await press(add(page));
  await expect(button(page, 'M4')).toBeFocused();

  await button(page, 'M5').click();
  await remove(page).focus();
  await page.keyboard.press('Enter');
  await expect(remove(page)).toBeFocused();
  await expect(toolbar(page, 'Mouse').locator('[tabindex="0"]')).toHaveAccessibleName('M4');
});

test('removing a button changes only the row, the number and "Reset"', async ({ page }) => {
  await button(page, 'M5').focus(); // now it is the Tab stop
  await remove(page).focus();
  const changes = await watchChanges(page);
  await page.keyboard.press('Enter');
  await expectRow(page, 4);
  const row = 'M1M2Middle Mouse (M3)M4↑ Wheel↓ Wheel'; // it has no name of its own
  expect([...new Set(await changes.jsonValue())].sort()).toEqual(
    [
      `${row} childList`,
      `${row} style`,
      'M4 tabindex',
      'Reset aria-disabled',
      'Wheel Down style',
      'Wheel Up style',
      '4 characterData', // the number
    ].sort(),
  );
});

test('Tab goes from the keyboard to the control and the row', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', "WebKit on macOS doesn't tab to buttons");
  await button(page, 'Esc').focus();
  for (const next of [remove(page), add(page), button(page, 'M1')]) {
    await page.keyboard.press('Tab');
    await expect(next).toBeFocused();
  }
  await page.keyboard.press('Tab');
  await expect(toolbar(page, 'Mouse').locator(':focus')).toHaveCount(0);
});

test('at 320 px only the row scrolls sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await button(page, 'M5').click();
  for (let step = 0; step < 2; step++) await page.keyboard.press('ArrowRight');
  await expect(button(page, 'Wheel Down')).toBeInViewport({ ratio: 1 });
  const sideways = await page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement;
    return scrollWidth - clientWidth;
  });
  expect(sideways).toBeLessThanOrEqual(0);
});
