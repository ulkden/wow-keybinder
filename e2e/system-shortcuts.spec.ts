import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const UP = 'Ctrl+Up Arrow, macOS: opens Mission Control';

/** The names of the keys that show the sign. */
const signed = (page: Page) =>
  page
    .getByRole('toolbar')
    .getByRole('button')
    .evaluateAll((all) =>
      all
        .filter((key) => getComputedStyle(key, '::before').content === '"!"')
        .map((key) => key.ariaLabel),
    );

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await button(page, 'Mage').click();
});

test('a combination that a system uses has a sign, and its name says why', async ({
  page,
}, testInfo) => {
  expect(await signed(page)).toEqual([]);
  await button(page, 'Ctrl').click();
  const names = await signed(page);
  expect(names).toHaveLength(14);
  expect(names).toEqual(
    expect.arrayContaining([
      UP,
      'Ctrl+Spacebar, macOS: switches the input source if you use several',
      'Ctrl+M1, macOS: refused by the game',
    ]),
  );
  await button(page, 'Windows').click();
  expect(await signed(page)).toEqual([
    'Ctrl+Esc, Windows: opens the Start menu',
    'Ctrl+Spacebar, Windows: switches Chinese input',
  ]);
  await button(page, 'Ctrl').click();
  expect(await signed(page)).toEqual([
    'Print Screen, Windows: takes a screenshot',
    'Left Win, Windows: opens the Start menu',
    'Right Win, Windows: opens the Start menu',
  ]);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({ path: testInfo.outputPath('system-shortcuts.png') });
});

test('the line below says it too, for the pointer and for the focus', async ({ page }) => {
  await button(page, 'Ctrl').click();
  const line = page.locator('p.line');
  await button(page, 'Ctrl+Right Shift').hover();
  await button(page, UP).hover();
  await expect(line).toHaveText(UP);
  await button(page, 'Ctrl+Right Shift').hover();
  await expect(line).toHaveText('');
  await button(page, 'Ctrl+Right Shift').click();
  await page.keyboard.press('ArrowRight');
  await expect(button(page, UP)).toBeFocused();
  await expect(line).toHaveText(UP);
});
