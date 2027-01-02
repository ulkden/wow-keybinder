import AxeBuilder from '@axe-core/playwright';
import { devices, expect, test, type Locator, type Page } from '@playwright/test';
import { KEYS } from '../src/core/keys.ts';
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
const line = (page: Page) => page.locator('p.line');
const sideways = (page: Page) =>
  page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement;
    return scrollWidth - clientWidth;
  });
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
      expect(await sideways(page)).toBeLessThanOrEqual(0);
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

/** The longest name on every key, and what the line says about Q with all four modifiers */
const LONGEST = 'EZ and SAF Field Transporter: Mt. Hyjal';
const LONG_LINE = `Shift+Ctrl+Alt+Command+Q, empty, plain key: ${LONGEST}`;
const FULL = encodeLink({
  ...setClass(EMPTY_LAYOUT, 8),
  bindings: new Map<Slot, Bindable>([
    ...KEYS.map((id): [Slot, Bindable] => [slotOf(0, id), { kind: 'item', id: 260821 }]),
    [slotOf(8, 'KeyA'), macro('Burst')], // for the Command button
  ]),
});
const MODIFIERS = ['Shift', 'Ctrl', 'Alt', 'Command (Mac only)'];

/** Browsers work out positions in fractions, and can be off by less than this, in px. */
const NOISE = 0.01;

/** Its sides in the window, in px */
const sides = (one: Locator) =>
  one.evaluate((element) => {
    const { top, bottom, left, right } = element.getBoundingClientRect();
    return { top, bottom, left, right };
  });
const toMiddle = (one: Locator) =>
  one.evaluate((element) => element.scrollIntoView({ block: 'center', inline: 'center' }));

test.describe('reading by touch', () => {
  test.use(PHONE);

  for (const [width, height] of [
    [320, 568],
    [390, 664],
    [750, 342],
  ] as const) {
    test(`the line is in view at ${width} x ${height}`, async ({ page }, testInfo) => {
      const inWindow = async () => {
        const { top, bottom } = await sides(line(page));
        expect(top).toBeGreaterThanOrEqual(0);
        expect(bottom).toBeLessThanOrEqual(height + NOISE);
      };
      const q = key(page, 'KeyQ');
      await page.setViewportSize({ width, height });
      await open(page, FULL);
      await toMiddle(q);
      await expect(line(page)).toHaveText('Tap a key to read it in full.');
      await inWindow();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.screenshot({ path: testInfo.outputPath(`hint-${width}.png`) });
      await q.tap();
      await expect(line(page)).toHaveText(`Q, ${LONGEST}`);
      await inWindow();

      for (const name of MODIFIERS) await button(page, name).tap();
      await expect(line(page)).toHaveText(LONG_LINE);
      await page.evaluate(() => scrollTo(0, 0));
      const modifiers = page.getByRole('group', { name: 'Modifiers' });
      expect((await sides(line(page))).top).toBeGreaterThan((await sides(modifiers)).bottom);
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      const { top, bottom } = await sides(line(page));
      expect(top).toBeGreaterThan((await sides(key(page, 'Space'))).bottom);
      expect(top).toBeGreaterThan((await sides(key(page, 'M1'))).bottom);
      expect(bottom).toBeLessThanOrEqual((await sides(page.locator('footer'))).top);
      await page.screenshot({ path: testInfo.outputPath(`end-${width}.png`) });
      await toMiddle(q);
      await inWindow();
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.screenshot({ path: testInfo.outputPath(`longest-${width}.png`) });
    });

    test(`the line covers no focused key at ${width} x ${height}`, async ({
      page,
      browserName,
    }) => {
      await page.setViewportSize({ width, height });
      await open(page, FULL);
      for (const name of MODIFIERS) await button(page, name).tap();
      const isClear = async () => {
        const focused = page.locator('.slot:focus-visible');
        await expect(line(page)).toContainText(LONGEST);
        const name = await focused.getAttribute('aria-label');
        await expect(line(page)).toHaveText(name!);
        const ring = (await sides(focused)).bottom + 6;
        expect(ring, name!).toBeLessThanOrEqual((await sides(line(page))).top);
      };
      const press = async (name: string, times: number) => {
        for (let i = 0; i < times; i++) {
          await page.keyboard.press(name);
          await isClear();
        }
      };
      await key(page, 'Escape').press('ArrowRight');
      await isClear();
      await press('ArrowDown', 5);
      await press('ArrowRight', 3);
      if (browserName === 'webkit')
        await key(page, 'M1').focus(); // on macOS, Tab skips buttons
      else await page.keyboard.press('Tab');
      await expect(key(page, 'M1')).toBeFocused();
      await isClear();
      await press('ArrowRight', 3);
      await key(page, 'Escape').focus();
      await page.evaluate(() => scrollTo(0, 0));
      await press('ArrowDown', 3);
    });
  }

  test('a tap moves no key, also just above the line', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, FULL);
    for (const name of MODIFIERS) await button(page, name).tap();
    const z = key(page, 'KeyZ');
    const { top } = await sides(line(page));
    await page.evaluate((by) => scrollBy(0, by), Math.ceil((await sides(z)).bottom - top));
    const before = await sides(z);
    expect(Math.abs(before.bottom - top)).toBeLessThanOrEqual(1 + NOISE);
    // Not `z.tap()`: with it, Playwright scrolls in Chromium
    await page.touchscreen.tap(before.left + 20, before.top + 8);
    await expect(line(page)).toHaveText(LONG_LINE.replace('+Q', '+Z'));
    const after = await sides(z);
    for (const side of ['top', 'bottom', 'left', 'right'] as const)
      expect(Math.abs(after[side] - before[side]), side).toBeLessThan(NOISE);
  });

  test('after a long text, a short one takes as little room as before', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, FULL);
    const height = async () => {
      const { top, bottom } = await sides(line(page));
      return bottom - top;
    };
    const before = await height(); // of the hint, in one line
    for (const name of MODIFIERS) await button(page, name).tap();
    await key(page, 'KeyQ').tap();
    await expect(line(page)).toHaveText(LONG_LINE);
    expect(await height()).toBeGreaterThan(before + 40); // two lines more
    for (const name of ['Shift', 'Ctrl', 'Alt']) await button(page, name).tap();
    await key(page, 'KeyA').tap();
    await expect(line(page)).toHaveText('Command+A, macro Burst');
    expect(Math.abs((await height()) - before)).toBeLessThan(NOISE);
  });

  test('the line keeps its key until another is tapped, and a swipe changes nothing', async ({
    page,
  }) => {
    await open(page, LAYERED);
    const says = (text: string) => expect(line(page)).toHaveText(text);
    await key(page, 'KeyQ').tap();
    await says('Q, macro Plain');
    await button(page, 'Shift').tap();
    await says('Shift+Q, macro Burst');
    await key(page, 'KeyR').tap();
    await says('Shift+R, empty');
    await expect(key(page, 'KeyR')).toHaveAccessibleName('Shift+R');
    await key(page, 'MetaLeft').tap();
    await says('Shift+Left Win, empty');
    await button(page, 'Mac').tap();
    await says('Shift+Left Cmd, empty');
    await key(page, 'M1').tap();
    await button(page, 'Ctrl').tap();
    await button(page, 'Shift').tap();
    await says('Ctrl+M1, empty, macOS: refused by the game');
    for (const [type, clientX] of [
      ['pointermove', 10],
      ['pointermove', 20],
      ['pointerleave', 30],
    ] as const)
      await key(page, 'KeyQ').dispatchEvent(type, { pointerType: 'touch', clientX, bubbles: true });
    await says('Ctrl+M1, empty, macOS: refused by the game');
  });

  test('a finger reaches every key and control', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, LAYERED);
    const small = await page.locator('button:visible').evaluateAll((all) =>
      all.flatMap((one) => {
        const { width, height } = one.getBoundingClientRect();
        return width >= 24 && height >= 24 ? [] : [one.textContent];
      }),
    );
    expect(small).toEqual([]);
    const q = (await key(page, 'KeyQ').boundingBox())!;
    expect(Math.abs(q.width - 40), 'width').toBeLessThan(NOISE);
    expect(Math.abs(q.height - 40), 'height').toBeLessThan(NOISE);
    const covered = await page.locator('.slot').evaluateAll((all) =>
      all.flatMap((one) => {
        one.scrollIntoView({ block: 'center', inline: 'center' });
        const { x, y, width, height } = one.getBoundingClientRect();
        const hit = document.elementFromPoint(x + width / 2, y + height / 2);
        return one.contains(hit) ? [] : [one.ariaLabel];
      }),
    );
    expect(covered).toEqual([]);
    await expect(page.locator('.slot')).toHaveCount(104 + 7);
  });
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
