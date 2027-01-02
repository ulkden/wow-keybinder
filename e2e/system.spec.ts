import AxeBuilder from '@axe-core/playwright';
import { devices, expect, test, type Page } from '@playwright/test';
import { EMPTY_LAYOUT, setClass, type Bindable, type Slot } from '../src/core/layout.ts';
import { encodeLink } from '../src/core/link.ts';
import { expectNothingStored, watchChanges } from './checks.ts';

const BURST: Bindable = { kind: 'macro', name: 'Burst' };
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const command = (page: Page) => button(page, 'Command (Mac only)');
const key = (page: Page, id: string) => page.locator(`[data-key="${id}"]`);

function linkWith(...slots: Slot[]) {
  const bindings = new Map(slots.map((slot) => [slot, BURST]));
  return `./#${encodeLink({ ...setClass(EMPTY_LAYOUT, 8), bindings })}`;
}

async function expectSystem(page: Page, name: 'Windows' | 'Mac') {
  const chosen = page.getByRole('group', { name: 'System' }).locator('[aria-pressed="true"]');
  await expect(chosen).toHaveText([name]);
  await expect(key(page, 'MetaLeft')).toHaveText(name === 'Mac' ? 'Cmd' : 'Win');
}

/** Everything that can be pressed above and on the keyboard, also a hidden button, and the line */
const places = (page: Page) =>
  page
    .locator('.bar button, .slot, .count > button, .line')
    .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().toJSON()));

test.describe('on Windows', () => {
  test.use({ userAgent: devices['Desktop Chrome'].userAgent });

  test('the page starts with the system of the browser, and stores no other', async ({ page }) => {
    await page.goto(linkWith('0:KeyQ'));
    await expectSystem(page, 'Windows');
    await expect(command(page)).toHaveCount(0);
    const address = page.url();
    for (const [name, press] of [
      ['Mac', 'Enter'],
      ['Windows', 'Space'],
      ['Mac', 'Space'],
      ['Mac', 'Enter'], // the chosen one again
    ] as const) {
      await button(page, name).focus();
      await page.keyboard.press(press);
      await expectSystem(page, name);
      await expect(button(page, name)).toBeFocused();
    }
    await expect(command(page)).toBeVisible();
    await expect(key(page, 'MetaRight')).toHaveAccessibleName('Right Cmd');
    await key(page, 'MetaLeft').click();
    await expect(page.locator('.status')).toHaveText(/^Left Cmd is selected/);
    await expect(button(page, 'Undo')).toHaveAttribute('aria-disabled', 'true');
    expect(page.url()).toBe(address);
    await expectNothingStored(page);

    // Another layout in this tab, and another class
    await page.goto(linkWith('0:KeyW'));
    await expect(key(page, 'KeyW')).toHaveAccessibleName('W, macro Burst');
    await expectSystem(page, 'Mac');
    await button(page, 'Change class').click();
    await button(page, 'Druid').click();
    await expectSystem(page, 'Mac');

    await page.reload();
    await expectSystem(page, 'Windows');
  });

  test('a layout with something on Command has the button, until it is gone and Command off', async ({
    page,
  }) => {
    await page.goto(linkWith('0:KeyQ', '8:KeyQ'));
    await expectSystem(page, 'Windows');
    await expect(key(page, 'KeyQ')).toHaveAccessibleName('Q, macro Burst');
    await expect(command(page)).toHaveAttribute('aria-pressed', 'false');
    await command(page).click();
    await expect(key(page, 'KeyQ')).toHaveAccessibleName('Command+Q, macro Burst');
    await expect(page.locator('.noted')).toHaveCount(0);

    // The last one goes: the layer stays until Command is turned off.
    await key(page, 'KeyQ').focus();
    await page.keyboard.press('Delete');
    const empty = 'Command+Q, empty, plain key: macro Burst';
    await expect(key(page, 'KeyQ')).toHaveAccessibleName(empty);
    const address = page.url();
    await button(page, 'Windows').click(); // the chosen one again
    await key(page, 'KeyQ').focus();
    await page.keyboard.press('Delete');
    await expect(key(page, 'KeyQ')).toHaveAccessibleName(empty);
    expect(page.url()).toBe(address);
    await expect(command(page)).toHaveAttribute('aria-pressed', 'true');
    await command(page).focus();
    const before = await places(page);
    // Held. With a third one, Alt would go on and off again.
    for (let i = 0; i < 2; i++) await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    await expect(command(page)).toHaveCount(0);
    await expect(button(page, 'Alt')).toBeFocused();
    await expect(button(page, 'Alt')).toHaveAttribute('aria-pressed', 'false');
    expect(await places(page)).toEqual(before);

    // An undo brings the button back, but not the layer.
    await button(page, 'Undo').click();
    await expect(command(page)).toHaveAttribute('aria-pressed', 'false');
    await expect(key(page, 'KeyQ')).toHaveAccessibleName('Q, macro Burst');
  });

  test('the switch is there for a layout of an unknown game', async ({ page }) => {
    await page.goto(`./#${encodeLink({ ...EMPTY_LAYOUT, game: 2 })}`);
    await button(page, 'Mac').click();
    await expectSystem(page, 'Mac');
  });
});

test('going to Windows turns Command off if nothing is on it, and keeps the rest', async ({
  page,
}) => {
  await page.goto(linkWith('0:KeyQ'));
  for (const name of ['Shift', 'Ctrl', 'Alt']) await button(page, name).click();
  await command(page).click();
  await key(page, 'KeyQ').click();
  await button(page, 'Windows').click();
  await expect(command(page)).toHaveCount(0);
  const rest = 'Shift+Ctrl+Alt+Q';
  await expect(key(page, 'KeyQ')).toHaveAccessibleName(`${rest}, empty, plain key: macro Burst`);
  await expect(page.locator('.status')).toHaveText(`${rest} is selected. Choose what goes on it.`);
  await button(page, 'Mac').click();
  await expect(command(page)).toHaveAttribute('aria-pressed', 'false');

  // With something on it, the layer stays.
  await page.goto(linkWith('8:KeyE'));
  await command(page).click();
  await button(page, 'Windows').click();
  await expect(command(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(key(page, 'KeyE')).toHaveAccessibleName('Command+E, macro Burst');
});

for (const width of [1280, 1024, 320]) {
  test(`the switch moves nothing, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 });
    await page.goto(linkWith('0:KeyQ', '0:Space'));
    await button(page, 'Ctrl').click();
    await key(page, 'Space').focus(); // its line is longer on a Mac
    // The room that the line keeps is measured after the next frame, which can be late.
    const line = page.locator('p.line');
    await expect
      .poll(() =>
        line.evaluate((one: HTMLElement) => parseFloat(one.style.minHeight) === one.offsetHeight),
      )
      .toBe(true);
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    const before = await places(page);
    for (const name of ['Windows', 'Mac']) {
      await button(page, name).evaluate((one) => (one as HTMLElement).click());
      await expect(button(page, name)).toHaveAttribute('aria-pressed', 'true');
      expect(await places(page), name).toEqual(before);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    }
    const sideways = await page.evaluate(() => {
      const { scrollWidth, clientWidth } = document.documentElement;
      return scrollWidth - clientWidth;
    });
    expect(sideways).toBeLessThanOrEqual(0);
  });
}

test('the switch changes only what depends on the system', async ({ page }) => {
  await page.goto(linkWith('0:KeyQ'));
  // The abilities have loaded, or filling the menu would count as a change.
  await expect(page.locator('h4').first()).toBeAttached();
  const changes = await watchChanges(page);
  await button(page, 'Windows').click();
  await expectSystem(page, 'Windows');
  const windows = [
    'Left Win, Windows: opens the Start menu',
    'Right Win, Windows: opens the Start menu',
  ];
  const print = 'Print Screen, Windows: takes a screenshot';
  expect([...new Set(await changes.jsonValue())].sort()).toEqual(
    [
      'Windows aria-pressed',
      'Mac aria-pressed',
      'Command (Mac only) class',
      ...[...windows, print].flatMap((name) => [`${name} aria-label`, `${name} class`]),
      ...windows.map((name) => `${name} characterData`),
    ].sort(),
  );
});

test('Tab goes over the switch, and over Command only where it shows', async ({
  page,
  browserName,
}) => {
  test.skip(browserName === 'webkit', "WebKit on macOS doesn't tab to buttons");
  await page.goto(linkWith());
  await button(page, 'Change class').focus();
  for (const name of ['Windows', 'Mac']) {
    await page.keyboard.press('Tab');
    await expect(button(page, name)).toBeFocused();
  }
  for (const [system, next] of [
    ['Mac', command(page)],
    ['Windows', button(page, 'Undo')],
  ] as const) {
    await button(page, system).click();
    await button(page, 'Alt').focus();
    await page.keyboard.press('Tab');
    await expect(next).toBeFocused();
  }
});
