import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { watchForProblems } from './checks.ts';

const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();

/** The names of the scripts that the page asks for, without their hash. */
function watchScripts(page: Page): string[] {
  const scripts: string[] = [];
  page.on('request', (request) => {
    const name = /([^/]+)-[^/]{8}\.js$/.exec(request.url())?.[1];
    if (name) scripts.push(name);
  });
  return scripts;
}

test('the editor loads the names once, and the class page none', async ({ page, baseURL }) => {
  const problems = watchForProblems(page, baseURL);
  const scripts = watchScripts(page);
  await page.goto('./');
  await page.waitForLoadState('networkidle');
  expect(scripts).toEqual(['index']);

  await press(page, 'Mage');
  await expect.poll(() => scripts.length).toBe(16);
  await page.waitForLoadState('networkidle');
  expect(new Set(scripts).size).toBe(16);
  expect(scripts).not.toContain('menu');

  await press(page, 'Change class');
  await press(page, 'Druid');
  await expect(page.getByRole('toolbar', { name: 'Keyboard' })).toBeVisible();
  await page.waitForTimeout(300); // for a request that shouldn't come
  expect(scripts).toHaveLength(16);
  expect(problems).toEqual([]);
});

test("another class's entry keeps its name", async ({ page }) => {
  const entry = page.getByRole('listitem').getByRole('button', { name: 'Eureka!', exact: true });
  await page.goto('./');
  await press(page, 'Mage');
  await page.getByRole('searchbox').fill('eureka');
  await press(page, 'Q');
  await entry.click();
  await expect(page.getByRole('button', { name: 'Q, Eureka!', exact: true })).toBeVisible();
  await press(page, 'Change class');
  await press(page, 'Druid');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Druid');
  await page.getByRole('searchbox').fill('eureka');
  await expect(page.getByRole('button', { name: 'Q, Eureka!', exact: true })).toBeVisible();
  await expect(entry).toHaveCount(0); // the Druid has none
});

test('the keyboard works when a file fails to load', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/druid-*.js', (route) => route.abort());
  await page.goto('./');
  const failed = page.waitForEvent('requestfailed');
  await press(page, 'Mage');
  await failed;
  await expect(page.getByRole('alert')).toContainText('could not be loaded');
  await press(page, 'Q');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('button', { name: 'W', exact: true })).toBeFocused();
  await page.waitForTimeout(300); // for an error that shouldn't come
  expect(errors).toEqual([]);
});

test('loading can be tried again', async ({ page }) => {
  let broken = true;
  await page.route('**/druid-*.js', (route) => (broken ? route.abort() : route.continue()));
  // Not `waitForResponse`: in Firefox none comes for a failed file.
  const druidFile = () => page.waitForRequest('**/druid-*.js');
  const message = page.getByRole('alert');
  const groups = page.getByRole('heading', { level: 4 });
  await page.goto('./');
  await press(page, 'Mage');
  await expect(message).toBeVisible();
  await expect(page.getByText('Not loaded')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await press(page, 'Change class');
  await expect(message).toHaveCount(0);
  let again = druidFile();
  await press(page, 'Cancel');
  await again;
  await expect(message).toBeVisible();

  again = druidFile();
  await press(page, 'Try again');
  await expect(page.getByRole('heading', { level: 2 })).toBeFocused();
  await again;
  await expect(message).toBeVisible();

  broken = false;
  again = druidFile();
  await press(page, 'Try again');
  expect((await (await again).response())?.ok()).toBe(true);
  await expect(groups).toHaveText(['Arcane', 'Fire', 'Frost', 'General']);
  await expect(message).toHaveCount(0);
});

test('a load that fails late shows no message beside the menu', async ({ page, browserName }) => {
  test.skip(browserName !== 'webkit', 'the others share the request, so both loads fail');
  let failFirst: (() => Promise<void>) | undefined;
  await page.route('**/druid-*.js', (route) => {
    if (failFirst) return route.continue();
    failFirst = () => route.abort();
  });
  await page.goto('./');
  await press(page, 'Mage');
  await expect.poll(() => failFirst).toBeDefined();
  await press(page, 'Change class');
  await press(page, 'Cancel');
  await expect(page.getByRole('heading', { level: 4 })).toHaveCount(4);
  const failed = page.waitForEvent('requestfailed');
  await failFirst!();
  await failed;
  await page.waitForTimeout(300); // for a message that shouldn't come
  await expect(page.getByRole('alert')).toHaveCount(0);
});
