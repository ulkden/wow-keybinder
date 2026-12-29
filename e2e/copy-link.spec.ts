import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { EMPTY_LAYOUT, slotOf, type Bindable, type Layout, type Slot } from '../src/core/layout.ts';
import { LAYERS } from '../src/core/layers.ts';
import { KEY_ORDER } from '../src/core/link-numbers.ts';
import { encodeLink } from '../src/core/link.ts';
import { expectNothingStored, watchChanges, watchForProblems } from './checks.ts';

/** The Mage with one spell, on Q */
const SMALL = 'BBIFFOEBQ';
const REMINDER =
  'A copied link or a bookmark holds the layout as it was then, without later edits. ' +
  'Closing this tab without one loses your work.';
const WARNING =
  'The link is over 1,900 characters, too long for a Discord message. ' +
  'You can still copy it: to post it, use the link shortener that you prefer.';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const copy = (page: Page) => button(page, 'Copy link');
const key = (page: Page, id: string) => page.locator(`[data-key="${id}"]`);
const search = (page: Page) => page.getByRole('searchbox');
const warning = (page: Page) => page.getByText(WARNING, { exact: true });
const dialog = (page: Page) => page.locator('dialog');
const says = (page: Page, text: string | RegExp) =>
  expect(page.locator('.bar').getByRole('status')).toHaveText(text);
const assigned = (page: Page) =>
  page.locator('.slot:has(.assigned)').evaluateAll((all) => all.map((one) => one.ariaLabel));
const sideways = (page: Page) =>
  page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement;
    return scrollWidth - clientWidth;
  });

async function open(page: Page, text: string) {
  await page.goto(`./#${text}`);
  await page.getByRole('heading', { level: 4 }).first().waitFor(); // so the names are loaded
}

/**
 * Replaces the clipboard, which differs between the browsers. Call it before `goto`.
 * `waits`: each copy is under way until `settle`.
 */
const fakeClipboard = (page: Page, kind: 'records' | 'rejects' | 'missing' | 'waits') =>
  page.addInitScript((kind) => {
    const copied: string[] = [];
    const writeText = (text: string) => {
      if (kind === 'rejects') return Promise.reject(new DOMException('No', 'NotAllowedError'));
      copied.push(text);
      if (kind !== 'waits') return Promise.resolve();
      return new Promise<void>((resolve, reject) => {
        const settle = (works: boolean) =>
          works ? resolve() : reject(new DOMException('No', 'NotAllowedError'));
        Object.defineProperty(window, 'settle', { value: settle, configurable: true });
      });
    };
    Object.defineProperty(window, 'copied', { value: copied });
    Object.defineProperty(navigator, 'clipboard', {
      value: kind === 'missing' ? undefined : { writeText },
    });
  }, kind);
const copied = (page: Page) =>
  page.evaluate(() => Reflect.get(window, 'copied') as readonly string[]);
/** Ends the newest copy of a clipboard that waits. */
const settle = (page: Page, how: 'copied' | 'refused') =>
  page.evaluate((works) => {
    (Reflect.get(window, 'settle') as (works: boolean) => void)(works);
  }, how === 'copied');

test('the copied link opens the same layout in another tab', async ({
  page,
  context,
  baseURL,
  browserName,
}) => {
  // The others don't know this permission. Pasting by keyboard needs none.
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-write']);
  const problems = watchForProblems(page, baseURL);
  await open(page, SMALL);
  await button(page, 'Add a mouse button').click();
  await copy(page).click();
  await says(page, 'Link copied.');
  // The field takes 50 characters, so the link has to be short.
  await search(page).press('ControlOrMeta+V');
  await expect(search(page)).toHaveValue(`${baseURL}#BBIGFOEBQ`);
  const link = await search(page).inputValue();
  await expectNothingStored(page);

  const other = await context.newPage();
  await other.goto(link);
  await expect.poll(() => assigned(other)).toEqual(['Q, Fireball (Rank 1)']);
  await expect(other.getByText('Mouse buttons: 6')).toBeVisible();
  expect(problems).toEqual([]);
});

test('the copied link has the newest edit while the browser refuses to write', async ({
  page,
  baseURL,
}) => {
  await fakeClipboard(page, 'records');
  await open(page, SMALL);
  await page.evaluate(() => {
    history.pushState = history.replaceState = () => {
      throw new DOMException('Too many calls', 'SecurityError');
    };
  });
  await key(page, 'KeyQ').press('Delete');
  await copy(page).click();
  await says(page, 'Link copied.');
  expect(page.url()).toBe(`${baseURL}#${SMALL}`);
  expect(await copied(page)).toEqual([`${baseURL}#BBIFA`]);
});

test('copying keeps the selection, and its message lasts until the next step', async ({
  page,
  baseURL,
}) => {
  await fakeClipboard(page, 'records');
  await open(page, SMALL);
  await expect(copy(page)).toHaveAccessibleDescription(REMINDER);
  await expect(page.getByText(REMINDER, { exact: true })).toBeVisible();
  const link = `${baseURL}#${SMALL}`;
  await key(page, 'KeyQ').click();
  await copy(page).click();
  await says(page, 'Link copied.');
  await expect(key(page, 'KeyQ')).toHaveAttribute('aria-pressed', 'true');

  // The message is put in anew, so that screen readers say it again.
  const changes = await watchChanges(page);
  await copy(page).press('Space');
  await expect.poll(async () => (await copied(page)).length).toBe(2);
  await says(page, 'Link copied.');
  const said = (await changes.jsonValue()).filter((change) => change.includes('characterData'));
  expect(said).toHaveLength(2);

  await button(page, 'Swap').click();
  await says(page, 'Choose the key that swaps with Q.');
  await copy(page).focus();
  for (let i = 0; i < 4; i++) await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await says(page, 'Link copied.');
  expect(await copied(page)).toEqual([link, link, link]);

  await key(page, 'KeyW').click(); // the swap still waited
  await says(page, 'Swapped Q and W.');
  await copy(page).click();
  await says(page, 'Link copied.');
  await key(page, 'KeyA').click();
  await says(page, /^A is selected/);
});

/** A layout with a "?" on E and macros on the other layers, whose address has this many characters */
function layoutOfLength(length: number, baseURL: string): Layout {
  const slots = LAYERS.slice(1).flatMap((layer) => KEY_ORDER.map((key) => slotOf(layer, key)));
  const bindings = new Map<Slot, Bindable>([
    [slotOf(0, 'KeyE'), { kind: 'unknown', kindNumber: 5, bytes: [1] }],
  ]);
  for (const slot of slots) {
    // The length can jump over a number: then one macro more helps.
    for (let letters = 1; letters <= 12; letters++) {
      bindings.set(slot, { kind: 'macro', name: 'x'.repeat(letters) });
      const layout = { ...EMPTY_LAYOUT, classId: 8, bindings };
      if (`${baseURL}#${encodeLink(layout)}`.length === length) return layout;
    }
  }
  throw new Error(`No layout for ${length} characters`);
}

for (const [width, height] of [
  [1280, 720],
  [1024, 720],
  [320, 640],
] as const) {
  test(`at ${width} px, nothing moves when the warning comes and goes`, async ({
    page,
    baseURL,
  }, testInfo) => {
    await fakeClipboard(page, 'records');
    await page.setViewportSize({ width, height });
    await open(page, encodeLink(layoutOfLength(1900, baseURL!)));
    const note = page.locator('.columns p.panel').filter({ hasText: 'A "?" on a key' });
    await expect(note).toBeVisible();
    await expect(warning(page)).toHaveCount(0);
    expect(page.url()).toHaveLength(1900);

    await search(page).fill('eureka');
    await page.getByRole('listitem').getByRole('button', { name: 'Eureka!', exact: true }).click();
    await key(page, 'KeyQ').focus();
    const toEnd = () => page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    /** Where the button, the keyboard, the mouse row and the end of the menu are in the window */
    const places = () =>
      page.evaluate(() =>
        ['.share > .button', '[data-key="KeyQ"]', '[data-key="M1"]', 'section .row'].map((name) => {
          const { x, y } = [...document.querySelectorAll(name)].at(-1)!.getBoundingClientRect();
          return [name, Math.round(x), Math.round(y)];
        }),
      );
    await toEnd();
    const before = await places();
    await page.keyboard.press('Enter');
    await expect(warning(page)).toBeVisible();
    await expect(note).toBeVisible();
    expect(await places()).toEqual(before);
    await expect(copy(page)).toHaveAccessibleDescription(`${REMINDER} ${WARNING}`);
    await expect(warning(page).getByRole('link')).toHaveCount(0);
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    const noteHeight = (await note.boundingBox())!.height;
    await toEnd();
    const atEnd = await places();
    await page.keyboard.press('Control+z');
    await expect(warning(page)).toHaveCount(0);
    expect(await places()).toEqual(atEnd);
    expect((await note.boundingBox())!.height).toBe(noteHeight); // not stretched into the room
    await expect(copy(page)).toHaveAccessibleDescription(REMINDER);

    await key(page, 'KeyQ').press('Delete'); // nothing there
    await page.getByRole('listitem').getByRole('button', { name: 'Eureka!', exact: true }).click();
    await key(page, 'KeyQ').click();
    await expect(warning(page)).toBeVisible();
    await copy(page).click();
    await says(page, 'Link copied. It is too long for a Discord message.');
    const [link] = await copied(page);
    expect(link).toBe(page.url());
    expect(link!.length).toBeGreaterThan(1900);
    await page.screenshot({ path: testInfo.outputPath(`warning-${width}.png`), fullPage: true });
  });
}

/** The dialog is open, and Ctrl+C would copy the whole link. */
async function expectSelected(page: Page, link: string) {
  const field = dialog(page).getByRole('textbox', { name: 'Link', exact: true });
  await expect(field).toBeFocused();
  await expect(field).toHaveValue(link);
  const selection = () =>
    field.evaluate((one) => {
      const { value, selectionStart, selectionEnd } = one as HTMLTextAreaElement;
      return value.slice(selectionStart, selectionEnd);
    });
  await expect.poll(selection).toBe(link);
}

for (const way of ['click', 'double click', 'Enter', 'Space']) {
  test(`if the browser refuses, a dialog offers the link: by ${way}`, async ({
    page,
    baseURL,
  }, testInfo) => {
    await fakeClipboard(page, 'rejects');
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, SMALL);
    await button(page, 'Add a mouse button').click(); // a step to undo
    await key(page, 'KeyQ').click();
    const link = `${baseURL}#BBIGFOEBQ`;
    if (way === 'click') await copy(page).click();
    else if (way === 'double click') await copy(page).dblclick();
    else await copy(page).press(way);
    await expect(dialog(page)).toHaveAccessibleName('Copy the link yourself');
    await expectSelected(page, link);

    await dialog(page)
      .getByText(/^The browser did not/)
      .click();
    await expectSelected(page, link);
    await dialog(page).getByRole('textbox').click();
    await expectSelected(page, link);
    await page.keyboard.press('ArrowRight'); // selects nothing any more
    await button(page, 'Close').focus();
    await dialog(page).getByRole('textbox').click();
    await expectSelected(page, link);
    for (const press of ['Backspace', 'Control+z', 'Meta+z']) await page.keyboard.press(press);
    await page.waitForTimeout(300); // for a page that shouldn't go back
    await expectSelected(page, link);
    expect(page.url()).toBe(link);
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath('dialog.png') });
    await page.keyboard.press('ControlOrMeta+C');

    if (way === 'click') await button(page, 'Close').click();
    else await page.keyboard.press('Escape');
    await expect(dialog(page)).toHaveCount(0);
    await expect(key(page, 'KeyQ')).toHaveAttribute('aria-pressed', 'true');
    await says(page, 'Q is selected. Choose what goes on it.');
    if (way === 'Enter' || way === 'Space') await expect(copy(page)).toBeFocused();
    await search(page).press('ControlOrMeta+V');
    await expect(search(page)).toHaveValue(link);
  });
}

test('without a clipboard, the dialog offers the link too', async ({ page, baseURL }) => {
  await fakeClipboard(page, 'missing');
  await open(page, SMALL);
  await copy(page).click();
  await expectSelected(page, `${baseURL}#${SMALL}`);
});

test('an edit while the browser is still copying', async ({ page, baseURL }) => {
  const [before, after] = [`${baseURL}#${SMALL}`, `${baseURL}#BBIFA`];
  await fakeClipboard(page, 'waits');
  await open(page, SMALL);
  await copy(page).click();
  await key(page, 'KeyQ').press('Delete');
  await settle(page, 'copied');
  await page.waitForTimeout(300); // for a message that shouldn't come
  await says(page, 'Q is empty.');
  expect(await copied(page)).toEqual([before]);

  await copy(page).click();
  await settle(page, 'copied');
  await says(page, 'Link copied.');
  expect(await copied(page)).toEqual([before, after]);

  // After a refusal, the dialog has the newest edit.
  await copy(page).click();
  await button(page, 'Undo').click();
  await settle(page, 'refused');
  await expectSelected(page, before);
});

for (const how of ['copied', 'refused'] as const) {
  test(`"Change class" while the browser is still copying, then ${how}`, async ({ page }) => {
    const errors: Error[] = [];
    page.on('pageerror', (error) => errors.push(error));
    await fakeClipboard(page, 'waits');
    await open(page, SMALL);
    await copy(page).click();
    await button(page, 'Change class').click();
    await settle(page, how);
    await page.waitForTimeout(300); // for a dialog or a message that shouldn't come
    await expect(dialog(page)).toHaveCount(0);
    await button(page, 'Cancel').click();
    await says(page, /^Choose a key, then/);
    await expect(dialog(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('the dialog ends a drag that began while the browser was still copying', async ({ page }) => {
  await fakeClipboard(page, 'waits');
  await open(page, SMALL);
  await copy(page).click();
  await key(page, 'KeyQ').hover();
  await page.mouse.down();
  await key(page, 'KeyA').hover();
  const label = page.locator('main > .panel[aria-hidden="true"]');
  await expect(label).toHaveText('Swap Q and A');
  await settle(page, 'refused');
  await expect(dialog(page)).toBeVisible();
  await expect(label).toHaveCount(0);
  await page.mouse.up();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  expect(await assigned(page)).toEqual(['Q, Fireball (Rank 1)']);
});
