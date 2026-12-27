import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page, type TestInfo } from '@playwright/test';

const CLASSES = [
  'Warrior',
  'Paladin',
  'Hunter',
  'Rogue',
  'Priest',
  'Shaman',
  'Mage',
  'Warlock',
  'Druid',
];

const heading = (page: Page) => page.getByRole('heading', { level: 2 });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** What holds on every screen. */
async function check(page: Page, testInfo: TestInfo, picture: string) {
  const notice = page.getByRole('contentinfo');
  await expect(notice).toContainText('not associated with or endorsed by Blizzard');
  await expect(notice).toBeInViewport({ ratio: 1 });
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({ path: testInfo.outputPath(`${picture}.png`) });
}

const WAYS: [name: string, press: (control: Locator) => Promise<void>, ring: string][] = [
  ['a click', (control) => control.click(), 'none'],
  ...['Enter', 'Space'].map((key): (typeof WAYS)[number] => [
    key,
    async (control) => {
      await control.focus(); // WebKit on macOS doesn't tab to buttons
      await control.press(key);
    },
    'solid',
  ]),
];

for (const [name, press, ring] of WAYS) {
  test(`chooses and changes the class by ${name}`, async ({ page }, testInfo) => {
    /** Presses a button and waits for the screen that it leads to. */
    const go = async (control: string, title: string) => {
      await press(button(page, control));
      await expect(heading(page)).toHaveText(title);
      await expect(heading(page)).toBeFocused();
      await expect(heading(page)).toHaveCSS('outline-style', ring);
      // --color-focus
      if (ring === 'solid')
        await expect(heading(page)).toHaveCSS('outline-color', 'rgb(143, 211, 255)');
    };

    await page.goto('./');
    await expect(heading(page)).toHaveText('Choose your class');
    await expect(page.getByRole('list').getByRole('button')).toHaveText(CLASSES);
    await expect(page.locator(':focus')).toHaveCount(0);
    await check(page, testInfo, 'first-visit');

    await go('Mage', 'Mage');
    await expect(page.getByRole('list')).toHaveCount(0);
    await check(page, testInfo, 'editor');

    await go('Change class', 'Choose your class');
    const pressed = page.getByRole('button', { pressed: true });
    await expect(pressed).toHaveText(['Mage']);
    expect(await pressed.evaluate((row) => getComputedStyle(row, '::after').content)).toContain(
      '✓',
    );
    await check(page, testInfo, 'changing');

    await go('Cancel', 'Mage');
    await go('Change class', 'Choose your class');
    await go('Mage', 'Mage');
    await go('Change class', 'Choose your class');
    await go('Druid', 'Druid');
  });
}

test('Tab goes through the classes in order', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', "WebKit on macOS doesn't tab to buttons");
  await page.goto('./');
  for (const name of CLASSES) {
    await page.keyboard.press('Tab');
    await expect(button(page, name)).toBeFocused();
  }
});

test('no screen scrolls sideways at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./');
  for (const next of ['Mage', 'Change class', undefined]) {
    await expect(heading(page)).toBeVisible();
    const { scrollWidth, clientWidth } = await page.evaluate(() => {
      const { scrollWidth, clientWidth } = document.documentElement;
      return { scrollWidth, clientWidth };
    });
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    if (next) await button(page, next).click();
  }
});

test('choosing a class stores nothing and loads only own files', async ({
  page,
  context,
  baseURL,
}) => {
  const foreign: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(baseURL ?? '') && !url.startsWith('data:')) foreign.push(url);
  });
  await page.goto('./');
  await button(page, 'Mage').click();
  await expect(heading(page)).toHaveText('Mage');
  await page.waitForLoadState('networkidle');
  const stored = await page.evaluate(async () => ({
    local: Object.keys(localStorage),
    session: Object.keys(sessionStorage),
    databases: (await indexedDB.databases()).map((database) => database.name),
    caches: await caches.keys(),
  }));
  expect(stored).toEqual({ local: [], session: [], databases: [], caches: [] });
  expect(await context.cookies()).toEqual([]);
  expect(foreign).toEqual([]);
});
