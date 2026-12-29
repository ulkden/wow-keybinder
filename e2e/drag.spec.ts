import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { watchChanges } from './checks.ts';

const FIREBALL = 'Fireball Rank 12';
const LONG = 'EZ and SAF Field Transporter: Mt. Hyjal';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const entry = (page: Page, name: string) =>
  page.getByRole('listitem').getByRole('button', { name, exact: true });
/** By its id, whatever is on it and whatever layer shows */
const key = (page: Page, id: string) => page.locator(`[data-key="${id}"]`);
const label = (page: Page) => page.locator('main > .panel[aria-hidden="true"]');
const field = (page: Page) => page.getByRole('searchbox');
const says = (page: Page, text: string) =>
  expect(page.locator('.bar').getByRole('status')).toHaveText(text);

const namesOf = (all: Locator) => all.evaluateAll((keys) => keys.map((one) => one.ariaLabel));
/** What is on the keys of the layer that the page shows */
const assigned = (page: Page) => namesOf(page.locator('.slot:has(.assigned)'));
const selected = (page: Page) => namesOf(page.locator('.slot[aria-pressed="true"]'));
/** The keys with a dashed outline */
const targets = (page: Page) =>
  page
    .locator('.slot')
    .evaluateAll((keys) =>
      keys
        .filter((one) => getComputedStyle(one).outlineStyle === 'dashed')
        .map((one) => one.ariaLabel),
    );

async function moveTo(page: Page, element: Locator) {
  await element.scrollIntoViewIfNeeded(); // or the mouse would miss it
  const { x, y, width, height } = (await element.boundingBox())!;
  await page.mouse.move(x + width / 2, y + height / 2, { steps: 5 });
}

/** Leaves the button down. */
async function drag(page: Page, from: Locator, to: Locator) {
  await moveTo(page, from);
  await page.mouse.down();
  await moveTo(page, to);
}

async function expectNoDrag(page: Page) {
  await expect(label(page)).toHaveCount(0);
  expect(await targets(page)).toEqual([]);
}

/** By script, so that the mouse stays where it is */
const toggleShift = (page: Page) =>
  button(page, 'Shift').evaluate((one) => (one as HTMLElement).click());

/** Its `pointerId`, which differs between the browsers. Known after the first press. */
const mouseId = (page: Page) => page.evaluate(() => Number(document.documentElement.dataset.mouse));

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    addEventListener('pointerdown', ({ pointerId }) => {
      document.documentElement.dataset.mouse = `${pointerId}`;
    }),
  );
  await page.goto('./');
  await button(page, 'Mage').click();
  await button(page, 'Fire').click();
  await expect(entry(page, FIREBALL)).toBeVisible();
});

test('dragging gives the same as two clicks, in one step', async ({ page }) => {
  const look = () => key(page, 'KeyQ').evaluate((one) => one.innerHTML + one.ariaLabel);
  await key(page, 'KeyQ').click();
  await entry(page, FIREBALL).click();
  await says(page, 'Fireball (Rank 12) is on Q.');
  const clicked = await look();
  await button(page, 'Undo').click();

  await drag(page, entry(page, FIREBALL), key(page, 'KeyQ'));
  await page.mouse.up();
  await says(page, 'Fireball (Rank 12) is on Q.');
  expect(await look()).toBe(clicked);
  expect(await selected(page)).toEqual([]);
  await expectNoDrag(page);

  await drag(page, entry(page, 'Scorch Rank 7'), key(page, 'KeyQ')); // replaces it
  await page.mouse.up();
  await says(page, 'Scorch (Rank 7) is on Q.');
  await field(page).fill('fireball 4');
  await drag(page, entry(page, 'Fireball Rank 4'), key(page, 'M4'));
  await page.mouse.up();
  await says(page, 'Fireball (Rank 4) is on M4.');
  await button(page, 'Shift').click();
  await drag(page, entry(page, 'Fireball Rank 4'), key(page, 'KeyW'));
  await page.mouse.up();
  await says(page, 'Fireball (Rank 4) is on Shift+W.');
  expect(await assigned(page)).toEqual(['Shift+W, Fireball (Rank 4)']);
  await button(page, 'Shift').click();
  const both = ['Q, Scorch (Rank 7)', 'M4, Fireball (Rank 4)'];
  for (const [left, names] of [
    [4, both],
    [3, both.slice(0, 1)],
    [2, ['Q, Fireball (Rank 12)']],
  ] as const) {
    await button(page, 'Undo').click();
    await says(page, `Undone. Steps left: ${left}.`);
    expect(await assigned(page)).toEqual(names);
  }
});

test('Food can be dragged onto a key', async ({ page }) => {
  await field(page).fill('food');
  await drag(page, entry(page, 'Food'), key(page, 'KeyQ'));
  await expect(label(page)).toHaveText('macro Food on Q');
  await page.mouse.up();
  await says(page, 'macro Food is on Q.');
  expect(await assigned(page)).toEqual(['Q, macro Food']);
  await button(page, 'Undo').click();
  await says(page, 'Undone. Steps left: 1.');
  expect(await assigned(page)).toEqual([]);
});

test('the label and one dashed outline show where the entry goes', async ({ page }) => {
  await drag(page, entry(page, FIREBALL), page.getByRole('heading', { level: 1 }));
  await expect(label(page)).toHaveText('Fireball (Rank 12)');
  expect(await targets(page)).toEqual([]);
  await moveTo(page, key(page, 'KeyQ'));
  await expect(label(page)).toHaveText('Fireball (Rank 12) on Q');
  expect(await targets(page)).toEqual(['Q']);
  const { x, y, width } = (await key(page, 'KeyQ').boundingBox())!;
  await page.mouse.move(x + width + 2, y + 10); // between Q and W
  await expect(label(page)).toHaveText('Fireball (Rank 12)');
  expect(await targets(page)).toEqual([]);

  await moveTo(page, key(page, 'KeyQ'));
  await toggleShift(page); // the mouse rests
  await expect(label(page)).toHaveText('Fireball (Rank 12) on Shift+Q');
  await page.mouse.up();
  await says(page, 'Fireball (Rank 12) is on Shift+Q.');
  await expectNoDrag(page);
});

/** Sends it to the window. The real mouse stays inside: outside, Playwright's Firefox reports no button. */
const send = async (page: Page, type: string) =>
  page.evaluate(
    ([name, pointerId]) => window.dispatchEvent(new PointerEvent(name, { pointerId, buttons: 0 })),
    [type, await mouseId(page)] as const,
  );

async function dropOn(page: Page, place: Locator) {
  await moveTo(page, place);
  await page.mouse.up();
}

type End = (page: Page, from: Locator) => Promise<unknown>;
const ENDINGS: Record<string, End> = {
  Escape: (page) => page.keyboard.press('Escape'),
  pointercancel: (page) => send(page, 'pointercancel'),
  'blur of the window': (page) => send(page, 'blur'),
  'a move without the button': (page) => send(page, 'pointermove'),
  'a drop beside the keyboard': (page) => dropOn(page, page.getByRole('heading', { level: 1 })),
  'a drop where it began': dropOn,
};
const SOURCES = {
  'an entry': (page: Page) => entry(page, FIREBALL),
  'a key': (page: Page) => key(page, 'KeyQ'),
};

const CASES = Object.entries(SOURCES).flatMap(([what, from]) =>
  Object.entries(ENDINGS).map(([name, end]) => ({ what, from, name, end })),
);

for (const { what, from, name, end } of CASES) {
  test(`${name} ends the drag of ${what}, and nothing changes`, async ({ page }) => {
    const expectSame = async () => {
      await expectNoDrag(page);
      await says(page, 'W is selected. Choose what goes on it.');
      expect(await selected(page)).toEqual(['W']);
      expect(await assigned(page)).toEqual(['Q, Fireball (Rank 12)']);
    };
    await key(page, 'KeyQ').click();
    await entry(page, FIREBALL).click();
    await key(page, 'KeyW').click();
    await drag(page, from(page), key(page, 'KeyE'));
    await expect(label(page)).toBeVisible();
    await end(page, from(page));
    await expectSame();
    await moveTo(page, key(page, 'KeyR'));
    await expectSame();
    await page.mouse.up();
    await expectSame();

    await page.keyboard.press('Escape'); // works again, without another press of the mouse
    expect(await selected(page)).toEqual([]);
    await key(page, 'KeyE').press('Enter');
    await says(page, 'E is selected. Choose what goes on it.');
    await button(page, 'Undo').click();
    await says(page, 'Undone. Steps left: 1.');
  });
}

test('Escape during a drag leaves the search text', async ({ page }) => {
  await key(page, 'KeyW').click();
  await field(page).fill('fireball');
  await drag(page, entry(page, FIREBALL), key(page, 'KeyE'));
  await field(page).focus();
  await page.keyboard.down('Escape');
  await page.keyboard.down('Escape'); // held: it repeats
  await page.keyboard.up('Escape');
  await expectNoDrag(page);
  await expect(field(page)).toHaveValue('fireball');
  expect(await selected(page)).toEqual(['W']);
  await page.mouse.up();
  expect(await assigned(page)).toEqual([]);
});

test('Ctrl+Z during a drag takes back a step and ends the drag', async ({ page }) => {
  await key(page, 'KeyQ').click();
  await entry(page, FIREBALL).click();
  await drag(page, entry(page, FIREBALL), key(page, 'KeyE'));
  await page.keyboard.press('Control+z');
  await expectNoDrag(page);
  await page.mouse.up();
  await says(page, 'Undone. Steps left: 1.');
  expect(await assigned(page)).toEqual([]);
});

test('Ctrl+Z that takes away what is dragged ends the drag', async ({ page }) => {
  await key(page, 'KeyQ').click();
  await entry(page, FIREBALL).click();
  await drag(page, key(page, 'KeyQ'), key(page, 'KeyE'));
  await page.keyboard.press('Control+z');
  await expectNoDrag(page);
  await page.mouse.up();
  await says(page, 'Undone. Steps left: 1.');
  expect(await assigned(page)).toEqual([]);
});

test('an edit during a drag ends it', async ({ page }) => {
  await key(page, 'KeyQ').click();
  await entry(page, FIREBALL).click();
  await drag(page, entry(page, FIREBALL), key(page, 'KeyE'));
  await key(page, 'KeyQ').press('Delete');
  await expectNoDrag(page);
  await moveTo(page, key(page, 'KeyR'));
  await expectNoDrag(page);
  await page.mouse.up();
  await says(page, 'Q is empty.');
  expect(await assigned(page)).toEqual([]);
});

test('a press that moves 3 px is a click', async ({ page }) => {
  for (const [control, text] of [
    [key(page, 'KeyQ'), 'Q is selected. Choose what goes on it.'],
    [entry(page, FIREBALL), 'Fireball (Rank 12) is on Q.'],
  ] as const) {
    await moveTo(page, control);
    const { x, y, width, height } = (await control.boundingBox())!;
    await page.mouse.down();
    await page.mouse.move(x + width / 2 + 3, y + height / 2);
    await expect(label(page)).toHaveCount(0);
    await page.mouse.up();
    await says(page, text);
  }
});

test('only the mouse drags', async ({ page }) => {
  for (const [pointerType, count] of [
    ['touch', 0],
    ['pen', 0],
    ['mouse', 1],
  ] as const) {
    const init = { pointerType, buttons: 1, clientX: 100, clientY: 100 };
    await entry(page, FIREBALL).dispatchEvent('pointerdown', init);
    await entry(page, FIREBALL).dispatchEvent('pointermove', { ...init, clientX: 200 });
    await expect(label(page), pointerType).toHaveCount(count);
  }
});

test('another pointer neither moves nor ends a drag', async ({ page }) => {
  await drag(page, entry(page, FIREBALL), key(page, 'KeyE'));
  const finger = { pointerId: (await mouseId(page)) + 1, pointerType: 'touch' };
  for (const [type, buttons] of [
    ['pointermove', 1],
    ['pointerup', 0],
  ] as const) {
    await key(page, 'KeyP').dispatchEvent(type, { ...finger, buttons });
    await expect(label(page)).toHaveText('Fireball (Rank 12) on E');
    expect(await targets(page)).toEqual(['E']);
  }
  await page.mouse.up();
  await says(page, 'Fireball (Rank 12) is on E.');
});

test('the drop goes on the key of the release, not on the last target', async ({ page }) => {
  await drag(page, entry(page, FIREBALL), key(page, 'KeyE'));
  await key(page, 'KeyR').dispatchEvent('pointerup', { pointerId: await mouseId(page) });
  await says(page, 'Fireball (Rank 12) is on R.');
});

test('with the whole page selected, a slow and shaky press selects an empty key', async ({
  page,
}) => {
  await page.keyboard.press('ControlOrMeta+a');
  await moveTo(page, key(page, 'KeyQ'));
  const { x, y, width, height } = (await key(page, 'KeyQ').boundingBox())!;
  await page.mouse.down();
  await page.waitForTimeout(600); // or macOS wouldn't drag the text
  await page.mouse.move(x + width / 2 + 8, y + height / 2 + 4, { steps: 4 });
  await page.mouse.up();
  await says(page, 'Q is selected. Choose what goes on it.');
});

test('a press on a button clears the selected text of the page, not that of the search field', async ({
  page,
}) => {
  // On `pointerdown`, after our handler: on `mousedown`, WebKit itself clears that of the field.
  await page.evaluate(() =>
    addEventListener('pointerdown', () => {
      document.documentElement.dataset.text = getSelection()!.toString();
    }),
  );
  const root = page.locator('html');
  await moveTo(page, key(page, 'KeyQ'));
  await page.keyboard.press('ControlOrMeta+a');
  await page.mouse.down();
  await expect(root).toHaveAttribute('data-text', '');
  await page.mouse.up();
  await field(page).fill('fire');
  await field(page).selectText();
  await page.mouse.down();
  await expect(root).toHaveAttribute('data-text', 'fire');
});

test('a drag changes only the passed keys and the label', async ({ page }) => {
  await drag(page, entry(page, FIREBALL), key(page, 'KeyQ'));
  const changes = await watchChanges(page);
  for (const id of ['KeyW', 'KeyE']) await moveTo(page, key(page, id));
  await expect(label(page)).toHaveText('Fireball (Rank 12) on E');
  const seen = await changes.jsonValue();
  const classes = seen.filter((one) => one.endsWith(' class'));
  expect(classes).toEqual(['Q class', 'W class', 'W class', 'E class']);
  const others = seen.filter((one) => !one.endsWith(' class'));
  expect(others.filter((one) => !one.startsWith('Fireball (Rank 12)'))).toEqual([]);

  const dropped = await watchChanges(page);
  await page.mouse.up();
  await says(page, 'Fireball (Rank 12) is on E.');
  const names = (await dropped.jsonValue()).map((one) =>
    one.startsWith('WoW Keybinder') ? 'main' : one.replace(/ [\w-]+$/, ''),
  );
  // The line below the keyboard has the same text as the key's name.
  expect([...new Set(names)].sort()).toEqual(['E, Fireball (Rank 12)', 'Reset', 'main', 'status']);
});

test('the wheel scrolls the keyboard under a drag', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1024, height: 720 });
  await drag(page, entry(page, FIREBALL), key(page, 'KeyT'));
  expect(await targets(page)).toEqual(['T']);
  const { x, y, width, height } = (await key(page, 'KeyT').boundingBox())!;
  await page.mouse.wheel(300, 0);
  const toTheEnd = (one: Element) => one.scrollWidth - one.clientWidth - one.scrollLeft;
  const keyboard = page.getByRole('toolbar', { name: 'Keyboard' });
  await expect.poll(() => keyboard.evaluate(toTheEnd)).toBeLessThan(1);
  // After the scroll, WebKit doesn't always send a `pointerover`.
  if (browserName === 'webkit') await page.mouse.move(x + width / 2, y + height / 2 + 1);
  // Not `:hover`, which WebKit doesn't update while the button is down
  const name = await page.evaluate(
    (at) => document.elementFromPoint(...at)?.closest('.slot')?.ariaLabel,
    [x + width / 2, y + height / 2] as [number, number],
  );
  expect(name).not.toBe('T');
  await expect.poll(() => targets(page)).toEqual([name]);
  await expect(label(page)).toHaveText(`Fireball (Rank 12) on ${name}`);
  await page.mouse.up();
  await says(page, `Fireball (Rank 12) is on ${name}.`);
});

test('a `pointerover` without the button, as WebKit sends it after a scroll', async ({ page }) => {
  await drag(page, entry(page, FIREBALL), key(page, 'KeyT'));
  await key(page, 'KeyY').dispatchEvent('pointerover', {
    pointerId: await mouseId(page),
    buttons: 0,
  });
  await expect(label(page)).toHaveText('Fireball (Rank 12) on Y');
  expect(await targets(page)).toEqual(['Y']);
});

test('the label is never cut off, and axe finds nothing', async ({ page }, testInfo) => {
  const size = () => page.getByRole('main').boundingBox();
  const picture = (name: string) =>
    page.screenshot({ path: testInfo.outputPath(`drag-${name}.png`) });
  await drag(page, entry(page, FIREBALL), key(page, 'KeyQ'));
  await picture('q');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.keyboard.press('Escape');
  await page.mouse.up();

  await field(page).fill('hyjal');
  for (const name of ['Shift', 'Ctrl', 'Alt', 'Command (Mac only)'])
    await button(page, name).click();
  const before = await size();
  await drag(page, entry(page, LONG), key(page, 'Escape'));
  for (const id of ['Escape', 'NumpadSubtract', 'NumpadEnter', 'M1']) {
    await moveTo(page, key(page, id));
    await expect(label(page)).toContainText(`${LONG} on Shift+Ctrl+Alt+Command+`);
    await expect(label(page)).toBeInViewport({ ratio: 1 });
    expect(await size(), id).toEqual(before);
    await picture(id);
  }
});

test('dragging works with the whole page selected, and selects no text', async ({ page }) => {
  const text = () => page.evaluate(() => getSelection()!.toString());
  await drag(page, entry(page, FIREBALL), key(page, 'KeyQ'));
  expect(await text()).toBe('');
  await page.mouse.up();
  await page.keyboard.press('ControlOrMeta+a');
  expect(await text()).not.toBe('');
  await moveTo(page, entry(page, FIREBALL));
  await page.mouse.down();
  await page.waitForTimeout(400); // macOS drags selected text only after a moment
  await moveTo(page, key(page, 'KeyW'));
  await expect(label(page)).toHaveText('Fireball (Rank 12) on W');
  await page.mouse.up();
  await says(page, 'Fireball (Rank 12) is on W.');
});

/** By clicks */
async function assign(page: Page, entries: Record<string, string>) {
  for (const [id, name] of Object.entries(entries)) {
    await key(page, id).click();
    await entry(page, name).click();
  }
}

test('a key dragged onto another gives the same as "Swap", in one step', async ({ page }) => {
  await assign(page, { KeyQ: FIREBALL, M4: 'Scorch Rank 7' });
  const before = ['Q, Fireball (Rank 12)', 'M4, Scorch (Rank 7)'];
  const after = ['Q, Scorch (Rank 7)', 'M4, Fireball (Rank 12)'];
  await key(page, 'KeyQ').click();
  await button(page, 'Swap').click();
  await key(page, 'M4').click();
  await says(page, 'Swapped Q and M4.');
  expect(await assigned(page)).toEqual(after);
  await button(page, 'Undo').click();

  await drag(page, key(page, 'KeyQ'), key(page, 'M4'));
  await expect(label(page)).toHaveText('Swap Q and M4');
  expect(await targets(page)).toEqual(['M4, Scorch (Rank 7)']);
  await page.mouse.up();
  await says(page, 'Swapped Q and M4.');
  expect(await assigned(page)).toEqual(after);
  expect(await selected(page)).toEqual([]);
  await expectNoDrag(page);
  await button(page, 'Undo').click();
  await says(page, 'Undone. Steps left: 3.');
  expect(await assigned(page)).toEqual(before);

  await drag(page, key(page, 'KeyQ'), key(page, 'KeyE')); // an empty key
  await page.mouse.up();
  await says(page, 'Swapped Q and E.');
  expect(await assigned(page)).toEqual(['E, Fireball (Rank 12)', 'M4, Scorch (Rank 7)']);
});

test('a key can go on another layer, on the same key too', async ({ page }) => {
  await assign(page, { KeyE: FIREBALL });
  for (const [id, name, plain] of [
    ['KeyW', 'Shift+W', ''],
    ['KeyE', 'Shift+E', ', empty, plain key: Fireball (Rank 12)'],
  ] as const) {
    await drag(page, key(page, 'KeyE'), key(page, 'KeyW'));
    await moveTo(page, key(page, id));
    await toggleShift(page); // the mouse rests
    await expect(label(page)).toHaveText(`Swap E and ${name}`);
    expect(await targets(page)).toEqual([name + plain]);
    await page.mouse.up();
    await says(page, `Swapped E and ${name}.`);
    expect(await assigned(page)).toEqual([`${name}, Fireball (Rank 12)`]);
    await button(page, 'Undo').click();
    await toggleShift(page);
    expect(await assigned(page)).toEqual(['E, Fireball (Rank 12)']);
  }
});

test('the place that a key comes from is no target', async ({ page }) => {
  await assign(page, { KeyQ: FIREBALL });
  await drag(page, key(page, 'KeyQ'), key(page, 'KeyE'));
  await expect(label(page)).toHaveText('Swap Q and E');
  await moveTo(page, key(page, 'KeyQ'));
  await expect(label(page)).toHaveText('Fireball (Rank 12)');
  expect(await targets(page)).toEqual([]);
});

test('an empty key is not dragged', async ({ page }) => {
  await drag(page, key(page, 'KeyQ'), key(page, 'KeyE'));
  await expectNoDrag(page);
  await moveTo(page, key(page, 'KeyQ'));
  await page.mouse.up();
  await says(page, 'Q is selected. Choose what goes on it.');
});

test('dragging a key changes only the passed keys, the label and the line', async ({
  page,
}, testInfo) => {
  await assign(page, { Tab: FIREBALL, KeyW: 'Scorch Rank 7' });
  await drag(page, key(page, 'Tab'), key(page, 'KeyQ'));
  await page.locator('.line').evaluate((one) => (one.ariaLabel = 'line'));
  const changes = await watchChanges(page);
  for (const id of ['KeyW', 'KeyE']) await moveTo(page, key(page, id));
  await expect(label(page)).toHaveText('Swap Tab and E');
  const seen = await changes.jsonValue();
  const W = 'W, Scorch (Rank 7) class';
  expect(seen.filter((one) => one.endsWith(' class'))).toEqual(['Q class', W, W, 'E class']);
  const others = seen.filter((one) => !one.endsWith(' class') && !one.startsWith('Swap Tab and '));
  expect(new Set(others)).toEqual(new Set(['line characterData']));

  const dropped = await watchChanges(page);
  await page.mouse.up();
  await says(page, 'Swapped Tab and E.');
  const names = (await dropped.jsonValue()).map((one) =>
    one.startsWith('WoW Keybinder') ? 'main' : one.replace(/ [\w-]+$/, ''),
  );
  const expected = ['E, Fireball (Rank 12)', 'Tab', 'line', 'main', 'status'];
  expect([...new Set(names)].sort()).toEqual(expected);

  await assign(page, { NumpadEnter: FIREBALL });
  await drag(page, key(page, 'NumpadEnter'), key(page, 'KeyW'));
  await page.screenshot({ path: testInfo.outputPath('drag-key.png') });
});
