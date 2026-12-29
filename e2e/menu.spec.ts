import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { watchChanges } from './checks.ts';

const COMMON = [
  'Racials',
  'Consumables',
  'Gear',
  'Craftables/Utility',
  'Game Functions',
  'Target Markers',
  'Macro/Generic',
];

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const menu = (page: Page) => page.getByRole('region', { name: 'Abilities, items and functions' });
const row = (page: Page, name: string) => menu(page).getByRole('button', { name, exact: true });
const names = (page: Page, level: number) => menu(page).getByRole('heading', { level });
const entries = (page: Page) => menu(page).getByRole('listitem');
/** The entries of an open group */
const inGroup = (page: Page, name: string) =>
  page.locator(`h4:has-text("${name}") + ul`).getByRole('button');
const top = (page: Page) => page.locator('.list').evaluate((list) => list.scrollTop);
/** The space around the focused row that the list doesn't cut off, above and below. */
const room = (page: Page) =>
  page.evaluate(() => {
    const inner = document.activeElement!.getBoundingClientRect();
    const outer = document.querySelector('.list')!.getBoundingClientRect();
    return Math.min(inner.top - outer.top, outer.bottom - inner.bottom);
  });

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
    // The menu's end is at the window's. A click there would scroll the page, and look like a jump.
    if (width === 320) await menu(page).evaluate((one) => one.scrollIntoView({ block: 'center' }));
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

test('Tab reaches every fold and one entry of each list with its ring, and Page Down scrolls', async ({
  page,
  browserName,
}) => {
  test.skip(browserName === 'webkit', "WebKit on macOS doesn't tab to buttons");
  for (const name of ['Arcane', 'Frost', 'Racials', 'Gnome']) await row(page, name).click();
  // Of the entries, only the first of each list
  const stops = await menu(page).locator('button:not(li + li > button)').allTextContents();
  await button(page, 'Change class').focus();
  await page.keyboard.press('Tab'); // onto the search field
  for (const name of stops) {
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveText(name);
    if (name !== stops[0]) expect(await room(page), name).toBeGreaterThanOrEqual(6);
  }
  for (const name of stops.slice(1, -1).reverse()) {
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator(':focus')).toHaveText(name);
    expect(await room(page), name).toBeGreaterThanOrEqual(6);
  }
  const before = await top(page);
  await page.keyboard.press('PageDown');
  await expect.poll(() => top(page)).toBeGreaterThan(before);
  await row(page, 'Macro/Generic').focus();
  await page.keyboard.press('Tab');
  await expect(button(page, 'Shift')).toBeFocused();
});

test('Tab goes back to the entry that had the focus', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', "WebKit on macOS doesn't tab to buttons");
  for (const name of ['Arcane', 'Fire']) await row(page, name).click();
  await row(page, 'Arcane').focus();
  await page.keyboard.press('Tab');
  await expect(inGroup(page, 'Arcane').first()).toBeFocused();
  for (let i = 0; i < 2; i++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Tab');
  await expect(row(page, 'Fire')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(inGroup(page, 'Arcane').nth(2)).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(row(page, 'Arcane')).toBeFocused();
});

test('arrow keys, Home and End move in one list', async ({ page }) => {
  await row(page, 'Fire').click();
  await row(page, 'Gear').click();
  await row(page, 'Accessories').click();
  const all = inGroup(page, 'Accessories');
  const last = 132;
  await expect(all).toHaveCount(last + 1);
  /** Presses a key that has nothing to do, and checks that nothing moves or scrolls. */
  const expectStill = async (press: string, index: number) => {
    const before = await top(page);
    await page.keyboard.press(press);
    await page.waitForTimeout(300); // for a scroll that shouldn't come
    await expect(all.nth(index), press).toBeFocused();
    expect(await top(page), press).toBe(before);
  };
  await all.first().focus();
  await expectStill('ArrowUp', 0);
  await expectStill('Home', 0);
  for (let index = 1; index <= last; index++) {
    await page.keyboard.press('ArrowDown');
    await expect(all.nth(index)).toBeFocused();
    expect(await room(page), `entry ${index}`).toBeGreaterThanOrEqual(6);
  }
  await expectStill('ArrowDown', last);
  await expectStill('End', last);
  await page.keyboard.press('ArrowUp');
  await expect(all.nth(last - 1)).toBeFocused();
  for (const [press, index] of [
    ['Home', 0],
    ['End', last],
  ] as const) {
    await page.keyboard.press(press);
    await expect(all.nth(index)).toBeFocused();
    expect(await room(page), press).toBeGreaterThanOrEqual(6);
  }
  for (const modifier of ['Shift', 'Control', 'Alt', 'Meta']) {
    await page.keyboard.press(`${modifier}+ArrowUp`);
    await expect(all.nth(last), modifier).toBeFocused();
  }
  for (const name of ['Fire', 'Accessories'])
    await expect(page.locator(`h4:has-text("${name}") + ul [tabindex="0"]`)).toHaveCount(1);
});

test('a list keeps its Tab stop while the entry is hidden', async ({ page }) => {
  await row(page, 'Fire').click();
  await row(page, 'Show lower ranks').click();
  const stop = page.locator('li [tabindex="0"]');
  await expect(stop).toHaveText((await inGroup(page, 'Fire').first().textContent())!);
  await row(page, 'Fireball Rank 4').focus();
  await expect(stop).toHaveText('Fireball Rank 4');
  await row(page, 'Show lower ranks').click();
  await expect(stop).toHaveText((await inGroup(page, 'Fire').first().textContent())!);
  await row(page, 'Show lower ranks').click();
  await expect(stop).toHaveText('Fireball Rank 4');
  for (let i = 0; i < 2; i++) await row(page, 'Fire').click();
  await expect(stop).toHaveText('Fireball Rank 4');
});

test('an arrow key goes on from a click, and changes only two Tab stops', async ({ page }) => {
  await row(page, 'Fire').click();
  const all = inGroup(page, 'Fire');
  await all.nth(1).click();
  await expect(all.nth(1)).toBeFocused();
  await expect(all.nth(1)).toHaveCSS('outline-style', 'none');
  const changes = await watchChanges(page);
  await page.keyboard.press('ArrowDown');
  await expect(all.nth(2)).toBeFocused();
  await expect(all.nth(2)).toHaveCSS('outline-style', 'solid');
  const texts = (await all.allTextContents()).map((text) => text.trim().replace(/\s+/g, ' '));
  const expected = [`${texts[1]} tabindex`, `${texts[2]} tabindex`];
  expect((await changes.jsonValue()).sort()).toEqual(expected.sort());
});

test('a click on an entry that is partly outside the list does not move it', async ({ page }) => {
  await row(page, 'Fire').click();
  const list = page.locator('.list');
  const { y } = (await list.boundingBox())!;
  const third = inGroup(page, 'Fire').nth(2);
  const box = (await third.boundingBox())!;
  const cut = Math.round(box.y + box.height / 2 - y);
  await list.evaluate((element, by) => (element.scrollTop = by), cut);
  expect(await top(page)).toBe(cut);
  await page.mouse.click(box.x + 20, y + box.height / 4); // on the half that shows
  await expect(third).toHaveAttribute('aria-pressed', 'true');
  await expect(third).toBeFocused();
  expect(await top(page)).toBe(cut);
});
