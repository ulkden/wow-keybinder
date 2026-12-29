import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { watchChanges } from './checks.ts';

const NAMES = ['Shift', 'Ctrl', 'Alt', 'Command (Mac only)'];
const modifiers = (page: Page) =>
  page.getByRole('group', { name: 'Modifiers', exact: true }).getByRole('button');
const keys = (page: Page) => page.getByRole('toolbar', { name: 'Keyboard' }).getByRole('button');
const pressed = (page: Page) =>
  modifiers(page).evaluateAll((all) => all.map((button) => button.ariaPressed === 'true'));

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Mage', exact: true }).click();
});

test('every combination of the four buttons is a layer of its own', async ({ page }) => {
  await expect(modifiers(page)).toHaveCount(4);
  for (const [index, name] of NAMES.entries())
    await expect(modifiers(page).nth(index)).toHaveAccessibleName(name);
  expect(await pressed(page)).toEqual([false, false, false, false]);

  // The Gray code: each step presses one button, and all 16 combinations come once.
  const seen = new Set<string>();
  for (let step = 1; step <= 16; step++) {
    const on = await pressed(page);
    const prefix = ['Shift+', 'Ctrl+', 'Alt+', 'Command+'].filter((_, i) => on[i]).join('');
    for (const [index, name] of [
      [1, 'F1'],
      [32, 'Page Up'],
      [103, 'Num Pad Period'],
    ] as const)
      await expect(keys(page).nth(index)).toHaveAccessibleName(prefix + name);
    seen.add(prefix);
    await modifiers(page)
      .nth(Math.min(3, Math.log2(step & -step)))
      .click();
    const code = (step % 16) ^ ((step % 16) >> 1);
    expect(await pressed(page), `step ${step}`).toEqual([1, 2, 4, 8].map((bit) => !!(code & bit)));
  }
  expect(seen.size).toBe(16);
  expect(await pressed(page)).toEqual([false, false, false, false]);
  await expect(keys(page).first()).toHaveAccessibleName('Esc');
});

test('works by keyboard, and keeps the focus and the Tab stop', async ({ page }) => {
  await keys(page).nth(40).click();
  for (const key of ['Enter', 'Space']) {
    await modifiers(page).nth(1).focus();
    await page.keyboard.press(key);
    await expect(modifiers(page).nth(1)).toBeFocused();
    await expect(modifiers(page).nth(1)).toHaveAttribute('aria-pressed', String(key === 'Enter'));
    await expect(keys(page).nth(40)).toHaveAttribute('tabindex', '0');
  }
});

test('a modifier changes only names, signs, the line and what stands on the keys', async ({
  page,
}) => {
  const line = page.locator('p.line');
  const slots = page.getByRole('toolbar').getByRole('button');
  const all = () =>
    slots.evaluateAll((every) => every.map((one) => [one.ariaLabel!, one.className] as const));
  await keys(page).nth(1).click();
  await page.getByRole('button', { name: 'Fire', exact: true }).click();
  await page.getByRole('listitem').getByRole('button', { name: 'Fireball Rank 12' }).click();
  await keys(page).nth(1).focus();
  await expect(line).toHaveText('F1, Fireball (Rank 12)');

  const before = await all();
  expect(before).toHaveLength(111);
  const changes = await watchChanges(page);
  // In a script, so that the focus stays on F1
  await modifiers(page)
    .first()
    .evaluate((shift) => (shift as HTMLElement).click());
  const faded = 'Shift+F1, empty, plain key: Fireball (Rank 12)';
  await expect(keys(page).nth(1)).toHaveAccessibleName(faded);
  await expect(keys(page).nth(1)).toBeFocused();
  await expect(line).toHaveText(faded);
  const after = await all();
  const signs = after.filter(([, looks], index) => looks !== before[index]![1]);
  expect(signs.length).toBeGreaterThan(0);
  expect([...new Set(await changes.jsonValue())].sort()).toEqual(
    [
      `${faded} characterData`, // the line
      'Shift aria-pressed',
      ...after.map(([name]) => `${name} aria-label`),
      ...signs.map(([name]) => `${name} class`),
    ].sort(),
  );
});

test('the layer stays when the class changes, and a reload starts on the base layer', async ({
  page,
}) => {
  await modifiers(page).nth(2).click();
  await page.getByRole('button', { name: 'Change class' }).click();
  await page.getByRole('button', { name: 'Druid', exact: true }).click();
  expect(await pressed(page)).toEqual([false, false, true, false]);
  await expect(keys(page).nth(1)).toHaveAccessibleName('Alt+F1');

  await page.reload();
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Druid');
  expect(await pressed(page)).toEqual([false, false, false, false]);
  await expect(keys(page).first()).toHaveAccessibleName('Esc');
});

test('with every modifier on, axe finds nothing and the page still fits', async ({
  page,
}, testInfo) => {
  for (const index of [0, 1, 2, 3]) await modifiers(page).nth(index).click();
  expect(await pressed(page)).toEqual([true, true, true, true]);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await expect(page.getByRole('contentinfo')).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: testInfo.outputPath('layers.png') });

  await page.setViewportSize({ width: 320, height: 640 });
  const sideways = await page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement;
    return scrollWidth - clientWidth;
  });
  expect(sideways).toBeLessThanOrEqual(0);
  await page.screenshot({ path: testInfo.outputPath('layers-320.png') });
});
