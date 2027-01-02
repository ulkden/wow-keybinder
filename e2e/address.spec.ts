import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { expectNothingStored, watchForProblems } from './checks.ts';

/** Every kind of assignment, and on U and I what this page doesn't know */
const LINK = 'BBIFRJwyIgB8W0COqDIAjUJ1cnN0CKeMR8A9uayf8MQEBUzkla6MA';
const KEYS = [
  'Page Up, Action Button 1',
  'Q, Fireball (Rank 4)',
  'W, Fireball (Rank 12)',
  'E, Action Bar 2 Button 12',
  'R, Skull',
  'T, macro Burst',
  'Y, macro <b>',
  'U, unknown assignment',
  'I, unknown assignment',
  'O, Eureka!',
];
/** The Mage with one spell, on Q */
const SMALL = 'BBIFFOEBQ';
const REFUSED = "This link can't be opened";
const START_NEW = 'Start a new layout';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const entry = (page: Page, name: string) =>
  page.getByRole('listitem').getByRole('button', { name, exact: true });
/** By its id, whatever is on it and whatever layer shows */
const key = (page: Page, id: string) => page.locator(`[data-key="${id}"]`);
const heading = (page: Page) => page.getByRole('heading', { level: 2 });
const says = (page: Page, text: string | RegExp) =>
  expect(page.locator('.bar').getByRole('status')).toHaveText(text);
/** What a drag shows beside the mouse */
const label = (page: Page) => page.locator('main > .panel[aria-hidden="true"]');
/** What the page says about the parts of a link that it doesn't know */
const note = (page: Page) => page.locator('.columns p.panel');
const ABOUT_ASSIGNMENTS =
  'A "?" on a key is an assignment that this page doesn\'t know. All of it stays in the link. ' +
  'A reload may bring a newer version of this page that knows it. If not, the link may be old or damaged.';
const steps = (page: Page) => page.evaluate(() => history.length);
/** What is on the keys of the layer that the page shows */
const assigned = (page: Page) =>
  page.locator('.slot:has(.assigned)').evaluateAll((all) => all.map((one) => one.ariaLabel));
const expectKeys = (page: Page, names: string[]) =>
  expect.poll(async () => (await assigned(page)).sort()).toEqual([...names].sort());
const expectHash = (page: Page, hash: string) =>
  expect.poll(() => page.evaluate(() => location.hash)).toBe(hash);

/** Loads the page. Without the empty page before it, only the fragment could change. */
async function open(page: Page, text: string) {
  await page.goto('about:blank');
  await page.goto(`./#${text}`);
}

/** The page has started anew with `LINK`, after a change of the address. */
async function expectNewStart(page: Page) {
  await expect(heading(page)).toHaveText('Mage');
  await expectKeys(page, KEYS);
  await expect(heading(page)).toBeFocused();
  await expect(button(page, 'Undo')).toHaveAttribute('aria-disabled', 'true');
  await says(page, /^Choose a key, then/);
  await expect(page.locator('[aria-pressed="true"]:not([aria-label="System"] > *)')).toHaveCount(0);
}

test('a link opens its layout, and stays as it is', async ({ page, baseURL }) => {
  const problems = watchForProblems(page, baseURL);
  await open(page, LINK);
  await expect(heading(page)).toHaveText('Mage');
  await expectKeys(page, KEYS);
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  await expect(page.locator('b')).toHaveCount(0);
  await expectHash(page, `#${LINK}`);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await expectNothingStored(page);
  expect(problems).toEqual([]);

  await open(page, 'BBIFFPKCm0vDoysrcQNjK6OjK5OZCA');
  await expectKeys(page, ['Q, macro Sixteen letters!']);
});

test('without a class, the class page comes first', async ({ page }) => {
  for (const address of ['./', './#', './#BBAFFOEBQ']) {
    await page.goto('about:blank');
    await page.goto(address);
    await expect(heading(page)).toHaveText('Choose your class');
  }
  await button(page, 'Mage').click();
  await expectKeys(page, ['Q, Fireball (Rank 1)']);
});

test('another address, Back and Forward each start the page anew', async ({ page }) => {
  await open(page, SMALL);
  await button(page, 'Add a mouse button').click(); // a step to undo
  await page.goto(`./#${LINK}`);
  await expectNewStart(page);
  await button(page, 'Add a mouse button').click();
  await page.goBack();
  await expectKeys(page, ['Q, Fireball (Rank 1)']);
  const count = page.getByRole('status').filter({ hasText: 'Mouse buttons' });
  await expect(count).toHaveText('Mouse buttons: 6'); // the edit from before
  await expect(heading(page)).toBeFocused();
  await expect(button(page, 'Undo')).toHaveAttribute('aria-disabled', 'true');
  await page.goForward();
  await expectNewStart(page);
});

const UNDER_WAY: Record<string, (page: Page) => Promise<void>> = {
  'a selected key, on another layer': async (page) => {
    await button(page, 'Shift').click();
    await key(page, 'KeyA').click();
    await says(page, /^Shift\+A is selected/);
  },
  'a waiting swap': async (page) => {
    await key(page, 'KeyQ').click();
    await button(page, 'Swap').click();
    await says(page, 'Choose the key that swaps with Q.');
  },
  '"Change class"': async (page) => {
    await button(page, 'Change class').click();
    await expect(heading(page)).toHaveText('Choose your class');
  },
  'a drag': async (page) => {
    await key(page, 'KeyQ').hover();
    await page.mouse.down();
    await key(page, 'KeyA').hover();
    await expect(label(page)).toHaveText('Swap Q and A');
  },
  'the dialog for a macro': async (page) => {
    await key(page, 'KeyA').click();
    await page.getByRole('searchbox').fill('macro');
    await entry(page, 'Macro').click();
    await page.locator('dialog').getByRole('textbox').fill('Late');
  },
};
for (const [name, begin] of Object.entries(UNDER_WAY)) {
  test(`another address ends ${name}`, async ({ page }) => {
    const errors: Error[] = [];
    page.on('pageerror', (error) => errors.push(error));
    await open(page, SMALL);
    await expectKeys(page, ['Q, Fireball (Rank 1)']);
    await begin(page);
    await page.goto(`./#${LINK}`);
    await expectNewStart(page);
    await expect(page.locator('dialog')).toHaveCount(0);
    await expect(label(page)).toHaveCount(0);

    await page.mouse.up(); // for the drag; elsewhere nothing is held
    await key(page, 'KeyS').hover();
    await expectNewStart(page);
    await key(page, 'KeyS').click();
    await says(page, 'S is selected. Choose what goes on it.');
    expect(errors).toEqual([]);
  });
}

test('a refused link says why, and stays', async ({ page }) => {
  for (const [text, reason] of [
    ['BBAFB', 'Part of it may be missing'],
    ['BBAFAA', 'Part of it may be missing'],
    ['CBAFA', 'It was made by a newer version'],
  ] as const) {
    await open(page, text);
    for (const again of [true, false]) {
      await expect(heading(page)).toHaveText(REFUSED);
      await expect(page.getByText(reason)).toBeVisible();
      await expectHash(page, `#${text}`);
      if (again) await page.reload();
    }
  }
});

test('a refused link causes no problem of its own', async ({ page, baseURL }) => {
  const problems = watchForProblems(page, baseURL);
  await open(page, 'BBAFB');
  await expect(heading(page)).toHaveText(REFUSED);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await expectNothingStored(page);
  expect(problems).toEqual([]);
});

for (const way of ['click', 'Enter', 'Space']) {
  test(`"${START_NEW}" by ${way}, and Back`, async ({ page }) => {
    await open(page, 'BBAFB');
    const before = await steps(page);
    if (way === 'click') await button(page, START_NEW).click();
    else await button(page, START_NEW).press(way);
    await expect(heading(page)).toHaveText('Choose your class');
    await expect(heading(page)).toBeFocused();
    await expectHash(page, '');
    expect(await steps(page)).toBe(before + 1);
    await page.goBack();
    await expect(heading(page)).toHaveText(REFUSED);
    await expectHash(page, '#BBAFB');
  });
}

test(`a double click on "${START_NEW}" chooses no class`, async ({ page }) => {
  await open(page, 'BBAFB');
  const box = (await button(page, START_NEW).boundingBox())!;
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.click(at.x, at.y);
  await expect(heading(page)).toHaveText('Choose your class');
  const isClass = ({ x, y }: typeof at) => !!document.elementFromPoint(x, y)?.closest('li > .row');
  expect(await page.evaluate(isClass, at)).toBe(true); // so the second click does hit one
  await page.mouse.down({ clickCount: 2 });
  await page.mouse.up({ clickCount: 2 });
  await page.waitForTimeout(300); // for a class that shouldn't be chosen
  await expect(heading(page)).toHaveText('Choose your class');
});

test('an unknown class can be kept, and an unknown game only looked at', async ({ page }) => {
  await open(page, 'BB_BIAAA_____-A');
  await expect(heading(page)).toHaveText('Unknown class');
  await button(page, 'Change class').click();
  await button(page, 'Cancel').click();
  await expect(heading(page)).toHaveText('Unknown class');

  await open(page, 'BCIFFOEBQ');
  await expect(heading(page)).toHaveText('Unknown class');
  await expect(page.getByRole('searchbox')).toHaveCount(0);
  await key(page, 'KeyQ').focus();
  for (const name of ['Delete', 'Backspace']) {
    await page.keyboard.press(name);
    await page.waitForTimeout(300); // for a page that shouldn't go back
    expect(await assigned(page)).toEqual(['Q, unknown assignment']);
  }
});

test('an unknown assignment is swapped, cleared and replaced like any other', async ({ page }) => {
  await open(page, LINK);
  await expectKeys(page, KEYS);
  const others = KEYS.filter((name) => !/^[UI],/.test(name));
  await key(page, 'KeyU').click();
  await button(page, 'Swap').click();
  await key(page, 'KeyA').click();
  await expectKeys(page, [...others, 'A, unknown assignment', 'I, unknown assignment']);
  await key(page, 'KeyA').press('Delete');
  await expectKeys(page, [...others, 'I, unknown assignment']);
  await key(page, 'KeyI').click();
  await page.getByRole('searchbox').fill('eureka');
  await entry(page, 'Eureka!').click();
  await expectKeys(page, [...others, 'I, Eureka!']);
});

test('with nothing to take back, "Undo" does nothing', async ({ page }) => {
  await open(page, SMALL);
  await key(page, 'KeyA').click();
  await button(page, 'Undo').click({ force: true }); // it is `aria-disabled`
  await key(page, 'KeyA').focus();
  for (const keys of ['Control+z', 'Meta+z']) await page.keyboard.press(keys);
  await says(page, 'A is selected. Choose what goes on it.');
  await expectKeys(page, ['Q, Fireball (Rank 1)']);
});

test('of 40 mouse buttons the page shows 20', async ({ page }) => {
  const count = page.getByRole('status').filter({ hasText: 'Mouse buttons' });
  await open(page, 'BBIoA');
  await expect(count).toHaveText('Mouse buttons: 20');
  await button(page, 'Add a mouse button').click({ force: true }); // it is `aria-disabled`
  await expect(count).toHaveText('Mouse buttons: 20');
  await expect(button(page, 'Undo')).toHaveAttribute('aria-disabled', 'true');
  await expectHash(page, '#BBIoA');
  await button(page, 'Remove a mouse button').click();
  await expect(count).toHaveText('Mouse buttons: 19');
  await expectHash(page, '#BBITA');
});

test('a note says what the page does not know in a link', async ({ page, baseURL }) => {
  const problems = watchForProblems(page, baseURL);
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, 'B___NThAUOf-W6oAgT_RVBldMr8Ro');
  await expect(note(page)).toHaveText(
    "This page doesn't know the game of this layout, so it can only be looked at. " +
      'A "?" on a key is an assignment that this page doesn\'t know. ' +
      "2 assignments are on keys that this page doesn't have. " +
      'The layout has 63 mouse buttons, and this page shows 20. All of it stays in the link. ' +
      'A reload may bring a newer version of this page that knows it. ' +
      'If not, the link may be old or damaged.',
  );
  const box = (await note(page).boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  const sideways = await page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement;
    return scrollWidth - clientWidth;
  });
  expect(sideways).toBeLessThanOrEqual(0);
  expect(await note(page).evaluate((one) => one.closest('[aria-live], [role]'))).toBeNull();
  // No Tab stop, and nothing in it is one
  expect(await note(page).evaluate((one) => [one.tabIndex, one.childElementCount])).toEqual([
    -1, 0,
  ]);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(problems).toEqual([]);

  await open(page, SMALL);
  await expectKeys(page, ['Q, Fireball (Rank 1)']); // so the names are loaded
  await expect(note(page)).toHaveCount(0);
  await expect(page.locator('.columns > *')).toHaveCount(2); // the menu and the keyboard, no empty room
});

test('the note comes when a hidden mouse button with a "?" shows', async ({ page }) => {
  await open(page, 'BBIFF8hToR-A');
  await page.getByRole('heading', { level: 4 }).first().waitFor(); // so the names are loaded
  for (let count = 6; count <= 8; count++) await button(page, 'Add a mouse button').click();
  await expect(note(page)).toHaveCount(0);
  await button(page, 'Add a mouse button').click();
  await expect(page.locator('.slot:has(.assigned)')).toHaveAccessibleName(/unknown assignment/);
  await expect(note(page)).toHaveText(ABOUT_ASSIGNMENTS);
});

test('the note goes with the last "?", and comes back with it', async ({ page }) => {
  await open(page, 'BBIFFP0AP8');
  await expect(note(page)).toHaveText(ABOUT_ASSIGNMENTS);
  await key(page, 'KeyQ').press('Delete');
  await expect(note(page)).toHaveCount(0);
  await button(page, 'Undo').click();
  await expect(note(page)).toHaveText(ABOUT_ASSIGNMENTS);
});

/** Where the keyboard, the mouse row and the end of the menu are in the window */
const places = (page: Page) =>
  page.evaluate(() =>
    ['[data-key="KeyQ"]', '[data-key="M1"]', 'section .row'].map((selector) => {
      const { x, y } = [...document.querySelectorAll(selector)].at(-1)!.getBoundingClientRect();
      return [selector, Math.round(x), Math.round(y)];
    }),
  );
/** Clicks where the button is now. `locator.click()` would follow it. */
async function clickInPlace(page: Page, name: string, counts: number[]) {
  const box = (await button(page, name).boundingBox())!;
  const count = page.getByRole('status').filter({ hasText: 'Mouse buttons' });
  for (const expected of counts) {
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(count).toHaveText(`Mouse buttons: ${expected}`);
  }
}

test('nothing moves when the note comes, so clicks in one place all hit "+"', async ({ page }) => {
  await open(page, 'BBIFF8hToR-A');
  await key(page, 'KeyC').click();
  await page.getByRole('searchbox').fill('eureka');
  await entry(page, 'Eureka!').click();
  await page.getByRole('searchbox').fill('skull');
  await entry(page, 'Skull').click();
  const before = await places(page);
  await clickInPlace(page, 'Add a mouse button', [6, 7, 8, 9, 10]);
  await expect(note(page)).toHaveText(ABOUT_ASSIGNMENTS);
  expect(await places(page)).toEqual(before);
  await expectKeys(page, ['C, Eureka!', 'M9, unknown assignment']);
  await says(page, 'Skull is selected. Choose a key.');
  await clickInPlace(page, 'Remove a mouse button', [9, 8]);
  await expect(note(page)).toHaveCount(0);
  expect(await places(page)).toEqual(before);
});

test("the note's arrival doesn't move the menu's list", async ({ page }) => {
  await open(page, 'BBIFF8hToR-A');
  await page.getByRole('heading', { level: 4 }).first().waitFor(); // so the names are loaded
  await clickInPlace(page, 'Add a mouse button', [6, 7, 8]);
  for (const name of ['Racials', 'Consumables', 'Gear']) await button(page, name).click();
  const scrolled = await page.locator('.list').evaluate((list) => {
    list.scrollTop = list.scrollHeight;
    return list.scrollTop;
  });
  expect(scrolled).toBeGreaterThan(100);
  const before = await places(page);
  await clickInPlace(page, 'Add a mouse button', [9]);
  await expect(note(page)).toHaveText(ABOUT_ASSIGNMENTS);
  expect(await places(page)).toEqual(before);
});

test('nothing moves when the note brings a scrollbar that takes up space', async ({
  playwright,
  browserName,
  baseURL,
}) => {
  test.skip(browserName !== 'chromium', 'only Chromium can be told to show its scrollbars');
  const browser = await playwright.chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
  try {
    // At this width, 15 px less can wrap the bar above the keyboard.
    const viewport = { width: 1182, height: 1200 };
    const page = await browser.newPage({ baseURL: baseURL!, viewport });
    await open(page, 'BBIFF8hToR-A');
    await page.getByRole('heading', { level: 4 }).first().waitFor(); // so the names are loaded
    // High enough for the page, but not with the note
    const { y, height } = (await page.locator('footer').boundingBox())!;
    await page.setViewportSize({ ...viewport, height: Math.ceil(y + height) + 40 });
    const root = () =>
      page.evaluate(() => {
        const { clientHeight, scrollHeight } = document.documentElement;
        return { width: document.body.clientWidth, scrolls: scrollHeight > clientHeight };
      });
    const { width, scrolls } = await root();
    expect(scrolls).toBe(false);
    const before = await places(page);
    await clickInPlace(page, 'Add a mouse button', [6, 7, 8, 9]);
    await expect(note(page)).toHaveText(ABOUT_ASSIGNMENTS);
    expect(await root()).toEqual({ width, scrolls: true });
    expect(width).toBeLessThan(viewport.width); // or this browser's scrollbar takes up no space
    expect(await places(page)).toEqual(before);
  } finally {
    await browser.close();
  }
});

// At 320 px the mouse row has a line of its own with any number of buttons.
for (const [what, link, more, counts, after] of [
  ['goes', 'BBIFF8hToR-A', [6, 7, 8, 9, 10], [9, 8, 7, 6, 5], 0],
  ['gets shorter', 'BBIoFP0AP8', [], [19, 18, 17], 1],
] as const) {
  test(`at the end of the page, nothing moves when the note ${what}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, link);
    await page.getByRole('heading', { level: 4 }).first().waitFor(); // so the names are loaded
    await button(page, 'Add a mouse button').scrollIntoViewIfNeeded();
    await clickInPlace(page, 'Add a mouse button', [...more]);
    await expect(note(page)).toContainText('A "?" on a key');
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    const long = (await note(page).boundingBox())!.height;
    const before = await places(page);
    await clickInPlace(page, 'Remove a mouse button', [...counts]);
    await expect(note(page)).toHaveCount(after);
    if (after) expect((await note(page).boundingBox())!.height).toBeLessThan(long);
    expect(await places(page)).toEqual(before);
  });
}

const mouseCount = (page: Page) => page.getByRole('status').filter({ hasText: 'Mouse buttons' });
const hashOf = (page: Page) => page.evaluate(() => location.hash);
async function search(page: Page, text: string, name: string) {
  await page.getByRole('searchbox').fill(text);
  return entry(page, name);
}
/** Reads and empties the list of writes to the address. Call `countWrites` before the page loads. */
const writes = (page: Page) => page.evaluate(() => (window as unknown as Writes).writes.splice(0));
type Writes = { writes: string[] };
const countWrites = (page: Page) =>
  page.addInitScript(() => {
    const seen: string[] = ((window as unknown as Writes).writes = []);
    for (const name of ['pushState', 'replaceState'] as const) {
      const call = history[name].bind(history);
      history[name] = (...args) => {
        seen.push(name);
        call(...args);
      };
    }
  });

/** Each starts from the address that the one before it has left, the first from none. */
const EDITS: [
  name: string,
  edit: (page: Page) => Promise<void>,
  keys: string[],
  buttons: number,
  link: string,
][] = [
  ['a class', (page) => button(page, 'Mage').click(), [], 5, 'BBIFA'],
  [
    'an assignment by click',
    async (page) => {
      await key(page, 'KeyQ').click();
      await (await search(page, 'fireball 1', 'Fireball Rank 1')).click();
    },
    ['Q, Fireball (Rank 1)'],
    5,
    SMALL,
  ],
  [
    'an assignment by keyboard',
    async (page) => {
      await key(page, 'KeyW').press('Enter');
      await (await search(page, 'skull', 'Skull')).press('Enter');
    },
    ['Q, Fireball (Rank 1)', 'W, Skull'],
    5,
    'BBIFInCAoMgA',
  ],
  [
    'an assignment by drag',
    async (page) => {
      await (await search(page, 'eureka', 'Eureka!')).hover();
      await page.mouse.down();
      await key(page, 'KeyE').hover();
      await expect(label(page)).toHaveText('Eureka! on E');
      await page.mouse.up();
    },
    ['Q, Fireball (Rank 1)', 'W, Skull', 'E, Eureka!'],
    5,
    'BBIFKnCAoMgAVM5KQ',
  ],
  [
    'a macro',
    async (page) => {
      await key(page, 'KeyW').click();
      await (await search(page, 'macro', 'Macro')).click();
      await page.locator('dialog').getByRole('textbox').fill('Burst');
      await page.keyboard.press('Enter');
    },
    ['Q, Fireball (Rank 1)', 'W, macro Burst', 'E, Eureka!'],
    5,
    'BBIFKnCAoRqE6uTm6AKmclI',
  ],
  [
    'a swap',
    async (page) => {
      await key(page, 'KeyQ').click();
      await button(page, 'Swap').click();
      await key(page, 'KeyA').click();
    },
    ['A, Fireball (Rank 1)', 'W, macro Burst', 'E, Eureka!'],
    5,
    'BBIFKoRqE6uTm6AKmclKMICg',
  ],
  [
    'clearing a key',
    (page) => key(page, 'KeyW').press('Delete'),
    ['A, Fireball (Rank 1)', 'E, Eureka!'],
    5,
    'BBIFIoipnJSjCAo',
  ],
  [
    '"+"',
    (page) => button(page, 'Add a mouse button').click(),
    ['A, Fireball (Rank 1)', 'E, Eureka!'],
    6,
    'BBIGIoipnJSjCAo',
  ],
  [
    '"−", twice',
    async (page) => {
      for (let i = 0; i < 2; i++) await button(page, 'Remove a mouse button').click();
    },
    ['A, Fireball (Rank 1)', 'E, Eureka!'],
    4,
    'BBIEIoipnJSjCAo',
  ],
  [
    'Undo, after two edits',
    async (page) => {
      await key(page, 'KeyE').press('Delete');
      await key(page, 'KeyA').press('Delete');
      await button(page, 'Undo').click();
    },
    ['A, Fireball (Rank 1)'],
    4,
    'BBIEFdCAo',
  ],
  ['Reset', (page) => button(page, 'Reset').click(), [], 5, 'BBIFA'],
];

for (const [index, [name, edit, keys, buttons, link]] of EDITS.entries()) {
  test(`the address holds the layout after ${name}, and a refresh shows it`, async ({
    page,
    baseURL,
  }) => {
    const problems = watchForProblems(page, baseURL);
    await open(page, EDITS[index - 1]?.[4] ?? '');
    const before = await steps(page);
    await edit(page);
    await expectKeys(page, keys);
    expect(await hashOf(page)).toBe(`#${link}`);
    expect(await steps(page)).toBe(name === 'Reset' ? before + 1 : before);
    expect(await page.evaluate(() => history.state as unknown)).toBeNull();

    await page.reload();
    await expect(heading(page)).toHaveText('Mage');
    await expectKeys(page, keys);
    await expect(mouseCount(page)).toHaveText(`Mouse buttons: ${buttons}`);
    expect(await hashOf(page)).toBe(`#${link}`);
    await expectNothingStored(page);
    // A refresh asks whether the files have changed, and 304 says no.
    expect(problems.filter((problem) => !problem.startsWith('304 '))).toEqual([]);
  });
}

test('an edit writes once, a drag at its drop, and all else nothing', async ({ page }) => {
  await countWrites(page);
  await open(page, SMALL);
  await expectKeys(page, ['Q, Fireball (Rank 1)']);

  await key(page, 'KeyQ').hover();
  await page.mouse.down();
  for (const [id, text] of [
    ['KeyA', 'Swap Q and A'],
    ['KeyS', 'Swap Q and S'],
  ] as const) {
    await key(page, id).hover();
    await expect(label(page)).toHaveText(text);
  }
  expect(await writes(page)).toEqual([]);
  await page.mouse.up();
  await expectKeys(page, ['S, Fireball (Rank 1)']);
  expect(await writes(page)).toEqual(['replaceState']);

  await button(page, 'Shift').click();
  await button(page, 'Shift').click();
  await key(page, 'KeyS').click();
  await (await search(page, 'fireball 1', 'Fireball Rank 1')).click(); // it is there already
  await says(page, 'Fireball (Rank 1) is on S.');
  await key(page, 'KeyA').press('Delete'); // it is empty
  await button(page, 'Change class').click();
  await button(page, 'Cancel').click();
  await button(page, 'Change class').click();
  await button(page, 'Mage').click(); // the same class
  await expect(heading(page)).toHaveText('Mage');
  expect(await writes(page)).toEqual([]);

  await button(page, 'Undo').click();
  await button(page, 'Reset').click();
  expect(await writes(page)).toEqual(['replaceState', 'pushState']);
});

test('after Reset, Back shows the old layout and Forward the empty one', async ({ page }) => {
  for (const refresh of [false, true]) {
    await open(page, LINK);
    await expectKeys(page, KEYS);
    await key(page, 'KeyQ').press('Delete');
    const old = await hashOf(page);
    await button(page, 'Reset').click();
    await expectKeys(page, []);
    if (refresh) await page.reload();
    await page.goBack();
    await expectKeys(page, KEYS.slice(0, 1).concat(KEYS.slice(2)));
    await expectHash(page, old);
    if (refresh) await page.reload();
    await page.goForward();
    await expectKeys(page, []);
    await expect(heading(page)).toHaveText('Mage');
    await expectHash(page, '#BBIFA');
  }
});

test('two tabs with one address leave each other alone', async ({ page, context }) => {
  const other = await context.newPage();
  for (const tab of [page, other]) await open(tab, SMALL);
  await key(page, 'KeyQ').press('Delete');
  await expectHash(page, '#BBIFA');
  await button(other, 'Add a mouse button').click();
  await expect(mouseCount(page)).toHaveText('Mouse buttons: 5');
  for (const [tab, keys, buttons] of [
    [page, [], 5],
    [other, ['Q, Fireball (Rank 1)'], 6],
  ] as const) {
    await tab.reload();
    await expectKeys(tab, [...keys]);
    await expect(mouseCount(tab)).toHaveText(`Mouse buttons: ${buttons}`);
  }
});

test('a link that is only looked at stays as it is', async ({ page }) => {
  await countWrites(page);
  for (const text of [
    LINK,
    'BBIFFPKCm0vDoysrcQNjK6OjK5OZCA',
    'BBAFFOEBQ',
    'BB_BIAAA_____-A',
    'BCIFFOEBQ',
    'BBIFF_gA',
    'BBIoA',
    'BBIFFP0AP8',
    'BBIFF8hToR-A',
    'B___NThAUOf-W6oAgT_RVBldMr8Ro',
    'BBAFB',
    'CBAFA',
  ]) {
    await open(page, text);
    await expect(heading(page)).not.toBeEmpty();
    for (const keys of ['Control+z', 'Meta+z', 'Delete', 'Backspace'])
      await page.keyboard.press(keys);
    expect(await hashOf(page), text).toBe(`#${text}`);
    expect(await writes(page), text).toEqual([]);
  }
});

test('an edit keeps what the page does not know in a link', async ({ page }) => {
  await open(page, LINK);
  await expectKeys(page, KEYS);
  for (const [from, to] of [
    ['KeyI', 'KeyA'],
    ['KeyA', 'KeyI'],
  ] as const) {
    await key(page, from).click();
    await button(page, 'Swap').click();
    await key(page, to).click();
    if (to === 'KeyA') expect(await hashOf(page)).not.toBe(`#${LINK}`);
  }
  expect(await hashOf(page)).toBe(`#${LINK}`);

  // An unknown class, assignment and key. After a refresh, all that is left comes from the address.
  for (const text of [LINK, 'BB_BIAAA_____-A', 'BBIFF_gA']) {
    await open(page, text);
    await button(page, 'Add a mouse button').click();
    expect(await hashOf(page), text).not.toBe(`#${text}`);
    await page.reload();
    await button(page, 'Remove a mouse button').click();
    expect(await hashOf(page), text).toBe(`#${text}`);
  }
});

test('a link that the page has not heard of yet wins over an edit', async ({ page }) => {
  await open(page, SMALL);
  const hash = await button(page, 'Add a mouse button').evaluate((more, text) => {
    location.hash = text;
    (more as HTMLElement).click();
    return location.hash;
  }, LINK);
  expect(hash).toBe(`#${LINK}`);
  await expectNewStart(page);
  await expect(mouseCount(page)).toHaveText('Mouse buttons: 5');
  await expectHash(page, `#${LINK}`);
});

test('a new layout after a refused link leaves that one Back away', async ({ page }) => {
  await open(page, 'BBAFB');
  await button(page, START_NEW).click();
  await button(page, 'Mage').click();
  await expectHash(page, '#BBIFA');
  await page.goBack();
  await expect(heading(page)).toHaveText(REFUSED);
  await expectHash(page, '#BBAFB');
});

/** Until `allowWrites`, the browser refuses to change the address. */
const refuseWrites = (page: Page) =>
  page.evaluate(() => {
    history.pushState = history.replaceState = () => {
      throw new DOMException('Too many calls', 'SecurityError');
    };
  });
/** Brings back the browser's own functions. */
const allowWrites = (page: Page) =>
  page.evaluate(() => {
    for (const name of ['pushState', 'replaceState']) Reflect.deleteProperty(history, name);
  });

test('an edit works while the browser refuses to write, and is written later', async ({ page }) => {
  await open(page, SMALL);
  await refuseWrites(page);
  await key(page, 'KeyQ').press('Delete');
  await says(page, 'Q is empty.');
  await expectKeys(page, []);
  expect(await hashOf(page)).toBe(`#${SMALL}`);
  await allowWrites(page);
  await expectHash(page, '#BBIFA');
});

test('Back returns to the layout before a refused Reset, also after another edit', async ({
  page,
}) => {
  await open(page, SMALL);
  const before = await steps(page);
  await refuseWrites(page);
  await button(page, 'Reset').click();
  await button(page, 'Add a mouse button').click();
  await allowWrites(page);
  await expectHash(page, '#BBIGA');
  expect(await steps(page)).toBe(before + 1);
  await page.reload();
  await page.goBack();
  await expectKeys(page, ['Q, Fireball (Rank 1)']);
  await expectHash(page, `#${SMALL}`);
});
