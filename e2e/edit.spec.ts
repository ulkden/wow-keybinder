import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { watchChanges } from './checks.ts';

const START = 'Choose a key, then what goes on it, or the other way round.';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const edit = (page: Page) => page.getByRole('group', { name: 'Edit' });
const entry = (page: Page, name: string) =>
  page.getByRole('listitem').getByRole('button', { name, exact: true });
/** A key or a mouse button, whatever is on it */
const key = (page: Page, name: string) =>
  page
    .getByRole('toolbar')
    .getByRole('button', { name: new RegExp(`^${name.replaceAll('+', '\\+')}(,|$)`) });
const says = (page: Page, text: string) =>
  expect(page.locator('.bar').getByRole('status')).toHaveText(text);

/** What is pressed among the keys, the entries and the edit buttons */
const pressed = (page: Page) =>
  page.locator(':is([role=toolbar], li, .edit) [aria-pressed="true"]').evaluateAll((all) =>
    all.map((one) => {
      const hasTick = getComputedStyle(one, '::after').content.includes('✓');
      const name = one.ariaLabel ?? one.textContent.trim().replace(/\s+/g, ' ');
      return hasTick ? name : `${name}, without its tick`;
    }),
  );
/** What is on the keys of the layer that the page shows */
const assigned = (page: Page) =>
  page.locator('.slot:has(.assigned)').evaluateAll((all) => all.map((one) => one.ariaLabel));

async function put(page: Page, name: string, row: string) {
  await key(page, name).click();
  await entry(page, row).click();
}

/** Selects the key and starts a swap. */
async function startSwap(page: Page, name: string) {
  await key(page, name).click();
  await button(page, 'Swap').click();
  await says(page, `Choose the key that swaps with ${name}.`);
}

/** Fireball on Q and Scorch on W: with the class, three steps to undo */
test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await button(page, 'Mage').click();
  await button(page, 'Fire').click();
  await put(page, 'Q', 'Fireball Rank 12');
  await put(page, 'W', 'Scorch Rank 7');
});
const BOTH = ['Q, Fireball (Rank 12)', 'W, Scorch (Rank 7)'];

const WAYS: [name: string, press: (control: Locator) => Promise<void>][] = [
  ['a click', (control) => control.click()],
  ...['Enter', 'Space'].map((name): (typeof WAYS)[number] => [
    name,
    async (control) => {
      await control.focus(); // WebKit on macOS doesn't tab to buttons
      await control.press(name);
      await expect(control).toBeFocused();
    },
  ]),
];

for (const [name, press] of WAYS) {
  test(`clear, swap and reset by ${name}, and one undo for each`, async ({ page }) => {
    const undo = async (left: number) => {
      await press(button(page, 'Undo'));
      await says(page, `Undone. Steps left: ${left}.`);
      expect(await assigned(page)).toEqual(BOTH);
    };
    await press(key(page, 'Q'));
    await press(button(page, 'Clear key'));
    await says(page, 'Q is empty.');
    expect(await assigned(page)).toEqual(['W, Scorch (Rank 7)']);
    expect(await pressed(page)).toEqual([]);
    await undo(3);

    await press(key(page, 'Q'));
    await press(button(page, 'Swap'));
    await says(page, 'Choose the key that swaps with Q.');
    await press(key(page, 'W'));
    await says(page, 'Swapped Q and W.');
    expect(await assigned(page)).toEqual(['Q, Scorch (Rank 7)', 'W, Fireball (Rank 12)']);
    expect(await pressed(page)).toEqual([]);
    await undo(3);

    await button(page, 'Add a mouse button').click();
    await press(entry(page, 'Fireball Rank 12'));
    await press(button(page, 'Reset'));
    await says(page, 'Everything is cleared. Undo brings it back.');
    expect(await assigned(page)).toEqual([]);
    expect(await pressed(page)).toEqual([]);
    await expect(key(page, 'M6')).toHaveCount(0);
    await undo(4);
    await expect(key(page, 'M6')).toBeVisible();
  });
}

test('a button with nothing to do is disabled, and does nothing', async ({ page }) => {
  const expectEnabled = async (...names: string[]) => {
    const all = edit(page).getByRole('button');
    await expect(all).toHaveText(['Undo', 'Clear key', 'Swap', 'Reset']);
    for (const one of await all.all()) {
      const name = (await one.textContent())!.trim();
      await expect(one).toHaveAttribute('aria-disabled', String(!names.includes(name)));
      if (names.includes(name)) continue;
      await one.focus();
      const before = await page.getByRole('main').innerHTML();
      await one.press('Enter');
      expect(await page.getByRole('main').innerHTML(), name).toBe(before);
    }
  };
  await expectEnabled('Undo', 'Reset');
  await entry(page, 'Fireball Rank 12').click();
  await expectEnabled('Undo', 'Reset');
  await entry(page, 'Fireball Rank 12').click();
  await key(page, 'E').click();
  await expectEnabled('Undo', 'Reset');
  await key(page, 'Q').click();
  await expectEnabled('Undo', 'Clear key', 'Swap', 'Reset');
  await button(page, 'Shift').click(); // Shift+Q is empty, and so is the whole layer
  await expectEnabled('Undo', 'Reset');

  for (let i = 0; i < 2; i++) await button(page, 'Undo').click();
  await expectEnabled('Undo');
  await button(page, 'Add a mouse button').click();
  await expectEnabled('Undo', 'Reset');
  await button(page, 'Undo').click();
  await says(page, 'Undone. Steps left: 1.');
});

for (const name of ['Delete', 'Backspace']) {
  test(`${name} clears the key with the focus`, async ({ page }) => {
    await button(page, 'Shift').click();
    await put(page, 'Shift+Q', 'Scorch Rank 7');
    await button(page, 'Shift').click();
    await key(page, 'W').click();
    await key(page, 'Q').focus();
    for (const modifier of ['Shift', 'Control', 'Alt', 'Meta'])
      await page.keyboard.press(`${modifier}+${name}`);
    await says(page, 'W is selected. Choose what goes on it.');
    expect(await assigned(page)).toEqual(BOTH);

    await page.keyboard.press(name);
    await says(page, 'Q is empty.');
    await expect(key(page, 'Q')).toBeFocused();
    expect(await pressed(page)).toEqual([]);
    expect(await assigned(page)).toEqual(['W, Scorch (Rank 7)']);

    await key(page, 'W').click();
    await key(page, 'Q').focus();
    await page.keyboard.press(name); // nothing is there now
    await page.waitForTimeout(300); // for a page that shouldn't go back
    await says(page, 'W is selected. Choose what goes on it.');
    await expect(key(page, 'Q')).toBeFocused();

    const field = page.getByRole('searchbox');
    await field.fill('fire');
    await field.press('ArrowLeft');
    await field.press(name);
    await expect(field).toHaveValue(name === 'Delete' ? 'fir' : 'fie');
    await expect(key(page, 'W')).toHaveAttribute('aria-pressed', 'true');
    expect(await assigned(page)).toEqual(['W, Scorch (Rank 7)']);
    await button(page, 'Shift').click();
    expect(await assigned(page)).toEqual(['Shift+Q, Scorch (Rank 7)']);
    await button(page, 'Undo').click();
    await says(page, 'Undone. Steps left: 4.');
  });
}

test('a swap works with an empty key, another layer and the mouse row', async ({ page }) => {
  await button(page, 'Shift').click();
  await put(page, 'Shift+W', 'Fire Blast Rank 7');
  await button(page, 'Shift').click();
  await put(page, 'M4', 'Pyroblast Rank 8');
  const w = 'W, Scorch (Rank 7)';
  const m4 = 'M4, Pyroblast (Rank 8)';
  const shiftW = 'Shift+W, Fire Blast (Rank 7)';
  for (const [second, base, shift] of [
    ['E', [w, 'E, Fireball (Rank 12)', m4], [shiftW]],
    ['M4', ['Q, Pyroblast (Rank 8)', w, 'M4, Fireball (Rank 12)'], [shiftW]],
    ['Shift+Q', [w, m4], ['Shift+Q, Fireball (Rank 12)', shiftW]],
    ['Shift+W', ['Q, Fire Blast (Rank 7)', w, m4], ['Shift+W, Fireball (Rank 12)']],
  ] as const) {
    await startSwap(page, 'Q');
    if (second.startsWith('Shift')) await button(page, 'Shift').click();
    await key(page, second).click();
    await says(page, `Swapped Q and ${second}.`);
    expect(await pressed(page)).toEqual([]);
    if (!second.startsWith('Shift')) await button(page, 'Shift').click();
    expect(await assigned(page), second).toEqual(shift);
    await button(page, 'Shift').click();
    expect(await assigned(page), second).toEqual(base);
    await button(page, 'Undo').click();
    await says(page, 'Undone. Steps left: 5.');
  }
});

test('a waiting swap shows, and ends without a change', async ({ page }) => {
  await startSwap(page, 'Q');
  expect(await pressed(page)).toEqual(['Swap', 'Q, Fireball (Rank 12)']);
  await button(page, 'Shift').click();
  await says(page, 'Choose the key that swaps with Q.');
  expect(await pressed(page)).toEqual(['Swap']);
  await button(page, 'Swap').click(); // the key stays selected, on the layer that shows
  await says(page, 'Shift+Q is selected. Choose what goes on it.');
  expect(await pressed(page)).toEqual(['Shift+Q, empty, plain key: Fireball (Rank 12)']);
  await button(page, 'Shift').click();
  await button(page, 'Swap').click();
  await key(page, 'Q').click(); // the same key
  await says(page, START);
  expect(await pressed(page)).toEqual([]);

  await startSwap(page, 'Q');
  await entry(page, 'Pyroblast Rank 8').click();
  await says(page, 'Pyroblast (Rank 8) is selected. Choose a key.');
  expect(await pressed(page)).toEqual(['Pyroblast Rank 8']);
  expect(await assigned(page)).toEqual(BOTH);
  await button(page, 'Undo').click();
  await says(page, 'Undone. Steps left: 2.');
});

test('a swap of two keys with the same on them ends, and is no step', async ({ page }) => {
  await put(page, 'E', 'Fireball Rank 12');
  await startSwap(page, 'Q');
  await key(page, 'E').click();
  await says(page, 'Swapped Q and E.');
  expect(await pressed(page)).toEqual([]);
  await button(page, 'Undo').click(); // takes back the Fireball on E
  await says(page, 'Undone. Steps left: 3.');
  expect(await assigned(page)).toEqual(BOTH);
});

/** The swap that began with M5 waits for its second key. */
async function expectWaiting(page: Page) {
  await says(page, 'Choose the key that swaps with M5.');
  await expect(button(page, 'Swap')).toHaveAttribute('aria-pressed', 'true');
}

test('a waiting swap waits through what is not a second key', async ({ page }) => {
  await put(page, 'M5', 'Pyroblast Rank 8');
  await startSwap(page, 'M5');
  for (const name of ['Shift', 'Ctrl', 'Alt', 'Command (Mac only)', 'Fire', 'Show lower ranks']) {
    for (let i = 0; i < 2; i++) {
      await button(page, name).click();
      await expectWaiting(page);
    }
  }
  await page.getByRole('searchbox').fill('blink');
  await expectWaiting(page);
  await button(page, 'Clear').click();
  await key(page, 'E').press('Delete'); // nothing is there
  await expectWaiting(page);
  for (const name of ['Add a mouse button', 'Remove a mouse button']) {
    await button(page, name).click();
    await expectWaiting(page);
  }
});

test('a waiting swap comes back with its first key', async ({ page }) => {
  await put(page, 'M5', 'Pyroblast Rank 8');
  await startSwap(page, 'M5');
  await button(page, 'Remove a mouse button').click();
  await says(page, START); // M5 is gone
  await expect(button(page, 'Swap')).toHaveAttribute('aria-pressed', 'false');
  await expect(button(page, 'Swap')).toHaveAttribute('aria-disabled', 'true');
  await button(page, 'Add a mouse button').click();
  await expectWaiting(page);
  await button(page, 'Remove a mouse button').click();
  await key(page, 'E').click(); // ends it, because another key is selected now
  await button(page, 'Add a mouse button').click();
  await says(page, 'E is selected. Choose what goes on it.');
});

test('what ends a waiting swap', async ({ page }) => {
  for (const [end, text] of [
    [() => key(page, 'W').press('Delete'), 'W is empty.'],
    [() => button(page, 'Undo').click(), 'Undone. Steps left: 3.'],
    [() => button(page, 'Reset').click(), 'Everything is cleared. Undo brings it back.'],
  ] as const) {
    await startSwap(page, 'Q');
    await end();
    await says(page, text);
    expect(await pressed(page)).toEqual([]);
  }
  await button(page, 'Undo').click();
  await startSwap(page, 'Q');
  await button(page, 'Change class').click();
  await button(page, 'Cancel').click();
  await says(page, START);
  expect(await pressed(page)).toEqual([]);

  await startSwap(page, 'Q');
  await button(page, 'Shift').click();
  await button(page, 'Clear key').click(); // the key that the message names
  await says(page, 'Q is empty.');
  await button(page, 'Shift').click();
  await expect(button(page, 'Q')).toBeVisible();
});

test('a swap changes only its two keys, the message and two buttons', async ({ page }) => {
  await startSwap(page, 'Q');
  await key(page, 'W').focus();
  await key(page, 'W').hover();
  const changes = await watchChanges(page);
  await key(page, 'W').click();
  await says(page, 'Swapped Q and W.');
  const names = (await changes.jsonValue()).map((one) => one.replace(/ [\w-]+$/, ''));
  expect([...new Set(names)].sort()).toEqual([
    'Clear key',
    'Q, Scorch (Rank 7)',
    'Swap',
    'W, Fireball (Rank 12)', // also the line below the keyboard
    'status',
  ]);
});

test('reset clears every layer and hidden mouse buttons', async ({ page }) => {
  await put(page, 'M5', 'Pyroblast Rank 8');
  await button(page, 'Add a mouse button').click();
  await put(page, 'M6', 'Pyroblast Rank 8');
  for (let i = 0; i < 3; i++) await button(page, 'Remove a mouse button').click();
  await button(page, 'Shift').click();
  await put(page, 'Shift+Q', 'Scorch Rank 7');
  await button(page, 'Reset').click();
  await expect(key(page, 'Shift+M5')).toBeVisible();
  await expect(key(page, 'Shift+M6')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Mage');
  expect(await assigned(page)).toEqual([]);
  await button(page, 'Shift').click();
  await button(page, 'Add a mouse button').click();
  await expect(key(page, 'M6')).toBeVisible();
  expect(await assigned(page)).toEqual([]);
});

test('a double click and a held Enter start one swap', async ({ page }) => {
  await key(page, 'Q').click();
  await button(page, 'Swap').dblclick();
  await says(page, 'Choose the key that swaps with Q.');
  await button(page, 'Swap').click();
  await button(page, 'Swap').focus();
  for (let i = 0; i < 4; i++) await page.keyboard.down('Enter'); // all but the first are repeats
  await page.keyboard.up('Enter');
  await says(page, 'Choose the key that swaps with Q.');
  await button(page, 'Undo').dblclick(); // here both clicks count
  await says(page, 'Undone. Steps left: 1.');
});

test('a double click on "Clear key" or "Reset" is one step to undo', async ({ page }) => {
  await key(page, 'Q').click();
  for (const [name, text] of [
    ['Clear key', 'Q is empty.'],
    ['Reset', 'Everything is cleared. Undo brings it back.'],
  ] as const) {
    await button(page, name).dblclick();
    await says(page, text);
    await button(page, 'Undo').click();
    await says(page, 'Undone. Steps left: 3.');
    expect(await assigned(page)).toEqual(BOTH);
  }
});

test('the buttons and the longest message fit', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  for (let count = 5; count < 20; count++) await button(page, 'Add a mouse button').click();
  await expect(button(page, 'M20')).toBeVisible();
  await expect(page.getByRole('contentinfo')).toBeInViewport({ ratio: 1 });
  const modifiers = (await page.getByRole('group', { name: 'Modifiers' }).boundingBox())!;
  expect((await edit(page).boundingBox())!.y).toBeCloseTo(modifiers.y, 0);

  for (const name of ['Shift', 'Ctrl', 'Alt', 'Command (Mac only)'])
    await button(page, name).click();
  const multiply = 'Shift+Ctrl+Alt+Command+Num Pad Multiply';
  const period = 'Shift+Ctrl+Alt+Command+Num Pad Period';
  await put(page, multiply, 'Fireball Rank 12');
  const height = async () => (await page.getByRole('main').boundingBox())!.height;
  const before = await height();
  await startSwap(page, multiply);
  expect(await height()).toBe(before);
  await key(page, period).click();
  await says(page, `Swapped ${multiply} and ${period}.`);
  expect(await height()).toBe(before);

  await page.setViewportSize({ width: 320, height: 720 });
  const sideways = await page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement;
    return scrollWidth - clientWidth;
  });
  expect(sideways).toBeLessThanOrEqual(0);
});

test('axe finds nothing while a swap waits', async ({ page }, testInfo) => {
  await key(page, 'Q').click();
  await page.screenshot({ path: testInfo.outputPath('selected-filled-key.png') });
  await button(page, 'Swap').click();
  await page.screenshot({ path: testInfo.outputPath('waiting-swap.png') });
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('Ctrl+Z and Command+Z take back one step', async ({ page }) => {
  await key(page, 'E').click();
  for (const press of ['Control+Shift+z', 'Control+Alt+z', 'Control+Meta+z', 'z'])
    await page.keyboard.press(press);
  await says(page, 'E is selected. Choose what goes on it.');
  const field = page.getByRole('searchbox');
  await field.pressSequentially('fire');
  await field.press('Control+z');
  await field.press('Meta+z');
  await says(page, 'E is selected. Choose what goes on it.');
  expect(await assigned(page)).toEqual(BOTH);

  await key(page, 'E').focus();
  await page.keyboard.press('Control+z');
  await says(page, 'Undone. Steps left: 2.');
  expect(await assigned(page)).toEqual(BOTH.slice(0, 1));
  expect(await pressed(page)).toEqual([]);
  await page.keyboard.press('Meta+Z'); // as with Caps Lock
  await says(page, 'Undone. Steps left: 1.');

  await button(page, 'Add a mouse button').click();
  await button(page, 'Add a mouse button').click();
  await page.keyboard.down('Control');
  for (let i = 0; i < 3; i++) await page.keyboard.down('z'); // all but the first are repeats
  await page.keyboard.up('z');
  await page.keyboard.up('Control');
  await says(page, 'Undone. Steps left: 2.');
});

test('the focus stays on the page when Ctrl+Z takes its element away', async ({ page }) => {
  const heading = page.getByRole('heading', { level: 2 });
  await button(page, 'Add a mouse button').click();
  await key(page, 'M6').focus();
  await page.keyboard.press('Control+z');
  await expect(key(page, 'M6')).toHaveCount(0);
  await expect(key(page, 'M5')).toBeFocused();

  await button(page, 'Change class').click();
  await button(page, 'Warrior').click();
  await button(page, 'Arms').click();
  await page.getByRole('listitem').getByRole('button').first().focus();
  await page.keyboard.press('Control+z');
  await expect(heading).toHaveText('Mage');
  await expect(heading).toBeFocused();

  await button(page, 'Fire').click();
  await entry(page, 'Fireball Rank 12').focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press('Control+z');
  await expect(heading).toHaveText('Choose your class');
  await expect(heading).toBeFocused();
});

test('Ctrl+Z does nothing on the class page', async ({ page }) => {
  await button(page, 'Change class').click();
  await page.keyboard.press('Control+z');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Choose your class');
  await button(page, 'Cancel').click();
  await says(page, START);
  expect(await assigned(page)).toEqual(BOTH);
});

test('Escape ends a selection and a waiting swap', async ({ page }) => {
  for (const [start, text] of [
    [() => key(page, 'Q').click(), 'Q is selected. Choose what goes on it.'],
    [
      () => entry(page, 'Fireball Rank 12').click(),
      'Fireball (Rank 12) is selected. Choose a key.',
    ],
    [() => startSwap(page, 'Q'), 'Choose the key that swaps with Q.'],
  ] as const) {
    await start();
    await page.keyboard.press('Shift+Escape');
    await says(page, text);
    await page.keyboard.press('Escape');
    await says(page, START);
    expect(await pressed(page)).toEqual([]);
    expect(await assigned(page)).toEqual(BOTH);
  }
  await button(page, 'Undo').click();
  await page.keyboard.press('Escape'); // nothing is selected
  await says(page, 'Undone. Steps left: 2.');
});

test('Backspace never leaves the page', async ({ page }) => {
  const heading = page.getByRole('heading', { level: 2 });
  const press = async (control: Locator) => {
    await control.focus();
    await page.keyboard.press('Backspace');
    await page.waitForTimeout(300); // for a page that shouldn't go back
    await expect(control).toBeFocused();
  };
  for (const name of ['Undo', 'Shift', 'Fire', 'Add a mouse button', 'Change class'])
    await press(button(page, name));
  await press(entry(page, 'Fireball Rank 12'));
  await entry(page, 'Fireball Rank 12').blur();
  await page.keyboard.press('Backspace');
  await page.waitForTimeout(300);
  await says(page, 'Scorch (Rank 7) is on W.');
  expect(await assigned(page)).toEqual(BOTH);

  await button(page, 'Change class').click();
  await press(button(page, 'Druid'));
  await expect(heading).toHaveText('Choose your class');
  await button(page, 'Cancel').click();
  expect(await assigned(page)).toEqual(BOTH);
});

test('Shift+Backspace does not go forward a page', async ({ page }) => {
  await page.goto('./?next');
  await page.goBack();
  await page.reload(); // or the browser may show the page as it was left
  await button(page, 'Fire').click();
  await put(page, 'E', 'Fireball Rank 12');
  for (const control of [button(page, 'Undo'), key(page, 'Q')]) {
    await control.focus();
    await page.keyboard.press('Shift+Backspace');
    await page.waitForTimeout(300); // for a page that shouldn't come
    await expect(control).toBeFocused();
    expect(await assigned(page)).toEqual([...BOTH, 'E, Fireball (Rank 12)']);
  }
  expect(page.url()).not.toContain('next');
});
