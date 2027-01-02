import AxeBuilder from '@axe-core/playwright';
import { devices, expect, test, type Page } from '@playwright/test';
import { EMPTY_LAYOUT, setClass, slotOf, type Bindable, type Slot } from '../src/core/layout.ts';
import { encodeLink } from '../src/core/link.ts';
import { expectNothingStored, watchForProblems } from './checks.ts';

/** The Mage with every kind of assignment, and on U and I what this page doesn't know */
const LINK = 'BBIFRJwyIgB8W0COqDIAjUJ1cnN0CKeMR8A9uayf8MQEBUzkla6MA';
const NOTE =
  'View only: this screen is too small for editing. To change the layout, open its link on a ' +
  'computer or a tablet.';

const macro = (name: string): Bindable => ({ kind: 'macro', name });
const LAYERED = encodeLink({
  ...setClass(EMPTY_LAYOUT, 8),
  bindings: new Map<Slot, Bindable>([
    [slotOf(0, 'KeyQ'), macro('Plain')],
    [slotOf(1, 'KeyQ'), macro('Burst')],
    [slotOf(3, 'KeyQ'), macro('Both')],
  ]),
});

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const key = (page: Page, id: string) => page.locator(`[data-key="${id}"]`);
const heading = (page: Page) => page.getByRole('heading', { level: 2 });
const editing = (page: Page) =>
  page.locator('input, section, .edit, .status, .count button, .reminder');
const address = (page: Page) => page.evaluate(() => [location.hash, history.length]);

async function open(page: Page, text: string) {
  await page.goto('about:blank');
  await page.goto(`./#${text}`);
  await heading(page).waitFor();
}

const PHONE = {
  userAgent: devices['iPhone 13'].userAgent,
  viewport: { width: 390, height: 664 },
  screen: { width: 390, height: 844 },
  hasTouch: true,
};

test.describe('on a phone', () => {
  test.use(PHONE);

  test('a layout shows without anything that edits it', async ({ page, baseURL }) => {
    const problems = watchForProblems(page, baseURL);
    await open(page, LINK);
    await expect(key(page, 'KeyQ')).toHaveAccessibleName('Q, Fireball (Rank 4)');
    await expect(heading(page)).toHaveText('Mage');
    await expect(editing(page)).toHaveCount(0);
    const others = page.locator('button:not(.slot)');
    await expect(others).toHaveText([
      'Copy link',
      'Windows',
      'Mac',
      'Shift',
      'Ctrl',
      'Alt',
      'Command (Mac only)', // keeps its room, but can't be seen
    ]);
    const note = page.getByText(NOTE, { exact: true });
    const modifiers = page.getByRole('group', { name: 'Modifiers' });
    expect((await note.boundingBox())!.y).toBeLessThan((await modifiers.boundingBox())!.y);
    await expect(page.getByText('Mouse buttons: 5')).toBeVisible();
    await expect(page.getByText('not associated with or endorsed by Blizzard')).toBeVisible();
    expect(problems).toEqual([]); // later, a 304 from the cache would count as one

    await open(page, encodeLink(setClass(EMPTY_LAYOUT, 8)));
    await expect(page.getByText(`This layout is empty. ${NOTE}`, { exact: true })).toBeVisible();

    await open(page, encodeLink({ ...EMPTY_LAYOUT, game: 2 }));
    await expect(page.getByText(/^This page doesn't know the game/)).toBeVisible();
    await expect(page.getByText('View only')).toHaveCount(0);
  });

  test('Tab reaches only what reads, switches and copies', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'On macOS, WebKit skips buttons.');
    await open(page, LINK);
    const names: string[] = [];
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      names.push(
        await page.evaluate(() => {
          const { ariaLabel, textContent } = document.activeElement!;
          return (ariaLabel ?? textContent).trim();
        }),
      );
    }
    const buttons = ['Copy link', 'Windows', 'Mac', 'Shift', 'Ctrl', 'Alt'];
    expect(names).toEqual([...buttons, 'Esc', 'M1']);
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement!.matches('main *'))).toBe(false);
  });

  test('a tap switches the layer and the system', async ({ page }) => {
    await open(page, LAYERED);
    const q = key(page, 'KeyQ');
    await expect(q).toHaveAccessibleName('Q, macro Plain');
    await button(page, 'Shift').tap();
    await expect(q).toHaveAccessibleName('Shift+Q, macro Burst');
    await expect(q.locator('.assigned')).toHaveAttribute('data-short', 'Burs');
    await button(page, 'Ctrl').tap();
    await expect(q).toHaveAccessibleName('Shift+Ctrl+Q, macro Both');
    await button(page, 'Shift').tap();
    await expect(q).toHaveAccessibleName('Ctrl+Q, empty, plain key: macro Plain');
    await expect(key(page, 'MetaLeft')).toHaveText('Win');
    await button(page, 'Mac').tap();
    await expect(key(page, 'MetaLeft')).toHaveText('Cmd');
    await expect(button(page, 'Command (Mac only)')).toBeVisible();
  });

  test('nothing that is pressed changes the address, or is stored', async ({ page }) => {
    await open(page, LINK);
    const before = await address(page);
    for (const name of ['Shift', 'Shift', 'Mac', 'Windows']) await button(page, name).tap();
    for (const id of ['KeyQ', 'KeyU', 'KeyA', 'M1']) {
      await key(page, id).tap();
      for (const press of ['Enter', 'Space', 'Delete', 'Backspace', 'Escape', 'Control+z'])
        await key(page, id).press(press);
    }
    await page.waitForTimeout(300); // for a page that shouldn't go back
    await expect(key(page, 'KeyQ')).toHaveAccessibleName('Q, Fireball (Rank 4)');
    await expect(key(page, 'KeyU')).toHaveAccessibleName('U, unknown assignment');
    await expect(page.locator('.slot[aria-pressed]')).toHaveCount(0);
    expect(await address(page)).toEqual(before);
    expect(before[0]).toBe(`#${LINK}`);
    await expectNothingStored(page);
  });

  for (const works of [true, false]) {
    test(`"Copy link" when the browser ${works ? 'copies' : 'refuses'}`, async ({ page }) => {
      await page.addInitScript((works) => {
        const writeText = (text: string) => {
          Object.defineProperty(window, 'copied', { value: text });
          return works
            ? Promise.resolve()
            : Promise.reject(new DOMException('', 'NotAllowedError'));
        };
        Object.defineProperty(navigator, 'clipboard', { value: { writeText } });
      }, works);
      await page.setViewportSize({ width: 320, height: 568 });
      await open(page, LINK);
      const copy = button(page, 'Copy link');
      await expect(copy).toHaveAccessibleDescription('');
      const before = await key(page, 'KeyQ').boundingBox();
      if (works) {
        await copy.tap();
        await expect(page.locator('.share').getByRole('status')).toHaveText('Link copied.');
        expect(await page.evaluate(() => Reflect.get(window, 'copied') as string)).toBe(page.url());
        expect(await key(page, 'KeyQ').boundingBox()).toEqual(before);
        return;
      }
      await copy.press('Enter'); // WebKit focuses no tapped button
      const dialog = page.getByRole('dialog', { name: 'Copy the link yourself' });
      const field = dialog.getByRole('textbox');
      await expect(field).toHaveAccessibleDescription(
        'The browser did not let the page copy it. Hold your finger on the link, then choose Copy.',
      );
      await expect(field).toBeFocused();
      const selected = () =>
        field.evaluate((one: HTMLTextAreaElement) =>
          one.value.slice(one.selectionStart, one.selectionEnd),
        );
      await expect.poll(selected).toBe(page.url());
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await button(page, 'Close').tap();
      await expect(dialog).toHaveCount(0);
      await expect(copy).toBeFocused();
    });
  }

  test('without a layout, the page says how to get one', async ({ page }) => {
    await open(page, '');
    await expect(heading(page)).toHaveText('Open a shared layout');
    await expect(page.locator('main p')).toHaveText([
      'Plan your World of Warcraft: Forever keybinds and share them as a link.',
      'Layouts are made on a larger screen, such as a computer or a tablet. On a phone, open a ' +
        'link that someone shared to read the layout.',
    ]);
    await expect(page.locator('button')).toHaveCount(0);
    await expect(page.locator('footer')).toContainText('not associated with or endorsed by');
    expect(await page.evaluate(() => location.hash)).toBe('');
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });

  test('assignments without a class show, and a link that is refused says why', async ({
    page,
  }) => {
    await open(page, 'BBAFFOEBQ');
    await expect(heading(page)).toHaveText('Unknown class');
    await expect(key(page, 'KeyQ')).toHaveAccessibleName('Q, Fireball (Rank 1)');

    await open(page, '!');
    await expect(heading(page)).toHaveText("This link can't be opened");
    await expect(page.locator('main p')).toHaveText([/^Part of it may be missing/]);
    await expect(page.locator('button')).toHaveCount(0);
  });

  test('another link in the same tab shows its layout, view only too', async ({ page }) => {
    await open(page, LINK);
    await page.goto(`./#${LAYERED}`);
    await expect(key(page, 'KeyQ')).toHaveAccessibleName('Q, macro Plain');
    await expect(heading(page)).toBeFocused();
    await expect(page.getByText(NOTE, { exact: true })).toBeVisible();
    await expect(editing(page)).toHaveCount(0);
  });

  for (const [width, height] of [
    [320, 568],
    [390, 664],
    [750, 342],
  ] as const) {
    test(`fits at ${width} x ${height}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height });
      await open(page, LINK);
      await expect(key(page, 'KeyQ')).toHaveAccessibleName('Q, Fireball (Rank 4)');
      const sideways = await page.evaluate(() => {
        const { scrollWidth, clientWidth } = document.documentElement;
        return scrollWidth - clientWidth;
      });
      expect(sideways).toBeLessThanOrEqual(0);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.screenshot({ path: testInfo.outputPath(`phone-${width}.png`) });
      if (width === 750) return;

      // The longest headings put the switch in a row of its own, and an empty layout has a longer note.
      const empty = (classId: number) => encodeLink(setClass(EMPTY_LAYOUT, classId));
      for (const [name, text, title] of [
        ['mage', LINK, 'Mage'],
        ['empty-warrior', empty(1), 'Warrior'],
        ['empty-unknown', empty(63), 'Unknown class'],
      ] as const) {
        await open(page, text);
        await expect(heading(page)).toHaveText(title);
        const { y } = (await page.getByRole('toolbar', { name: 'Keyboard' }).boundingBox())!;
        testInfo.annotations.push({
          type: `${name}, keyboard from the top`,
          description: `${y} px`,
        });
        expect.soft(y, name).toBeLessThanOrEqual(400);
        await page.screenshot({ path: testInfo.outputPath(`${name}-${width}.png`) });
      }
    });
  }
});

/** As if the phone were unfolded or folded while the page is open */
async function resize(page: Page, width: number, height: number) {
  await page.evaluate(
    ([width, height]) => {
      Object.defineProperty(screen, 'width', { value: width, configurable: true });
      Object.defineProperty(screen, 'height', { value: height, configurable: true });
    },
    [width, height] as const,
  );
  await page.setViewportSize({ width, height });
}

test.describe('a foldable', () => {
  test.use(PHONE);

  test('opened while the page is open, stays view only until a reload', async ({ page }) => {
    await open(page, LINK);
    await resize(page, 800, 900);
    await expect(page.getByText(NOTE, { exact: true })).toBeVisible();
    await expect(editing(page)).toHaveCount(0);
  });

  test.describe('that is open', () => {
    test.use({ viewport: { width: 800, height: 900 }, screen: { width: 800, height: 900 } });

    test('has the editor, and folding it keeps an open dialog', async ({ page }) => {
      await open(page, LINK);
      await page.getByRole('searchbox').fill('macro');
      await page.getByRole('listitem').getByRole('button', { name: 'Macro', exact: true }).click();
      const field = page.getByRole('dialog').getByRole('textbox');
      await field.fill('Half a na');
      await resize(page, 390, 844);
      await expect(field).toHaveValue('Half a na');
      await expect(field).toBeFocused();
      await expect(page.getByRole('searchbox', { includeHidden: true })).toHaveCount(1);
      await expect(page.getByText('View only')).toHaveCount(0);
    });
  });
});

test.describe('a desktop window and screen as small as a phone', () => {
  test.use({ viewport: { width: 320, height: 640 }, screen: { width: 320, height: 640 } });

  test('have the editor', async ({ page }) => {
    await open(page, LINK);
    await expect(page.getByRole('searchbox')).toBeVisible();
    await expect(page.getByRole('group', { name: 'Edit', exact: true })).toBeVisible();
    for (const name of ['Change class', 'Add a mouse button', 'Remove a mouse button'])
      await expect(button(page, name)).toBeVisible();
    await expect(page.getByText(/^A copied link or a bookmark holds/)).toBeVisible();
    await expect(page.getByText('View only')).toHaveCount(0);
  });
});
