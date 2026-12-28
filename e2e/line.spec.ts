import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** A key or a mouse button, whatever is on it */
const key = (page: Page, name: string) =>
  page.getByRole('toolbar').getByRole('button', { name: new RegExp(`^${name}(,|$)`) });
const line = (page: Page) => page.locator('p.line');

/** Without the mouse, which stays where it is */
async function put(page: Page, name: string, row: string) {
  await key(page, name).press('Enter');
  await page.getByRole('listitem').getByRole('button', { name: row, exact: true }).press('Enter');
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await button(page, 'Mage').press('Enter');
  await button(page, 'Fire').press('Enter');
});

test('the line forgets a mouse button that goes away under the pointer', async ({ page }) => {
  await put(page, 'M5', 'Fireball Rank 12');
  await key(page, 'M5').hover();
  await page.mouse.move(0, 0);
  await key(page, 'M5').hover(); // the first move only sets the position
  await expect(line(page)).toHaveText('M5, Fireball (Rank 12)');

  await button(page, 'Remove a mouse button').press('Enter');
  await expect(key(page, 'M5')).toHaveCount(0);
  await expect(line(page)).toHaveText('');
  await page.mouse.move(0, 0);
  await button(page, 'Add a mouse button').press('Enter');
  await expect(key(page, 'M5')).toBeVisible();
  await expect(line(page)).toHaveText('');
  await key(page, 'M5').hover();
  await expect(line(page)).toHaveText('M5, Fireball (Rank 12)');
});
