import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('loads only its own files, without errors', async ({ page, baseURL }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('response', (response) => {
    if (!response.ok()) problems.push(`${response.status()} ${response.url()}`);
  });
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(baseURL ?? '') && !url.startsWith('data:')) problems.push(url);
  });

  await page.goto('./', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('WoW Keybinder');
  await expect(page.getByText('not associated with or endorsed by Blizzard')).toBeVisible();
  expect(problems).toEqual([]);
});

test('stores nothing in the browser', async ({ page, context }) => {
  await page.goto('./', { waitUntil: 'networkidle' });
  const stored = await page.evaluate(async () => ({
    local: Object.keys(localStorage),
    session: Object.keys(sessionStorage),
    databases: (await indexedDB.databases()).map((database) => database.name),
    caches: await caches.keys(),
  }));
  expect(stored).toEqual({ local: [], session: [], databases: [], caches: [] });
  expect(await context.cookies()).toEqual([]);
});

test('the content security policy blocks injected code', async ({ page }) => {
  await page.goto('./');
  const blocked = await page.evaluate(
    () =>
      new Promise<string>((resolve) => {
        document.addEventListener('securitypolicyviolation', (event) =>
          resolve(event.effectiveDirective),
        );
        const script = document.createElement('script');
        script.textContent = 'document.title = "injected"';
        document.head.append(script);
        setTimeout(() => resolve('nothing was blocked'), 2000);
      }),
  );
  expect(blocked).toMatch(/^script-src/);
  await expect(page).toHaveTitle('WoW Keybinder');
});

test('has no accessibility problems that axe can find', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('shows the colours of the theme', async ({ page }) => {
  await page.goto('./');
  // --color-page and --color-text-accent. Without the token file, axe would still pass.
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(20, 17, 12)');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('color', 'rgb(255, 209, 0)');
});
