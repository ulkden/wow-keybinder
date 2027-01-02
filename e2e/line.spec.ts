import { expect, test, type Locator, type Page } from '@playwright/test';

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

const FIREBALL = 'Fireball Rank 12';
/** From the middle of D, a scroll can leave the mouse between two keys. */
const ON_D = { x: 4, y: 20 };
const PAGE_UP = 'Page Up, Fireball (Rank 12)';

/** The middle of an element on the screen */
async function middle(element: Locator) {
  const { x, y, width, height } = (await element.boundingBox())!;
  return [x + width / 2, y + height / 2] as const;
}

/**
 * Scrolls the keyboard with the arrow keys until another key is under the mouse, which rests. The
 * line names the focused key all the same.
 */
async function scrollUnderMouse(page: Page) {
  const left = () =>
    page
      .getByRole('toolbar')
      .first()
      .evaluate((element) => element.scrollLeft);
  const underMouse = page.locator('.slot:hover');
  await expect(underMouse).toHaveCount(1);
  const name = (await underMouse.getAttribute('aria-label'))!;
  await put(page, 'Page Up', FIREBALL);
  await key(page, 'Esc').focus();
  const before = await left();
  await key(page, 'Backspace').focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await expect(key(page, 'Page Up')).toBeFocused();
  expect(await left()).toBeGreaterThan(before);
  await page.waitForTimeout(300); // for a `pointermove` that nobody made
  await expect(underMouse).toHaveCount(1);
  await expect(underMouse).not.toHaveAttribute('aria-label', name);
  await expect(line(page)).toHaveText(PAGE_UP);
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await button(page, 'Mage').press('Enter');
  await button(page, 'Fire').press('Enter');
});

test('the line follows the pointer or the focus, whichever came last', async ({ page }) => {
  for (const name of ['W', 'E', 'R']) await put(page, name, FIREBALL);
  const height = async () => (await page.getByRole('main').boundingBox())!.height;
  const before = await height();
  const says = async (text: string) => {
    await expect(line(page)).toHaveText(text);
    expect(await height(), text).toBe(before);
  };
  await page.mouse.move(0, 0); // the first move only sets the position
  await key(page, 'E').focus();
  await says('E, Fireball (Rank 12)');
  await key(page, 'W').hover();
  await says('W, Fireball (Rank 12)');
  await key(page, 'T').hover();
  await says('');
  await page.mouse.move(0, 0);
  await says('E, Fireball (Rank 12)');
  await key(page, 'E').hover();
  await page.keyboard.press('ArrowRight');
  await says('R, Fireball (Rank 12)');
});

test('a finger that swipes across the keyboard does not change the line', async ({ page }) => {
  await put(page, 'W', FIREBALL);
  await page.mouse.move(0, 0); // the first move only sets the position
  await key(page, 'W').hover();
  for (const type of ['pointermove', 'pointerleave'])
    await key(page, 'E').dispatchEvent(type, { pointerType: 'touch', clientX: 9, bubbles: true });
  await expect(line(page)).toHaveText('W, Fireball (Rank 12)');
});

test('a key that scrolls under a resting mouse does not take the line', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 1000 }); // so that the page doesn't scroll
  await page.mouse.move(0, 0);
  await key(page, 'D').hover({ position: ON_D });
  await scrollUnderMouse(page);
  await page.mouse.move(...(await middle(page.locator('.slot:hover'))));
  await expect(line(page)).toHaveText('');
});

test('nor does one under a mouse that rests since the click on a class', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 1000 });
  await page.goto('./');
  // Left Shift appears there. The browsers scroll by 47 or 238 px, and a key follows each time.
  await button(page, 'Mage').click({ position: { x: 110, y: 8 } });
  await button(page, 'Fire').press('Enter');
  await scrollUnderMouse(page);
  await page.mouse.move(...(await middle(page.locator('.slot:hover'))));
  await expect(line(page)).toHaveText('');
});

test('nor does one under a mouse that rests since before the page ran', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 640, height: 1000 });
  const { x, y } = (await key(page, 'D').boundingBox())!;
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/index-*.js', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('./', { waitUntil: 'commit' });
  await page.locator('#app').waitFor({ state: 'attached' }); // or Chromium loses the move
  await page.mouse.move(x + ON_D.x, y + ON_D.y);
  release();
  await button(page, 'Mage').press('Enter');
  await button(page, 'Fire').press('Enter');
  await scrollUnderMouse(page);
  const [toX, toY] = await middle(page.locator('.slot:hover'));
  await page.mouse.move(toX, toY); // the first move only sets the position
  // In WebKit, the `pointermove` that it sends after a scroll has already set it.
  if (browserName !== 'webkit') await expect(line(page)).toHaveText(PAGE_UP);
  await page.mouse.move(toX + 2, toY);
  await expect(line(page)).toHaveText('');
});

test('the line forgets a mouse button that goes away under the pointer', async ({ page }) => {
  await put(page, 'M5', FIREBALL);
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
