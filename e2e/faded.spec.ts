import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { MOUSE_BUTTONS } from '../src/core/keys.ts';
import { LAYERS } from '../src/core/layers.ts';
import {
  EMPTY_LAYOUT,
  setClass,
  slotOf,
  type Bindable,
  type Layout,
  type Slot,
} from '../src/core/layout.ts';
import { encodeLink } from '../src/core/link.ts';
import { watchChanges } from './checks.ts';

const FIREBALL: Bindable = { kind: 'spell', id: 3140 };
const macro = (name: string): Bindable => ({ kind: 'macro', name });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const key = (page: Page, id: string) => page.locator(`[data-key="${id}"]`);
const says = (page: Page, text: string) =>
  expect(page.locator('.bar').getByRole('status')).toHaveText(text);
const hidden = (page: Page) => page.locator('.mouse').getByRole('status').nth(1);
const sideways = (page: Page) =>
  page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement;
    return scrollWidth - clientWidth;
  });
const PLAIN = 'Shift+Q, empty, plain key: Fireball (Rank 4)';

async function open(page: Page, on: Partial<Record<Slot, Bindable>>, more?: Partial<Layout>) {
  const bindings = new Map(Object.entries(on) as [Slot, Bindable][]);
  await page.goto(`./#${encodeLink({ ...setClass(EMPTY_LAYOUT, 8), bindings, ...more })}`);
}

async function openFire(page: Page, on: Partial<Record<Slot, Bindable>>) {
  await open(page, on);
  await button(page, 'Fire').click();
  await expect(page.getByRole('listitem').first()).toBeVisible();
}

const looks = (page: Page, id: string) =>
  key(page, id).evaluate((slot) => {
    const probe = document.body.appendChild(document.createElement('i'));
    const colours = ['text', 'text-muted'].map((name) => {
      probe.style.color = `var(--color-${name})`;
      return [getComputedStyle(probe).color, name];
    });
    probe.remove();
    const text = slot.querySelector('[data-short]')!;
    let opacity = 1;
    for (let at: Element | null = text; at; at = at.parentElement)
      opacity *= +getComputedStyle(at).opacity;
    const colour = (part: string) =>
      Object.fromEntries(colours)[getComputedStyle(text, part).color] as string;
    return [getComputedStyle(slot).borderTopStyle, colour('::before'), colour('::after'), opacity];
  });

test('a key with nothing on the layer shows, faded, what the plain key does', async ({ page }) => {
  await openFire(page, { '0:KeyQ': FIREBALL, '0:KeyW': FIREBALL, '1:KeyW': FIREBALL });
  expect(await looks(page, 'KeyQ')).toEqual(['solid', 'text', 'text', 1]);
  await expect(page.locator('.faded')).toHaveCount(0);
  await button(page, 'Shift').click();
  await expect(key(page, 'KeyQ')).toHaveAccessibleName(PLAIN);
  await expect(key(page, 'KeyW')).toHaveAccessibleName('Shift+W, Fireball (Rank 4)');
  expect(await looks(page, 'KeyQ')).toEqual(['dotted', 'text-muted', 'text-muted', 1]);
  expect(await looks(page, 'KeyW')).toEqual(['solid', 'text', 'text', 1]);
  await expect(page.locator('.faded')).toHaveCount(1);
  await key(page, 'KeyQ').focus();
  await expect(page.locator('p.line')).toHaveText(PLAIN);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(key(page, 'KeyQ')).toHaveCSS('border-top-style', 'dotted');
  await page.setViewportSize({ width: 320, height: 640 });
  expect(await sideways(page)).toBeLessThanOrEqual(0);
});

test('what shows faded is not on the key', async ({ page }) => {
  await openFire(page, { '0:KeyQ': macro('Burst') });
  await button(page, 'Shift').click();
  await key(page, 'KeyQ').click();
  for (const name of ['Clear key', 'Swap', 'Undo'])
    await expect(button(page, name)).toHaveAttribute('aria-disabled', 'true');
  for (const name of ['Delete', 'Backspace']) await page.keyboard.press(name);
  await says(page, 'Shift+Q is selected. Choose what goes on it.');
  await page.getByRole('searchbox').fill('macro');
  await page.getByRole('listitem').getByRole('button', { name: 'Macro', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('textbox')).toHaveValue('');
  await page.keyboard.press('Escape');
  await key(page, 'KeyQ').hover();
  await page.mouse.down();
  await key(page, 'KeyE').hover();
  await expect(page.locator('main > .panel[aria-hidden="true"]')).toHaveCount(0);
  await page.mouse.up();
  await expect(button(page, 'Undo')).toHaveAttribute('aria-disabled', 'true');
});

test('an edit of the layer changes only its key', async ({ page }) => {
  await openFire(page, { '0:KeyQ': FIREBALL, '0:KeyW': FIREBALL });
  await button(page, 'Shift').click();
  const names = async (run: () => Promise<unknown>) => {
    const changes = await watchChanges(page);
    await run();
    const all = (await changes.jsonValue()).filter((one) => /^(Shift|[QW],)/.test(one));
    return [...new Set(all.map((one) => one.replace(/ [\w-]+$/, '')))];
  };
  await key(page, 'KeyQ').click();
  const scorch = page.getByRole('listitem').getByRole('button', { name: 'Scorch Rank 7' });
  expect(await names(() => scorch.click())).toEqual(['Shift+Q, Scorch (Rank 7)']);
  await key(page, 'KeyQ').focus();
  expect(await names(() => page.keyboard.press('Delete'))).toEqual([PLAIN]);
  await says(page, 'Shift+Q is empty.');
  await button(page, 'Undo').click();
  await expect(key(page, 'KeyQ')).toHaveAccessibleName('Shift+Q, Scorch (Rank 7)');
});

for (const width of [1280, 1024, 320]) {
  test(`the row says what is hidden, and nothing moves, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 });
    await openFire(page, {
      '0:M5': FIREBALL,
      '1:M5': FIREBALL,
      '3:M4': FIREBALL,
      '0:M1': FIREBALL,
    });
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    const places = () =>
      page
        .locator('[data-key=KeyC], [data-key=M1], .count > button, .line')
        .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().toJSON()));
    const before = await places();
    const press = async (name: string) => {
      const { x, y } = (await button(page, name).boundingBox())!;
      return () => page.mouse.click(x + 10, y + 10);
    };
    const [remove, add] = [await press('Remove a mouse button'), await press('Add a mouse button')];
    await expect(hidden(page)).toHaveText('');
    for (const [step, text] of [
      [remove, '2 assignments hidden'],
      [remove, '3 assignments hidden'],
      [add, '2 assignments hidden'],
      [add, ''],
    ] as const) {
      await step();
      await expect(hidden(page)).toHaveText(text);
      expect(await places()).toEqual(before);
    }
    await expect(key(page, 'M5')).toHaveAccessibleName('M5, Fireball (Rank 4)');
    await remove();
    await expect(hidden(page)).toHaveText('2 assignments hidden');
    await button(page, 'Shift').click(); // with faded keys too
    await expect(page.locator('.faded')).toHaveCount(1);
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await button(page, 'Reset').click();
    await expect(hidden(page)).toHaveText('');
  });
}

test('at the end of the page, a shorter line moves nothing', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 500 });
  await openFire(page, { '0:Space': macro('Sixteen letters!') });
  await button(page, 'Ctrl').click();
  await key(page, 'Space').focus();
  const line = page.locator('p.line');
  expect((await line.boundingBox())!.height).toBe(48); // two rows
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  const { y } = (await key(page, 'KeyC').boundingBox())!;
  await page.keyboard.press('ArrowUp');
  await expect(line).not.toContainText('Spacebar');
  expect((await key(page, 'KeyC').boundingBox())!.y).toBe(y);
});

test('the room of the line grows only with its text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openFire(page, { '0:Space': macro('Sixteen letters!'), '0:KeyC': FIREBALL });
  await button(page, 'Ctrl').click();
  // Heights that aren't whole pixels: 1.5 × 16.6 px. What is measured is rounded, and includes
  // the padding. The page has none: it is here to test `box-sizing`.
  const line = page.locator('p.line');
  await line.evaluate((one) => (one.style.cssText = 'font-size: 16.6px; padding: 1px'));
  await key(page, 'Space').focus();
  const height = () => line.evaluate((one) => one.getBoundingClientRect().height);
  const longest = async () => {
    const heights: number[] = [];
    for (const name of ['ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown']) {
      await page.keyboard.press(name);
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => done(0))));
      heights.push(await height());
    }
    return Math.max(...heights);
  };
  const first = await longest();
  for (let round = 0; round < 10; round++) expect(await longest()).toBe(first);
});

test('"−" and "+" stay from 0 to 304 hidden assignments', async ({ page }) => {
  const above = MOUSE_BUTTONS.slice(1).flatMap((id) => LAYERS.map((on) => slotOf(on, id)));
  const on = Object.fromEntries(above.map((slot) => [slot, macro('a')]));
  await open(page, on, { mouseButtons: 20 });
  const remove = button(page, 'Remove a mouse button');
  const places = () =>
    page
      .locator('.count > button')
      .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().x));
  const before = await places();
  for (let count = 1; count <= 19; count++) {
    await remove.click();
    await expect(hidden(page)).toHaveText(`${count * 16} assignments hidden`);
    expect(await places()).toEqual(before);
  }
});

test('a faded key has the sign of its own combination, and "?" for what is unknown', async ({
  page,
}) => {
  await openFire(page, {
    '0:ArrowUp': FIREBALL,
    '0:PrintScreen': FIREBALL,
    '0:KeyQ': { kind: 'spell', id: 0 },
  });
  const drawn = (id: string) =>
    key(page, id).evaluate((slot) => [
      getComputedStyle(slot, '::before').content,
      getComputedStyle(slot.querySelector('.plain')!, '::before').content,
    ]);
  await button(page, 'Ctrl').click();
  await expect(key(page, 'ArrowUp')).toHaveAccessibleName(
    'Ctrl+Up Arrow, empty, plain key: Fireball (Rank 4), macOS: opens Mission Control',
  );
  await expect(key(page, 'KeyQ')).toHaveAccessibleName(
    'Ctrl+Q, empty, plain key: unknown assignment',
  );
  expect(await drawn('ArrowUp')).toEqual(['"!"', '"Fir"']);
  expect(await drawn('KeyQ')).toEqual(['none', '"?"']);
  // A system uses Print Screen, but not Ctrl+Print Screen: the plain key's note doesn't show.
  expect(await drawn('PrintScreen')).toEqual(['none', '"Fir"']);
});

test('a faded key takes a drop and a swap like an empty one', async ({ page }) => {
  await openFire(page, { '0:KeyQ': FIREBALL, '1:KeyW': macro('Burst') });
  await button(page, 'Shift').click();
  await page.getByRole('listitem').getByRole('button', { name: 'Scorch Rank 7' }).hover();
  await page.mouse.down();
  await key(page, 'KeyQ').hover();
  await page.mouse.up();
  await says(page, 'Scorch (Rank 7) is on Shift+Q.');
  await button(page, 'Undo').click();
  await expect(key(page, 'KeyQ')).toHaveAccessibleName(PLAIN);

  await key(page, 'KeyW').click();
  await button(page, 'Swap').click();
  await key(page, 'KeyQ').click();
  await says(page, 'Swapped Shift+W and Shift+Q.');
  await expect(key(page, 'KeyQ')).toHaveAccessibleName('Shift+Q, macro Burst');
  await expect(key(page, 'KeyW')).toHaveAccessibleName('Shift+W');
});

test('Undo updates the note on hidden assignments', async ({ page }) => {
  await openFire(page, { '0:M5': FIREBALL });
  await button(page, 'Remove a mouse button').click();
  await expect(hidden(page)).toHaveText('1 assignment hidden');
  await button(page, 'Undo').click();
  await expect(hidden(page)).toHaveText('');
});

test('the note is there for a layout of an unknown game', async ({ page }) => {
  await open(page, { '0:M5': FIREBALL }, { game: 2, mouseButtons: 3 });
  await expect(hidden(page)).toHaveText('1 assignment hidden');
  await expect(button(page, 'Remove a mouse button')).toHaveCount(0);
});
