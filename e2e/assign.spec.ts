import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { watchChanges } from './checks.ts';

const START = 'Choose a key, then what goes on it, or the other way round.';
const LONG = 'EZ and SAF Field Transporter: Mt. Hyjal';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const menu = (page: Page) => page.getByRole('region', { name: 'Abilities, items and functions' });
const entry = (page: Page, name: string) =>
  menu(page).getByRole('listitem').getByRole('button', { name, exact: true });
const message = (page: Page) => page.locator('.bar').getByRole('status');
const undo = (page: Page) => button(page, 'Undo');
const heading = (page: Page) => page.getByRole('heading', { level: 2 });

/** What is selected, on the keyboard, in the mouse row and in the menu. */
const selected = (page: Page) =>
  page.locator(':is([role=toolbar], li) [aria-pressed="true"]').evaluateAll((all) =>
    all.map((one) => {
      const hasTick = getComputedStyle(one, '::after').content.includes('✓');
      const name = one.ariaLabel ?? one.textContent.trim().replace(/\s+/g, ' ');
      return hasTick ? name : `${name}, without its tick`;
    }),
  );

const search = (page: Page, query: string) => menu(page).getByRole('searchbox').fill(query);

async function find(page: Page, query: string, name: string) {
  await search(page, query);
  await entry(page, name).click();
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await button(page, 'Mage').click();
  await button(page, 'Fire').click();
  await expect(entry(page, 'Fireball Rank 12')).toBeVisible();
});

const WAYS: [name: string, press: (control: Locator) => Promise<void>][] = [
  ['a click', (control) => control.click()],
  ...['Enter', 'Space'].map((key): (typeof WAYS)[number] => [
    key,
    async (control) => {
      const element = (await control.elementHandle())!; // its name may change
      await element.focus(); // WebKit on macOS doesn't tab to buttons
      await element.press(key);
      expect(await element.evaluate((one) => one === document.activeElement)).toBe(true);
    },
  ]),
];

for (const [name, press] of WAYS) {
  test(`key first and entry first give the same by ${name}`, async ({ page }) => {
    const fireball = entry(page, 'Fireball Rank 12');
    for (const [first, second] of [
      ['Q', 'W'],
      ['M4', 'M5'],
    ] as const) {
      await press(button(page, first));
      expect(await selected(page)).toEqual([first]);
      await press(fireball);
      expect(await selected(page)).toEqual([]);

      await press(fireball);
      expect(await selected(page)).toEqual(['Fireball Rank 12']);
      await press(button(page, second));
      expect(await selected(page)).toEqual([]);

      for (const key of [first, second]) {
        const assigned = button(page, `${key}, Fireball (Rank 12)`).locator('.assigned');
        await expect(assigned).toHaveAttribute('data-short', 'Fir');
        await expect(assigned).toHaveAttribute('data-rank', '12');
      }
    }
    await press(undo(page));
    await expect(button(page, 'M5')).toBeVisible();
  });
}

test('at most one thing is selected, and the message says what happens', async ({ page }) => {
  const expectState = async (names: string[], text: string) => {
    expect(await selected(page)).toEqual(names);
    await expect(message(page)).toHaveText(text);
  };
  await expectState([], START);
  await button(page, 'Q').click();
  await expectState(['Q'], 'Q is selected. Choose what goes on it.');
  await button(page, 'M4').click();
  await expectState(['M4'], 'M4 is selected. Choose what goes on it.');
  await button(page, 'M4').click();
  await expectState([], START);
  await entry(page, 'Fireball Rank 12').click();
  await expectState(['Fireball Rank 12'], 'Fireball (Rank 12) is selected. Choose a key.');
  await entry(page, 'Scorch Rank 7').click();
  await expectState(['Scorch Rank 7'], 'Scorch (Rank 7) is selected. Choose a key.');
  await entry(page, 'Scorch Rank 7').click();
  await expectState([], START);

  await button(page, 'M5').click();
  await button(page, 'Remove a mouse button').click();
  await expectState([], START);
  await button(page, 'Add a mouse button').click();
  await expectState(['M5'], 'M5 is selected. Choose what goes on it.');
  await undo(page).click();
  await expectState([], 'Undone. Steps left: 2.');
});

test('a selected key follows the modifiers', async ({ page }) => {
  const line = page.locator('p.line');
  await button(page, 'Q').click();
  await button(page, 'Shift').click();
  await expect(message(page)).toHaveText('Shift+Q is selected. Choose what goes on it.');
  await entry(page, 'Fireball Rank 12').click();
  await expect(message(page)).toHaveText('Fireball (Rank 12) is on Shift+Q.');
  await button(page, 'Shift+Q, Fireball (Rank 12)').focus();
  await expect(line).toHaveText('Shift+Q, Fireball (Rank 12)');
  const toggle = () => button(page, 'Shift').evaluate((one) => (one as HTMLElement).click());
  await toggle(); // leaves the focus alone
  await expect(button(page, 'Q')).toBeFocused();
  await expect(line).toHaveText('');
  await toggle();
  await expect(line).toHaveText('Shift+Q, Fireball (Rank 12)');
});

test('every kind of entry can be assigned, and replaces what was there', async ({ page }) => {
  let on = 'Ctrl+Up Arrow';
  await button(page, 'Ctrl').click();
  for (const [query, name, assigned = name] of [
    ['fireball 4', 'Fireball Rank 4', 'Fireball (Rank 4)'],
    ['hyjal', LONG],
    ['action button 1', 'Action Button 1'],
    ['skull', 'Skull'],
  ] as const) {
    await button(page, `${on}, macOS: opens Mission Control`).click();
    await find(page, query, name);
    on = `Ctrl+Up Arrow, ${assigned}`;
    await expect(button(page, `${on}, macOS: opens Mission Control`)).toBeVisible();
  }
});

test('Food and Water go on a key as macros, by click and from the search', async ({ page }) => {
  const isOn = async (key: string, name: string) => {
    await expect(message(page)).toHaveText(`macro ${name} is on ${key}.`);
    await expect(button(page, `${key}, macro ${name}`)).toBeVisible();
    expect(await selected(page)).toEqual([]);
  };
  await button(page, 'Consumables').click();
  await button(page, 'Health Restoration').click();
  await button(page, 'Power Restoration').click();
  for (const [group, name] of [
    ['Health Restoration', 'Food'],
    ['Power Restoration', 'Water'],
  ] as const) {
    const list = menu(page).locator('h4', { hasText: group }).locator('+ ul');
    await expect(list.getByRole('button').first()).toHaveText(name);
  }

  await button(page, 'Q').click();
  await entry(page, 'Food').click();
  await isOn('Q', 'Food');
  await entry(page, 'Water').click();
  await expect(message(page)).toHaveText('macro Water is selected. Choose a key.');
  expect(await selected(page)).toEqual(['Water']);
  await button(page, 'W').click();
  await isOn('W', 'Water');

  for (const [key, query, name] of [
    ['E', 'food', 'Food'],
    ['R', 'water', 'Water'],
    ['T', 'drink', 'Water'],
  ] as const) {
    await button(page, key).click();
    await search(page, query);
    await expect(menu(page).getByRole('listitem').first()).toHaveText(name);
    await menu(page).getByRole('searchbox').press('Enter');
    await isOn(key, name);
  }
  await expect(page.locator('.assigned')).toHaveCount(5);
  for (const left of [5, 4, 3, 2, 1]) {
    await undo(page).click();
    await expect(message(page)).toHaveText(`Undone. Steps left: ${left}.`);
    await expect(page.locator('.assigned')).toHaveCount(left - 1);
  }
});

test('an entry stays selected while its row is not shown', async ({ page }) => {
  const isSelected = async (name: string, rows: string[]) => {
    await expect(message(page)).toHaveText(`${name} is selected. Choose a key.`);
    expect(await selected(page)).toEqual(rows);
  };
  await entry(page, 'Fireball Rank 12').click();
  await button(page, 'Fire').click();
  await isSelected('Fireball (Rank 12)', []);
  await button(page, 'Fire').click();
  await isSelected('Fireball (Rank 12)', ['Fireball Rank 12']);
  await search(page, 'blink');
  await isSelected('Fireball (Rank 12)', []);
  await button(page, 'Q').click();
  await expect(button(page, 'Q, Fireball (Rank 12)')).toBeVisible();

  await search(page, '');
  await button(page, 'Show lower ranks').click();
  await entry(page, 'Fireball Rank 11').click();
  await button(page, 'Show lower ranks').click();
  await isSelected('Fireball (Rank 11)', []);
  await button(page, 'Change class').click();
  await button(page, 'Cancel').click();
  await expect(message(page)).toHaveText(START);
  await button(page, 'W').click();
  expect(await selected(page)).toEqual(['W']);
});

test('undo takes back one edit at a time, also the class', async ({ page }) => {
  await button(page, 'Q').click();
  await entry(page, 'Fireball Rank 12').click();
  await button(page, 'Q, Fireball (Rank 12)').click();
  await entry(page, 'Scorch Rank 7').click();
  await button(page, 'Add a mouse button').click();
  await button(page, 'Change class').click();
  await button(page, 'Druid').click();
  await expect(button(page, 'Q, Scorch (Rank 7)')).toBeVisible();
  await expect(button(page, 'M6')).toBeVisible();

  const step = async (left: number) => {
    await undo(page).press('Enter'); // not a click, which gives no focus in WebKit
    await expect(message(page)).toHaveText(`Undone. Steps left: ${left}.`);
  };
  await step(4);
  await expect(undo(page)).toBeFocused();
  await expect(heading(page)).toHaveText('Mage');
  await expect(menu(page).getByRole('heading', { level: 3 }).first()).toHaveText('Mage');
  await step(3);
  await expect(button(page, 'M6')).toHaveCount(0);
  await step(2);
  await expect(button(page, 'Q, Fireball (Rank 12)')).toBeVisible();
  await step(1);
  await expect(button(page, 'Q')).toBeVisible();

  await undo(page).click();
  await expect(heading(page)).toHaveText('Choose your class');
  await expect(heading(page)).toBeFocused();
  await button(page, 'Mage').click();
  await expect(page.locator('.assigned')).toHaveCount(0);
});

test('one assignment changes only its key, the message and what was selected', async ({ page }) => {
  /** Presses `last` and returns the names of what changes. Before, focus and pointer are there. */
  const changedBy = async (last: Locator) => {
    await last.focus();
    await last.hover();
    const changes = await watchChanges(page);
    await last.click();
    await expect(message(page)).toContainText(' is on Q.');
    const names = (await changes.jsonValue()).map((one) => one.replace(/ [\w-]+$/, ''));
    return [...new Set(names)].sort();
  };
  await button(page, 'Q').click(); // an empty key
  const first = await changedBy(entry(page, 'Fireball Rank 12'));
  expect(first).toEqual(['Q, Fireball (Rank 12)', 'Reset', 'status']);

  await entry(page, 'Scorch Rank 7').click();
  const second = await changedBy(button(page, 'Q, Fireball (Rank 12)'));
  // The line below the keyboard has the same text as the key's name.
  expect(second).toEqual(['Q, Scorch (Rank 7)', 'Scorch Rank 7', 'status']);
});

test('the second click of a double click does nothing', async ({ page }) => {
  await button(page, 'Change class').click();
  const { x, y, width, height } = (await button(page, 'Mage').boundingBox())!;
  await page.mouse.dblclick(x + width / 2, y + height / 2);
  await expect(heading(page)).toHaveText('Mage');
  await expect(page.getByRole('toolbar').locator(':focus')).toHaveCount(1); // it did hit a key
  expect(await selected(page)).toEqual([]);
  await expect(message(page)).toHaveText(START);

  await button(page, 'Fire').click();
  await entry(page, 'Fireball Rank 12').dblclick();
  expect(await selected(page)).toEqual(['Fireball Rank 12']);
  await entry(page, 'Fireball Rank 12').click();
  await button(page, 'Q').click();
  await entry(page, 'Fireball Rank 12').dblclick();
  await expect(button(page, 'Q, Fireball (Rank 12)')).toBeVisible();
  expect(await selected(page)).toEqual([]);
  await button(page, 'W').dblclick();
  expect(await selected(page)).toEqual(['W']);
});

test('the second click does nothing if the first one took its button away', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  /** Double-clicks `first` where `then` appears after the first click. `open` shows `first`. */
  const doubleClick = async (open: () => Promise<unknown>, first: string, then: string) => {
    await open();
    const a = (await button(page, first).boundingBox())!;
    await button(page, first).click();
    const b = (await button(page, then).boundingBox())!;
    const left = Math.max(a.x, b.x);
    const right = Math.min(a.x + a.width, b.x + b.width);
    const top = Math.max(a.y, b.y);
    const bottom = Math.min(a.y + a.height, b.y + b.height);
    expect(right - left, `${first} and ${then}, sideways`).toBeGreaterThan(2);
    expect(bottom - top, `${first} and ${then}, up and down`).toBeGreaterThan(2);
    await open();
    await page.mouse.dblclick((left + right) / 2, (top + bottom) / 2);
  };
  const count = page.getByRole('status').filter({ hasText: 'Mouse buttons' });

  // Loaded again each time: after "Change class" the list is at another height.
  await doubleClick(() => page.goto('./'), 'Warlock', 'Add a mouse button');
  await expect(heading(page)).toHaveText('Warlock');
  await expect(count).toHaveText('Mouse buttons: 5');
  await expect(message(page)).toHaveText(START);

  await doubleClick(() => button(page, 'Change class').click(), 'Cancel', 'Ctrl');
  await expect(heading(page)).toHaveText('Warlock');
  const modifiers = page.getByRole('group', { name: 'Modifiers' });
  await expect(modifiers.locator('[aria-pressed="false"]')).toHaveCount(4);

  await button(page, 'Add a mouse button').click({ clickCount: 3 }); // here every click counts
  await expect(count).toHaveText('Mouse buttons: 8');
});

test('a held Enter presses only once', async ({ page }) => {
  const hold = async (control: Locator) => {
    await control.focus();
    for (let i = 0; i < 4; i++) await page.keyboard.down('Enter'); // all but the first are repeats
    await page.keyboard.up('Enter');
  };
  await hold(button(page, 'Q'));
  expect(await selected(page)).toEqual(['Q']);
  await button(page, 'Q').press('Enter');
  await hold(entry(page, 'Fireball Rank 12'));
  expect(await selected(page)).toEqual(['Fireball Rank 12']);
  for (const key of ['Q', 'W', 'E']) {
    await button(page, key).click();
    await entry(page, 'Fireball Rank 12').click();
  }
  await hold(undo(page));
  await expect(message(page)).toHaveText('Undone. Steps left: 3.');

  await button(page, 'A').focus();
  for (let i = 0; i < 3; i++) await page.keyboard.down('ArrowRight'); // a held arrow goes on
  await expect(button(page, 'F')).toBeFocused();
});

test('no message moves the page', async ({ page }) => {
  const box = async () => (await page.getByRole('main').boundingBox())!.height;
  await search(page, 'hyjal');
  for (const name of ['Shift', 'Ctrl', 'Alt', 'Command (Mac only)'])
    await button(page, name).click();
  const key = 'Shift+Ctrl+Alt+Command+Num Pad Multiply';
  for (const width of [1280, 1024, 320]) {
    await page.setViewportSize({ width, height: 720 });
    const before = await box();
    await entry(page, LONG).click();
    if (width > 320) expect(await box(), `entry, ${width}`).toBe(before);
    await page.getByRole('button', { name: key }).click();
    await expect(message(page)).toHaveText(`${LONG} is on ${key}.`);
    if (width > 320) expect(await box(), `both, ${width}`).toBe(before);
    const sideways = await page.evaluate(() => {
      const { scrollWidth, clientWidth } = document.documentElement;
      return scrollWidth - clientWidth;
    });
    expect(sideways, String(width)).toBeLessThanOrEqual(0);
    await undo(page).click();
  }
});

test('a message stands beside the middle of the buttons, with one line or two', async ({
  page,
}) => {
  const text = () =>
    message(page).evaluate((one) => {
      const range = document.createRange();
      range.selectNodeContents(one);
      const { top, bottom } = range.getBoundingClientRect();
      return { top, bottom, middle: (top + bottom) / 2, lines: range.getClientRects().length };
    });
  const expectCentred = async (name: string) => {
    const { y, height } = (await button(page, 'Mac').boundingBox())!;
    expect(Math.abs((await text()).middle - (y + height / 2)), name).toBeLessThan(2);
  };
  for (const width of [1280, 1024]) {
    await page.setViewportSize({ width, height: 720 });
    await expect(message(page)).toHaveText(START);
    await expectCentred(`one line, ${width}`);
  }
  expect((await text()).lines).toBe(1);

  await search(page, 'hyjal');
  for (const name of ['Shift', 'Ctrl', 'Alt', 'Command (Mac only)'])
    await button(page, name).click();
  await entry(page, LONG).click();
  await button(page, 'Shift+Ctrl+Alt+Command+Num Pad Multiply').click();
  const { top, bottom, lines } = await text();
  expect(lines).toBe(2);
  await expectCentred('two lines');
  const above = (await button(page, 'Copy link').boundingBox())!;
  expect(top).toBeGreaterThan(above.y + above.height);
  expect(bottom).toBeLessThan((await button(page, 'Shift').boundingBox())!.y);
});

test('axe finds nothing, whatever is selected', async ({ page }, testInfo) => {
  const check = async (picture: string) => {
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath(`${picture}.png`) });
  };
  await button(page, 'Q').click();
  await check('selected-key');
  await button(page, 'Q').press('Enter');
  await entry(page, 'Fireball Rank 12').click();
  await check('selected-entry');
  await button(page, 'Q').click();
  for (const [key, query, name] of [
    ['1', 'frostbolt', 'Frostbolt Rank 11'],
    ['2', 'fire blast', 'Fire Blast Rank 7'],
    ['3', 'blink', 'Blink'],
    ['4', 'counterspell', 'Counterspell'],
    ['E', 'polymorph', 'Polymorph Rank 4'],
    ['R', 'ice block', 'Ice Block'],
    ['F', 'hyjal', LONG],
    ['Tab', 'skull', 'Skull'],
    ['M4', 'action button 1', 'Action Button 1'],
  ] as const) {
    await button(page, key).click();
    await find(page, query, name);
  }
  await expect(page.locator('.assigned')).toHaveCount(10);
  await check('assigned');
});
