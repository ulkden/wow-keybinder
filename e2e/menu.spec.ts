import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const COMMON = [
  'Racials',
  'Consumables',
  'Gear',
  'Craftables/Utility',
  'Game Functions',
  'Raid Markers',
];

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const menu = (page: Page) => page.getByRole('region', { name: 'Abilities, items and functions' });
const row = (page: Page, name: string) => menu(page).getByRole('button', { name, exact: true });
const names = (page: Page, level: number) => menu(page).getByRole('heading', { level });
const entries = (page: Page) => menu(page).getByRole('listitem');

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await button(page, 'Mage').click();
  await expect(names(page, 4)).toHaveText(['Arcane', 'Fire', 'Frost', 'General']);
});

test('sections and groups fold by click and by keyboard', async ({ page }) => {
  await expect(names(page, 3)).toHaveText(['Mage', ...COMMON]);
  await expect(menu(page).getByRole('button', { expanded: true })).toHaveText(['Mage']);
  const racials = row(page, 'Racials');
  await racials.click();
  await expect(row(page, 'Gnome')).toBeVisible();
  await racials.press('Enter');
  await expect(row(page, 'Gnome')).toHaveCount(0);
  await racials.press('Space');
  await expect(racials).toHaveAttribute('aria-expanded', 'true');
  await expect(entries(page)).toHaveCount(0);
  await row(page, 'Gnome').press('Enter');
  await expect(entries(page)).toHaveText(['Escape Artist', 'Eureka!']); // one of five Eureka!

  await button(page, 'Change class').click();
  await button(page, 'Druid').click();
  await expect(names(page, 3)).toHaveText(['Druid', ...COMMON]);
  await expect(names(page, 4)).toHaveText(['Balance', 'Feral Combat', 'Restoration']);
});

test('lower ranks are shown on demand', async ({ page }) => {
  const fireballs = entries(page).filter({ hasText: /^Fireball/ });
  const all = Array.from({ length: 12 }, (_, index) => `Fireball Rank ${12 - index}`);
  await row(page, 'Fire').click();
  await expect(fireballs).toHaveText(['Fireball Rank 12']);
  await row(page, 'Show lower ranks').click();
  await expect(menu(page).getByRole('button', { pressed: true })).toHaveText('Show lower ranks');
  await expect(fireballs).toHaveText(all);
  await row(page, 'Show lower ranks').press('Enter');
  await expect(fireballs).toHaveText(['Fireball Rank 12']);
});

for (const [width, height] of [
  [1280, 720],
  [1023, 720],
  [320, 640],
] as const) {
  test(`fits at ${width} px with everything open`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    const box = async () => (await menu(page).boundingBox())!;
    const before = await box();
    await row(page, 'Show lower ranks').click();
    for (const name of COMMON) await row(page, name).click();
    const groups = names(page, 4).getByRole('button', { expanded: false });
    for (let left = await groups.count(); left > 0; left--) await groups.first().click();
    expect(await entries(page).count()).toBeGreaterThan(900);

    expect(await box()).toEqual(before);
    const board = (await page.getByRole('toolbar', { name: 'Keyboard' }).boundingBox())!;
    if (width >= 1024) expect(before.x + before.width).toBeLessThanOrEqual(board.x);
    else expect(before.y + before.height).toBeLessThanOrEqual(board.y);
    const sideways = await page.evaluate(() =>
      [document.documentElement, document.querySelector('.list')!].map(
        ({ scrollWidth, clientWidth }) => scrollWidth - clientWidth,
      ),
    );
    expect(sideways).toEqual([0, 0]);
    if (width >= 1024) await expect(page.getByRole('contentinfo')).toBeInViewport({ ratio: 1 });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath(`menu-${width}.png`) });
  });
}

test('Tab reaches every row with its ring, and Page Down scrolls', async ({
  page,
  browserName,
}) => {
  test.skip(browserName === 'webkit', "WebKit on macOS doesn't tab to buttons");
  for (const name of ['Arcane', 'Frost', 'Racials', 'Gnome']) await row(page, name).click();
  const stops = await menu(page).getByRole('button').allTextContents();
  /** The space around the focused row that the list doesn't cut off, above and below. */
  const room = () =>
    page.evaluate(() => {
      const inner = document.activeElement!.getBoundingClientRect();
      const outer = document.querySelector('.list')!.getBoundingClientRect();
      return Math.min(inner.top - outer.top, outer.bottom - inner.bottom);
    });
  await button(page, 'Change class').focus();
  await page.keyboard.press('Tab'); // onto the search field
  for (const name of stops) {
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveText(name);
    if (name !== stops[0]) expect(await room(), name).toBeGreaterThanOrEqual(6);
  }
  for (const name of stops.slice(1, -1).reverse()) {
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator(':focus')).toHaveText(name);
    expect(await room(), name).toBeGreaterThanOrEqual(6);
  }
  const top = () => page.locator('.list').evaluate((list) => list.scrollTop);
  const before = await top();
  await page.keyboard.press('PageDown'); // a row that isn't a button can still be reached
  await expect.poll(top).toBeGreaterThan(before);
  await row(page, 'Raid Markers').focus();
  await page.keyboard.press('Tab');
  await expect(button(page, 'Shift')).toBeFocused();
});
