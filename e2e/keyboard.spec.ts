import { devices, expect, test, type Locator, type Page } from '@playwright/test';
import { watchChanges } from './checks.ts';

/** Every key in the order of the page, as "name:label", or one word for both. */
const KEYS = [
  'Esc|F1|F2|F3|F4|F5|F6|F7|F8|F9|F10|F11|F12|Print Screen:Print|Scroll Lock|Pause',
  'Grave:`|1|2|3|4|5|6|7|8|9|0|Minus:-|Equals:=|Backspace|Insert|Home|Page Up',
  'Num Lock|Num Pad Divide:/|Num Pad Multiply:*|Num Pad Minus:-',
  'Tab|Q|W|E|R|T|Y|U|I|O|P|Left Bracket:[|Right Bracket:]|Backslash:\\|Delete|End|Page Down',
  'Num Pad 7:7|Num Pad 8:8|Num Pad 9:9|Num Pad Plus:+',
  "Caps Lock|A|S|D|F|G|H|J|K|L|Semicolon:;|Apostrophe:'|Enter|Num Pad 4:4|Num Pad 5:5|Num Pad 6:6",
  'Left Shift:Shift|Z|X|C|V|B|N|M|Comma:,|Period:.|Slash:/|Right Shift:Shift|Up Arrow:↑',
  'Num Pad 1:1|Num Pad 2:2|Num Pad 3:3|Num Pad Enter:Enter',
  'Left Ctrl:Ctrl|Left Win:Win|Left Alt:Alt|Spacebar|Right Alt:Alt|Right Win:Win|Menu',
  'Right Ctrl:Ctrl|Left Arrow:←|Down Arrow:↓|Right Arrow:→|Num Pad 0:0|Num Pad Period:.',
].flatMap((row) => row.split('|').map((key) => key.split(':')));

/** What the page adds to the names of keys that Windows uses by themselves. */
const NOTES: Partial<Record<string, string>> = {
  'Print Screen': ', Windows: takes a screenshot',
  'Left Win': ', Windows: opens the Start menu',
  'Right Win': ', Windows: opens the Start menu',
};

const keyboard = (page: Page) => page.getByRole('toolbar', { name: 'Keyboard', exact: true });
const key = (page: Page, name: string) => keyboard(page).getByRole('button', { name, exact: true });

/** The space around a key that the keyboard doesn't cut off, on its narrowest side. */
const room = (page: Page, name: string) =>
  key(page, name).evaluate((button) => {
    const inner = button.getBoundingClientRect();
    const outer = button.closest('[role=toolbar]')!.getBoundingClientRect();
    return Math.min(
      inner.left - outer.left,
      inner.top - outer.top,
      outer.right - inner.right,
      outer.bottom - inner.bottom,
    );
  });
/** How far the focus ring reaches beyond a key: three times `--size-ring`. */
const RING = 6;

test.use({ userAgent: devices['Desktop Chrome'].userAgent }); // the names on Windows

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Mage', exact: true }).click();
});

test('draws all 104 keys with their names and labels', async ({ page }) => {
  const buttons = keyboard(page).getByRole('button');
  await expect(buttons).toHaveCount(104);
  await expect(buttons).toHaveText(KEYS.map(([name, label = name]) => label!));
  for (const [index, [name]] of KEYS.entries())
    await expect(buttons.nth(index)).toHaveAccessibleName(name! + (NOTES[name!] ?? ''));
});

test('has its size, and every key its place', async ({ page }) => {
  const board = keyboard(page).locator('> div');
  const origin = (await board.boundingBox())!;
  /** Rounded: in Firefox, a size is a hair off when the board isn't at a whole pixel. */
  const place = async (element: Locator) => {
    const { x, y, width, height } = (await element.boundingBox())!;
    return [x - origin.x, y - origin.y, width, height].map((length) => +length.toFixed(2));
  };
  expect(await place(board)).toEqual([0, 0, 990, 286]);
  for (const [name, ...expected] of [
    ['Esc', 0, 0, 40, 40],
    ['Q', 66, 110, 40, 40],
    ['Spacebar', 165, 242, 271, 40],
    ['Num Pad Plus', 946, 110, 40, 84],
  ] as const)
    expect(await place(key(page, name)), name).toEqual(expected);
  const hidden = await keyboard(page).evaluate((element) => [
    element.scrollWidth - element.clientWidth,
    element.scrollHeight - element.clientHeight,
  ]);
  expect(hidden).toEqual([0, 0]);
  await expect(page.getByRole('contentinfo')).toBeInViewport({ ratio: 1 });
});

test('arrow keys move the focus, and only they show the ring', async ({ page }) => {
  await key(page, 'Q').click();
  await expect(key(page, 'Q')).toBeFocused();
  await expect(key(page, 'Q')).toHaveCSS('outline-style', 'none');
  for (const modifier of ['Shift', 'Control', 'Alt', 'Meta']) {
    await page.keyboard.press(`${modifier}+ArrowRight`);
    await expect(key(page, 'Q'), modifier).toBeFocused();
  }

  /** Presses an arrow key and checks that the ring is there, and not cut off. */
  const move = async (arrow: string, name: string) => {
    await page.keyboard.press(`Arrow${arrow}`);
    await expect(key(page, name)).toBeFocused();
    await expect(key(page, name)).toHaveCSS('outline-style', 'solid');
    expect(await room(page, name)).toBeGreaterThanOrEqual(RING);
  };
  await move('Right', 'W');
  await move('Down', 'S');
  await move('Left', 'A');
  await move('Up', 'Q');
  await move('Up', '1');
  await move('Up', 'Esc');
  await move('Up', 'Esc');
  await key(page, 'Num Pad 3').click();
  await move('Right', 'Num Pad Enter');
});

test('a click between two keys leaves the focus where it was', async ({ page }) => {
  for (const [from, to] of [
    ['Q', 'W'],
    ['Right Ctrl', 'Left Arrow'],
  ] as const) {
    await key(page, from).focus(); // a click would select it
    const { x, y, width, height } = (await key(page, from).boundingBox())!;
    await page.mouse.click(x + width + 2, y + height / 2);
    await expect(key(page, from)).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(key(page, to)).toBeFocused();
  }
  await expect(keyboard(page).locator('[aria-pressed="true"]')).toHaveCount(0);
  await key(page, 'S').click();
  await expect(key(page, 'S')).toBeFocused();
});

test('an arrow key at the edge does not scroll the page', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 300 });
  await key(page, 'Esc').click();
  await page.evaluate(() => window.scrollTo(0, 100));
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(300); // for a scroll that shouldn't come
  expect(await page.evaluate(() => window.scrollY)).toBe(100);
  await expect(key(page, 'Esc')).toBeFocused();
});

for (const width of [1280, 320]) {
  test(`is one Tab stop at ${width} px`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', "WebKit on macOS doesn't tab to buttons");
    await page.setViewportSize({ width, height: 720 });
    const before = page.getByRole('button', { name: 'Reset' });
    await before.focus();
    await page.keyboard.press('Tab');
    await expect(key(page, 'Esc')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(key(page, 'F1')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(before).toBeFocused();
    // At 320 px, this cuts off half of F1.
    await keyboard(page).evaluate((element) => (element.scrollLeft = 116));
    await page.keyboard.press('Tab');
    await expect(key(page, 'F1')).toBeFocused();
    expect(await room(page, 'F1')).toBeGreaterThanOrEqual(RING);
    await page.keyboard.press('Tab');
    await expect(key(page, 'F1')).not.toBeFocused();
    await expect(keyboard(page).locator(':focus')).toHaveCount(0);
  });
}

test('a move changes two keys, and pressing a key only that key and the message', async ({
  page,
}) => {
  await key(page, 'Q').click();
  await key(page, 'Q').press('Enter'); // not selected any more
  // The abilities have loaded, or filling the menu would count as a change.
  await expect(page.locator('h4').first()).toBeAttached();
  const changes = await watchChanges(page);
  await page.keyboard.press('ArrowRight');
  await expect(key(page, 'W')).toBeFocused();
  expect(await changes.jsonValue()).toEqual(['Q tabindex', 'W tabindex']);

  for (const [count, press] of [
    () => page.keyboard.press('Enter'),
    () => page.keyboard.press('Space'),
    () => key(page, 'W').click(),
    () => page.keyboard.press('Enter'),
  ].entries()) {
    await press();
    await expect(key(page, 'W')).toBeFocused();
    await expect(key(page, 'W')).toHaveAttribute('aria-pressed', String(count % 2 === 0));
    expect((await changes.jsonValue()).slice(2 + 2 * count).sort()).toEqual([
      'W aria-pressed',
      'status characterData',
    ]);
  }
  await expect(keyboard(page).locator('[aria-pressed="false"]')).toHaveCount(104);
});

test('at 320 px a click on a key that is partly in view does not scroll', async ({ page }) => {
  // High enough for the keyboard: after a scroll, WebKit's own scrollbar would take the click.
  await page.setViewportSize({ width: 320, height: 950 });
  const left = () => keyboard(page).evaluate((element) => element.scrollLeft);
  expect(await left()).toBe(0);
  expect(await room(page, 'F5')).toBeLessThan(0);
  const { x, y } = (await key(page, 'F5').boundingBox())!;
  await page.mouse.click(x + 5, y + 20); // not click(), which scrolls first
  await expect(key(page, 'F5')).toBeFocused();
  expect(await left()).toBe(0);
});

test('at 320 px a key that gets the focus by arrow scrolls into view', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await key(page, 'F4').click();
  await expect(key(page, 'F8')).not.toBeInViewport();
  for (const name of ['F5', 'F6', 'F7', 'F8']) {
    await page.keyboard.press('ArrowRight');
    await expect(key(page, name)).toBeFocused();
    expect(await room(page, name)).toBeGreaterThanOrEqual(RING);
  }
  // The widest key only just fits, with its ring.
  for (const [from, arrow] of [
    ['Left Alt', 'ArrowRight'],
    ['Right Alt', 'ArrowLeft'],
  ] as const) {
    await key(page, from).click();
    await page.keyboard.press(arrow);
    await expect(key(page, 'Spacebar')).toBeFocused();
    expect(await room(page, 'Spacebar'), `from ${from}`).toBeGreaterThanOrEqual(RING);
  }
});
