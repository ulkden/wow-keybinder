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

test('the keyboard works when a file fails to load', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/druid-*.js', (route) => route.abort());
  await page.goto('./');
  const failed = page.waitForEvent('requestfailed');
  await press(page, 'Mage');
  await failed;
  await press(page, 'Q');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('button', { name: 'W', exact: true })).toBeFocused();
  await page.waitForTimeout(300); // for an error that shouldn't come
  expect(errors).toEqual([]);
});
