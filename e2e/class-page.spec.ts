import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page, type TestInfo } from '@playwright/test';
import { colour, expectNothingStored, watchForProblems } from './checks.ts';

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

test('a double click on "Change class" only opens the choice', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 720 }); // where the two used to overlap
  await page.goto('./');
  await button(page, 'Mage').click();
  await button(page, 'Change class').dblclick();
  await expect(heading(page)).toHaveText('Choose your class');
});

test('Tab goes through the classes in order', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', "WebKit on macOS doesn't tab to buttons");
  await page.goto('./');
  for (const name of CLASSES) {
    await page.keyboard.press('Tab');
    await expect(button(page, name)).toBeFocused();
  }
});

test("each name has its class's colour", async ({ page }) => {
  await page.goto('./');
  await button(page, 'Mage').click();
  await button(page, 'Change class').press('Enter'); // from here on, focus is shown
  await page.mouse.move(0, 0);
  for (const name of CLASSES) {
    const row = button(page, name);
    const has = async (state: string, face: string) => {
      const expected = await colour(page, `class-${name.toLowerCase()}`);
      await expect(row, `${name}, ${state}`).toHaveCSS('color', expected);
      await expect(row, `${name}, ${state}`).toHaveCSS(
        'background-color',
        await colour(page, face),
      );
    };
    const face = name === 'Mage' ? 'raised' : 'panel';
    await has('at rest', face);
    await row.focus();
    await expect(page.locator(':focus-visible')).toHaveText(name);
    await has('focused', face);
    await row.hover();
    await has('hovered', 'raised');
    await page.mouse.move(0, 0);
  }
  await expect(page.getByRole('button', { pressed: true })).toHaveText(['Mage']);
});

test('forced colours replace the class colours', async ({ page, browserName }) => {
  test.skip(
    browserName === 'webkit',
    'WebKit probably only matches the media query, and replaces nothing',
  );
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('./');
  await button(page, 'Mage').click();
  await button(page, 'Change class').click();
  const rows = page.getByRole('list').getByRole('button');
  await expect(rows).toHaveText(CLASSES);
  const colours = await rows.evaluateAll((all) => all.map((row) => getComputedStyle(row).color));
  expect(new Set(colours).size, colours.join()).toBe(1);
  const pressed = page.getByRole('button', { pressed: true });
  await expect(pressed).toHaveText(['Mage']);
  expect(await pressed.evaluate((row) => getComputedStyle(row, '::after').content)).toContain('✓');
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

test('choosing a class stores nothing and loads only own files, without errors', async ({
  page,
  baseURL,
}) => {
  const problems = watchForProblems(page, baseURL);
  await page.goto('./');
  await button(page, 'Mage').click();
  await expect(heading(page)).toHaveText('Mage');
  await page.waitForLoadState('networkidle');
  await expectNothingStored(page);
  expect(problems).toEqual([]);
});
