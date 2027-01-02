import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

const START = 'Choose a key, then what goes on it, or the other way round.';
const HINT = 'At most 12 characters.';
const MISSING = 'Type a name first.';
const FIREBALL = 'Fireball Rank 12';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** By its id, whatever is on it and whatever layer shows */
const key = (page: Page, id: string) => page.locator(`[data-key="${id}"]`);
const entry = (page: Page, name: string) =>
  page.getByRole('listitem').getByRole('button', { name, exact: true });
const searchField = (page: Page) => page.getByRole('searchbox');
const dialog = (page: Page) => page.locator('dialog');
const field = (page: Page) => dialog(page).getByRole('textbox', { name: 'Name', exact: true });
const hint = (page: Page) => dialog(page).getByRole('status');
const label = (page: Page) => page.locator('main > .panel[aria-hidden="true"]');

const says = (page: Page, text: string) =>
  expect(page.locator('.bar').getByRole('status')).toHaveText(text);
/** What is selected or switched on */
const pressed = (page: Page) =>
  page
    .locator('[aria-pressed="true"]:not([aria-label="System"] > *)')
    .evaluateAll((all) => all.map((one) => one.ariaLabel ?? one.textContent.trim()));
/** What is on the keys of the layer that the page shows */
const assigned = (page: Page) =>
  page.locator('.slot:has(.assigned)').evaluateAll((all) => all.map((one) => one.ariaLabel));

/** Open, with the focus and all of the name selected, and without the message */
async function isOpen(page: Page, title: string, name = '') {
  await expect(dialog(page)).toHaveAccessibleName(title);
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveValue(name);
  const selection = await field(page).evaluate((input: HTMLInputElement) =>
    input.value.slice(input.selectionStart!, input.selectionEnd!),
  );
  expect(selection).toBe(name);
  await expect(field(page)).toHaveAccessibleDescription(HINT);
  await expect(field(page)).toHaveAttribute('aria-invalid', 'false');
}

/** Not `getByRole`: Chromium hides the dialog a moment before the page hears that it has closed. */
const isGone = (page: Page) => expect(dialog(page)).toHaveCount(0);

/** Puts the macro on the key by keyboard. */
async function put(page: Page, id: string, name: string) {
  await key(page, id).press('Enter');
  await entry(page, 'Macro').press('Enter');
  await field(page).fill(name);
  await field(page).press('Enter');
  await isGone(page);
}

/** All but the first are repeats. */
async function hold(page: Page, name: string) {
  for (let i = 0; i < 4; i++) await page.keyboard.down(name);
  await page.keyboard.up(name);
}

async function moveTo(page: Page, element: Locator) {
  await element.scrollIntoViewIfNeeded(); // or the mouse would miss it
  const { x, y, width, height } = (await element.boundingBox())!;
  await page.mouse.move(x + width / 2, y + height / 2, { steps: 5 });
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await button(page, 'Mage').click();
  await button(page, 'Fire').click();
  await button(page, 'Macro/Generic').click(); // the section, then its only group
  await button(page, 'Macro/Generic').nth(1).click();
  await expect(entry(page, 'Macro')).toBeVisible();
});

const WAYS: Record<
  string,
  Record<'press' | 'confirm' | 'cancel', (page: Page, control: Locator) => Promise<void>>
> = {
  click: {
    press: (_, control) => control.click(),
    confirm: (page) => button(page, 'OK').click(),
    cancel: (page) => button(page, 'Cancel').click(),
  },
  keyboard: {
    press: (_, control) => control.press('Enter'),
    confirm: (page) => page.keyboard.press('Enter'),
    cancel: (page) => page.keyboard.press('Escape'),
  },
};

for (const [way, { press, confirm, cancel }] of Object.entries(WAYS)) {
  test(`"Macro" asks for a name, and "OK" and "Cancel" do as they say, by ${way}`, async ({
    page,
  }) => {
    const macro = entry(page, 'Macro');
    const open = async (title: string, name = '') => {
      await press(page, macro);
      await isOpen(page, title, name);
    };
    const end = async (by: typeof confirm) => {
      await by(page, macro);
      await isGone(page);
      if (way === 'keyboard') await expect(macro).toBeFocused(); // WebKit focuses no clicked button
    };
    const isState = async (names: string[], text: string) => {
      expect(await pressed(page)).toEqual(names);
      await says(page, text);
    };

    // A key is selected.
    await button(page, 'Shift').click();
    await press(page, key(page, 'KeyQ'));
    const before = [['Shift', 'Shift+Q'], 'Shift+Q is selected. Choose what goes on it.'] as const;
    await open('Macro on Shift+Q');
    await isState([...before[0]], before[1]);
    await end(cancel);
    await isState([...before[0]], before[1]);
    await open('Macro on Shift+Q');
    await page.keyboard.type('Burst');
    expect(await assigned(page)).toEqual([]);
    await end(confirm);
    await isState(['Shift'], 'macro Burst is on Shift+Q.');
    expect(await assigned(page)).toEqual(['Shift+Q, macro Burst']);
    await button(page, 'Undo').click();
    await says(page, 'Undone. Steps left: 1.');
    expect(await assigned(page)).toEqual([]);
    await button(page, 'Shift').click();

    // Nothing is selected. The macro waits for its key.
    await open('Macro');
    await end(cancel);
    await isState([], 'Undone. Steps left: 1.');
    await open('Macro');
    await page.keyboard.type('Burst');
    await end(confirm);
    await isState(['Macro'], 'macro Burst is selected. Choose a key.');
    await press(page, macro);
    await isGone(page);
    await isState([], START);

    // Another entry is selected.
    const fireball = [['Fireball Rank 12'], 'Fireball (Rank 12) is selected. Choose a key.'];
    await press(page, entry(page, FIREBALL));
    await open('Macro');
    await end(cancel);
    await says(page, fireball[1] as string);
    await expect(entry(page, FIREBALL)).toHaveAttribute('aria-pressed', 'true');
    await open('Macro');
    await page.keyboard.type('Peel');
    await end(confirm);
    await isState(['Macro'], 'macro Peel is selected. Choose a key.');
    await press(page, key(page, 'KeyW'));
    await isState([], 'macro Peel is on W.');
    expect(await assigned(page)).toEqual(['W, macro Peel']);

    // A swap waits.
    await press(page, key(page, 'KeyW'));
    await button(page, 'Swap').click();
    const swapping = [['Swap', 'W, macro Peel'], 'Choose the key that swaps with W.'] as const;
    await open('Macro');
    await end(cancel);
    await isState([...swapping[0]], swapping[1]);
    await open('Macro');
    await page.keyboard.type('Burst');
    await end(confirm);
    await isState(['Macro'], 'macro Burst is selected. Choose a key.');
    expect(await assigned(page)).toEqual(['W, macro Peel']);
  });
}

test('Enter in the search field opens it as a click does, and a held Enter does no more', async ({
  page,
}) => {
  await put(page, 'KeyW', 'Burst');
  await searchField(page).fill('macro');
  await expect(page.getByRole('listitem').first()).toHaveText('Macro');
  const from = [searchField(page), entry(page, 'Macro')];
  for (const control of from) {
    for (const [id, title, name] of [
      ['KeyE', 'Macro on E', ''],
      ['KeyW', 'Macro on W', 'Burst'], // a second Enter would confirm it
    ] as const) {
      await key(page, id).click();
      await control.focus();
      await hold(page, 'Enter');
      await isOpen(page, title, name);
      await page.keyboard.press('Escape');
      await isGone(page);
      await expect(control).toBeFocused();
      await page.keyboard.press('Escape'); // clears the search text, or the selection
      await searchField(page).fill('macro');
    }
  }
});

test('an Enter that confirms and is held does nothing more', async ({ page }) => {
  await searchField(page).fill('macro');
  for (const origin of [searchField(page), entry(page, 'Macro')]) {
    for (const name of ['Name', 'OK']) {
      await origin.press('Enter');
      await field(page).fill('Burst');
      if (name === 'OK') await button(page, 'OK').focus();
      await hold(page, 'Enter');
      await isGone(page);
      await expect(origin).toBeFocused();
      await says(page, 'macro Burst is selected. Choose a key.');
      expect(await pressed(page)).toEqual(['Macro']);
      await entry(page, 'Macro').click(); // deselects it
      await says(page, START);
    }
  }
});

test('"Macro" dropped on a key opens the dialog for that key', async ({ page }) => {
  await key(page, 'KeyW').click();
  await moveTo(page, entry(page, 'Macro'));
  await page.mouse.down();
  await moveTo(page, page.getByRole('heading', { level: 1 }));
  await expect(label(page)).toHaveText('Macro');
  const drop = async () => {
    await moveTo(page, key(page, 'KeyE'));
    await expect(label(page)).toHaveText('Macro on E');
    await page.mouse.up();
  };
  const isSame = async () => {
    expect(await pressed(page)).toEqual(['W']);
    expect(await assigned(page)).toEqual([]);
    await says(page, 'W is selected. Choose what goes on it.');
  };
  await drop();
  await isOpen(page, 'Macro on E');
  await expect(label(page)).toHaveCount(0);
  await isSame();
  await button(page, 'Cancel').click();
  await isGone(page);
  await isSame();

  for (const [before, name] of [
    ['', 'Burst'],
    ['Burst', 'Peel'],
  ] as const) {
    await moveTo(page, entry(page, 'Macro'));
    await page.mouse.down();
    await drop();
    await isOpen(page, 'Macro on E', before);
    await page.keyboard.type(name);
    await page.keyboard.press('Enter');
    await isGone(page);
    await says(page, `macro ${name} is on E.`);
    expect(await assigned(page)).toEqual([`E, macro ${name}`]);
    expect(await pressed(page)).toEqual([]);
  }
});

test('a macro is renamed in one step, and the same name is no step', async ({ page }) => {
  await put(page, 'KeyW', 'Burst');
  await key(page, 'KeyW').click();
  await entry(page, 'Macro').click();
  await isOpen(page, 'Macro on W', 'Burst');
  await page.keyboard.type('Peel');
  await page.keyboard.press('Enter');
  await isGone(page);
  expect(await assigned(page)).toEqual(['W, macro Peel']);
  await put(page, 'KeyW', 'Peel');
  await says(page, 'macro Peel is on W.');
  await button(page, 'Undo').click();
  await says(page, 'Undone. Steps left: 2.');
  expect(await assigned(page)).toEqual(['W, macro Burst']);
});

test('a name that nobody can see is not accepted', async ({ page }) => {
  await key(page, 'KeyQ').click();
  await entry(page, 'Macro').click();
  for (const blank of ['', '   ', '\u200b\u2800']) {
    for (const confirm of [() => button(page, 'OK').click(), () => field(page).press('Enter')]) {
      await field(page).fill(blank);
      await confirm();
      await expect(hint(page)).toHaveText(MISSING);
      await expect(field(page)).toHaveAccessibleDescription(MISSING);
      await expect(field(page)).toHaveAttribute('aria-invalid', 'true');
      await expect(field(page)).toBeFocused();
      expect(await assigned(page)).toEqual([]);
      await page.keyboard.type('a');
      await expect(hint(page)).toHaveText(HINT);
      await expect(field(page)).toHaveAttribute('aria-invalid', 'false');
    }
  }
});

test('a double click on "OK" without a name leaves the focus in the field', async ({ page }) => {
  await key(page, 'KeyQ').click();
  await entry(page, 'Macro').click();
  const { x, y, width, height } = (await button(page, 'OK').boundingBox())!;
  const ok = [x + width / 2, y + height / 2] as const;
  await page.mouse.dblclick(...ok);
  await expect(hint(page)).toHaveText(MISSING);
  await expect(field(page)).toBeFocused();
  await page.keyboard.type('Burst');
  await expect(field(page)).toHaveValue('Burst');
  // As quick as a double click, but with a name by now
  await page.mouse.move(...ok);
  await page.mouse.down({ clickCount: 2 });
  await page.mouse.up({ clickCount: 2 });
  await isGone(page);
  expect(await assigned(page)).toEqual(['Q, macro Burst']);
});

test('a name has at most 12 characters, unless a longer one was there', async ({ page }) => {
  /** Pastes it, or sets it as a link would, and gives what "OK" puts on the key. */
  const nameOf = async (text: string, isFromLink = false, then?: string) => {
    await key(page, 'KeyQ').click();
    await entry(page, 'Macro').click();
    await field(page).press('ControlOrMeta+a');
    if (isFromLink) {
      await field(page).evaluate((input: HTMLInputElement, value) => {
        input.value = value;
        input.setSelectionRange(value.length, value.length);
        input.dispatchEvent(new InputEvent('input', { bubbles: true }));
      }, text);
    } else await page.evaluate((value) => document.execCommand('insertText', false, value), text);
    if (then) await page.keyboard.press(then);
    await button(page, 'OK').click();
    await isGone(page);
    const [name] = await assigned(page);
    return name!.replace('Q, macro ', '');
  };
  expect(await nameOf('Arena 2026 burst macro')).toBe('Arena 2026 b');
  expect(await nameOf(' Burst ')).toBe('Burst');
  expect((await nameOf('🔥'.repeat(20))).length).toBeLessThanOrEqual(12);
  expect(await nameOf('Sixteen letters!', true, 'x')).toBe('Sixteen letters!');
  expect(await nameOf('Sixteen letters!', true, 'Backspace')).toBe('Sixteen letters');
});

test('keys do nothing to the page while the dialog is open', async ({ page }) => {
  await put(page, 'KeyQ', 'Burst');
  await key(page, 'KeyQ').click();
  await entry(page, 'Macro').click();
  const places = {
    OK: () => button(page, 'OK').focus(),
    Cancel: () => button(page, 'Cancel').focus(),
    'beside the dialog': () => page.mouse.click(5, 5),
  };
  for (const [place, go] of Object.entries(places)) {
    await go();
    for (const press of ['Control+z', 'Meta+z', 'Backspace', 'Shift+Backspace', 'Delete']) {
      await page.keyboard.press(press);
      await expect(dialog(page), `${press}, ${place}`).toBeVisible();
      expect(await assigned(page), `${press}, ${place}`).toEqual(['Q, macro Burst']);
      await says(page, 'Q is selected. Choose what goes on it.');
    }
  }
  await field(page).focus();
  await field(page).evaluate((input: HTMLInputElement) => input.setSelectionRange(5, 5));
  await page.keyboard.press('Backspace');
  await expect(field(page)).toHaveValue('Burs');
  expect(await assigned(page)).toEqual(['Q, macro Burst']);

  await page.keyboard.press('Escape');
  await isGone(page);
  expect(await pressed(page)).toEqual(['Q, macro Burst']);
  await page.keyboard.press('Escape');
  await says(page, START);
  expect(await pressed(page)).toEqual([]);
  await page.keyboard.press('Control+z');
  await says(page, 'Undone. Steps left: 1.');
});

test('the dialog ends a drag, and none starts while it is open', async ({ page }) => {
  await moveTo(page, entry(page, FIREBALL));
  await page.mouse.down();
  await moveTo(page, key(page, 'KeyE'));
  await expect(label(page)).toHaveText('Fireball (Rank 12) on E');
  await entry(page, 'Macro').press('Enter');
  await isOpen(page, 'Macro');
  await expect(label(page)).toHaveCount(0);
  await page.mouse.up();
  expect(await assigned(page)).toEqual([]);

  await moveTo(page, entry(page, FIREBALL));
  await page.mouse.down();
  await moveTo(page, key(page, 'KeyE'));
  await expect(label(page)).toHaveCount(0);
  await page.mouse.up();
  await expect(dialog(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await isGone(page);
  expect(await assigned(page)).toEqual([]);
  expect(await pressed(page)).toEqual([]);
});

test('the second click of a double click presses neither button', async ({ page }) => {
  await put(page, 'KeyW', 'Burst');
  await key(page, 'KeyW').click();
  await entry(page, 'Macro').click();
  for (const name of ['OK', 'Cancel']) {
    await button(page, name).dispatchEvent('click', { detail: 2 });
    await page.waitForTimeout(100); // for a `close` that shouldn't come
    await isOpen(page, 'Macro on W', 'Burst');
  }
  await button(page, 'Cancel').dispatchEvent('click', { detail: 1 });
  await isGone(page);
});

test('after a double click on "Macro", the focus is in the field, wherever it lands', async ({
  page,
}) => {
  const width = 500;
  await page.setViewportSize({ width, height: 800 });
  await put(page, 'KeyW', 'Burst');
  await key(page, 'KeyW').press('Enter');
  const toTheEnd = () =>
    page.evaluate(() => {
      scrollTo(0, 0);
      const list = document.querySelector('.list')!;
      list.scrollTop = list.scrollHeight;
    });
  const middle = async (one: Locator) => {
    const { x, y, width, height } = (await one.boundingBox())!;
    return { x: x + width / 2, y: y + height / 2 };
  };
  const places = {
    OK: button(page, 'OK'),
    Cancel: button(page, 'Cancel'),
    title: dialog(page).getByRole('heading'),
    hint: hint(page),
    field: field(page),
  };
  for (const [name, place] of Object.entries(places)) {
    await toTheEnd();
    await entry(page, 'Macro').press('Enter');
    const goal = await middle(place);
    await page.keyboard.press('Escape');
    await isGone(page);
    await toTheEnd();
    // The dialog is in the middle of the window, so another height brings the place to the row.
    const { y } = await middle(entry(page, 'Macro'));
    const { height } = page.viewportSize()!;
    await page.setViewportSize({ width, height: Math.round(height + 2 * (y - goal.y)) });
    await toTheEnd();
    await page.mouse.dblclick(goal.x, y);
    await isOpen(page, 'Macro on W', 'Burst');
    const after = (await place.boundingBox())!;
    expect(Math.abs(after.y + after.height / 2 - y), `lands on ${name}`).toBeLessThan(8);
    await page.keyboard.type('Peel');
    await page.keyboard.press('Enter');
    await isGone(page);
    expect(await assigned(page), name).toEqual(['W, macro Peel']);
    await button(page, 'Undo').press('Enter');
    await key(page, 'KeyW').press('Enter');
  }

  await toTheEnd();
  await page.setViewportSize({ width, height: 1600 }); // the row is above the dialog
  const { x, y } = await middle(entry(page, 'Macro'));
  await page.mouse.dblclick(x, y);
  await isOpen(page, 'Macro on W', 'Burst');
  expect((await dialog(page).boundingBox())!.y).toBeGreaterThan(y);
  await field(page).dblclick(); // one that begins here works as ever
  expect(await page.evaluate(() => getSelection()!.toString())).toBe('Burst');
});

test('it fits at 320 px, also with the longest names, and axe finds nothing', async ({
  page,
}, testInfo) => {
  const check = async (picture: string) => {
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath(`${picture}.png`) });
  };
  const sideways = () =>
    page.evaluate(() =>
      [document.documentElement, ...document.querySelectorAll('dialog')].map(
        ({ scrollWidth, clientWidth }) => scrollWidth - clientWidth,
      ),
    );
  await page.setViewportSize({ width: 1280, height: 720 });
  await key(page, 'KeyQ').click();
  await entry(page, 'Macro').click();
  await check('macro-1280');
  await page.keyboard.press('Enter');
  await expect(hint(page)).toHaveText(MISSING);
  await check('macro-1280-message');
  await page.keyboard.press('Escape');
  await isGone(page);

  await page.setViewportSize({ width: 320, height: 640 });
  for (const name of ['Shift', 'Ctrl', 'Alt', 'Command (Mac only)'])
    await button(page, name).click();
  await key(page, 'NumpadMultiply').click();
  await entry(page, 'Macro').click();
  const name = 'Shift+Ctrl+Alt+Command+Num Pad Multiply';
  await isOpen(page, `Macro on ${name}`);
  await page.keyboard.type('W'.repeat(12));
  expect(await sideways()).toEqual([0, 0]);
  await check('macro-320');
  await page.keyboard.press('Enter');
  await isGone(page);
  await key(page, 'NumpadMultiply').focus();
  await expect(page.locator('p.line')).toContainText(`${name}, macro WWWWWWWWWWWW`);
  await expect(key(page, 'NumpadMultiply')).toHaveAccessibleName(
    new RegExp(`^${name.replaceAll('+', '\\+')}, macro W{12}`),
  );
  expect(await sideways()).toEqual([0]);
  await page.screenshot({ path: testInfo.outputPath('macro-320-line.png') });
});
