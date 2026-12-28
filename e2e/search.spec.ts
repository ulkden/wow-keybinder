import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const menu = (page: Page) => page.getByRole('region', { name: 'Abilities, items and functions' });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const field = (page: Page) =>
  page.getByRole('searchbox', { name: 'Search abilities, items and functions', exact: true });
const status = (page: Page) => menu(page).getByRole('status');
const entries = (page: Page) => menu(page).getByRole('listitem');
const results = (page: Page) => page.getByRole('list', { name: 'Results', exact: true });
const sections = (page: Page) => menu(page).getByRole('heading', { level: 3 });
const list = (page: Page) => page.locator('.list');
const top = (page: Page) => list(page).evaluate((element) => element.scrollTop);

async function openMage(page: Page) {
  await page.goto('./');
  await button(page, 'Mage').click();
}

const loaded = (page: Page) =>
  expect(menu(page).getByRole('heading', { level: 4 }).first()).toBeVisible();

test('results replace the sections, and clearing brings them back as they were', async ({
  page,
}) => {
  await openMage(page);
  await loaded(page);
  await button(page, 'Fire').click();
  await button(page, 'Racials').click();
  const open = menu(page).getByRole('button', { expanded: true });
  const before = await menu(page).getByRole('heading').allTextContents();
  const expectMenu = async () => {
    await expect(menu(page).getByRole('heading')).toHaveText(before);
    await expect(open).toHaveText(['Mage', 'Fire', 'Racials']);
    await expect(status(page)).toHaveText('');
    await expect(results(page)).toHaveCount(0);
  };
  await expectMenu();
  await expect(button(page, 'Clear')).toHaveCount(0);

  const ways = {
    button: () => button(page, 'Clear').click(),
    escape: () => page.keyboard.press('Escape'),
    deleting: () => field(page).fill(''),
  };
  for (const [name, clear] of Object.entries(ways)) {
    await test.step(name, async () => {
      await field(page).click();
      await page.keyboard.type('blink');
      await expect(sections(page)).toHaveCount(0);
      await expect(results(page).getByRole('listitem')).toHaveText(['Blink']);
      await expect(status(page)).toHaveText('1 result');
      await clear();
      await expectMenu();
      await expect(field(page)).toHaveValue('');
      await expect(field(page)).toBeFocused();
      await expect(button(page, 'Clear')).toHaveCount(0);
    });
  }

  await field(page).fill('...');
  await expectMenu();
  await expect(button(page, 'Clear')).toBeVisible();
});

test('the status and "Show lower ranks" follow the search', async ({ page }) => {
  await openMage(page);
  await loaded(page);
  await field(page).fill('fireball');
  await expect(entries(page)).toHaveText(['Fireball Rank 12']);
  await button(page, 'Show lower ranks').click();
  await expect(status(page)).toHaveText('12 results');
  await expect(entries(page)).toHaveText(
    Array.from({ length: 12 }, (_, index) => `Fireball Rank ${12 - index}`),
  );
  await field(page).fill('fireball 4');
  await expect(entries(page)).toHaveText(['Fireball Rank 4']);
  await button(page, 'Show lower ranks').click();
  await expect(entries(page)).toHaveText(['Fireball Rank 4']);
  await field(page).fill('zzz');
  await expect(status(page)).toHaveText('No results');
  await expect(entries(page)).toHaveCount(0);
});

test('results appear once the data has loaded', async ({ page }) => {
  let broken = true;
  await page.route('**/druid-*.js', (route) => (broken ? route.abort() : route.continue()));
  await openMage(page);
  await field(page).fill('blink');
  await expect(status(page)).toHaveText('Not loaded');
  await expect(entries(page)).toHaveCount(0);
  broken = false;
  await button(page, 'Try again').click();
  await expect(entries(page)).toHaveText(['Blink']);
  await expect(status(page)).toHaveText('1 result');

  await button(page, 'Change class').click();
  await button(page, 'Druid').click();
  await expect(field(page)).toHaveValue('');
  await expect(sections(page).first()).toHaveText('Druid');
});

test('Tab goes through the search in order, and Page Down scrolls the results', async ({
  page,
  browserName,
}) => {
  test.skip(browserName === 'webkit', "WebKit on macOS doesn't tab to buttons");
  await openMage(page);
  await loaded(page);
  await field(page).fill('a');
  await button(page, 'Change class').focus();
  const first = [field(page), button(page, 'Clear'), button(page, 'Show lower ranks')];
  for (const stop of [...first, results(page).getByRole('button').first()]) {
    await page.keyboard.press('Tab');
    await expect(stop).toBeFocused();
  }
  await page.keyboard.press('PageDown');
  await expect.poll(() => top(page)).toBeGreaterThan(0);

  await field(page).fill('mana');
  await expect(status(page)).toHaveText(/^\d+ results$/);
  await button(page, 'Show lower ranks').focus();
  for (const stop of [results(page).getByRole('button').first(), button(page, 'Shift')]) {
    await page.keyboard.press('Tab');
    await expect(stop).toBeFocused();
  }

  await field(page).fill('zzz');
  for (const stop of [...first.slice(1), button(page, 'Shift')]) {
    await page.keyboard.press('Tab');
    await expect(stop).toBeFocused();
  }

  await field(page).fill('');
  for (const stop of [button(page, 'Show lower ranks'), button(page, 'Mage')]) {
    await page.keyboard.press('Tab');
    await expect(stop).toBeFocused();
  }
});

test('Enter in the field presses the first result', async ({ page }) => {
  await openMage(page);
  await loaded(page);
  const says = (text: string) => expect(page.locator('.bar').getByRole('status')).toHaveText(text);
  await button(page, 'Q').click();
  await field(page).fill('zzz');
  await field(page).press('Enter');
  await says('Q is selected. Choose what goes on it.');

  await field(page).fill('fireball 4');
  await field(page).press('Enter');
  await says('Fireball (Rank 4) is on Q.');
  await expect(button(page, 'Q, Fireball (Rank 4)')).toBeVisible();
  await expect(field(page)).toHaveValue('fireball 4');
  await expect(field(page)).toBeFocused();

  for (let i = 0; i < 4; i++) await page.keyboard.down('Enter'); // all but the first are repeats
  await page.keyboard.up('Enter');
  await says('Fireball (Rank 4) is selected. Choose a key.');
  await expect(entries(page).getByRole('button')).toHaveAttribute('aria-pressed', 'true');
});

test('Down goes to the first result, and Up on it back to the field', async ({ page }) => {
  await openMage(page);
  await loaded(page);
  await field(page).fill('zzz');
  await field(page).press('ArrowDown');
  await expect(field(page)).toBeFocused();

  await field(page).fill('mana');
  const all = results(page).getByRole('button');
  const stop = results(page).locator('[tabindex="0"]');
  const first = (await all.first().textContent())!;
  const third = (await all.nth(2).textContent())!;
  await field(page).press('ArrowDown');
  await expect(all.first()).toBeFocused();
  for (let i = 0; i < 2; i++) await page.keyboard.press('ArrowDown');
  await expect(all.nth(2)).toBeFocused();
  await expect(stop).toHaveText(third);
  await field(page).press('ArrowDown'); // not to the third again
  await expect(all.first()).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(field(page)).toBeFocused();

  await all.nth(2).focus();
  await expect(stop).toHaveText(third);
  await field(page).press('End');
  await field(page).press('Space'); // the results stay the same
  await expect(all.nth(2)).toHaveText(third);
  await expect(stop).toHaveText(first);
});

test('keys that belong to an input method do nothing', async ({ page }) => {
  await openMage(page);
  await loaded(page);
  await button(page, 'Q').click();
  await field(page).fill('fireball 4');
  await field(page).focus();
  for (const composing of [{ isComposing: true }, { keyCode: 229 }]) {
    for (const key of ['Escape', 'Enter', 'ArrowDown']) {
      const init = { key, bubbles: true, cancelable: true, ...composing };
      await field(page).dispatchEvent('keydown', init);
      const name = JSON.stringify(init);
      await expect(field(page), name).toHaveValue('fireball 4');
      await expect(field(page), name).toBeFocused();
      await expect(button(page, 'Q'), name).toHaveAttribute('aria-pressed', 'true');
    }
  }
});

test('Escape in the field clears the text first, then the selection', async ({ page }) => {
  await openMage(page);
  await loaded(page);
  await button(page, 'Q').click();
  await field(page).fill('fire');
  for (let i = 0; i < 3; i++) await page.keyboard.down('Escape'); // all but the first are repeats
  await page.keyboard.up('Escape');
  await expect(field(page)).toHaveValue('');
  await expect(button(page, 'Q')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(button(page, 'Q')).toHaveAttribute('aria-pressed', 'false');
  await expect(field(page)).toBeFocused();
});

test('new results start at the top', async ({ page }) => {
  await openMage(page);
  await loaded(page);
  await field(page).fill('a');
  // Not with Page Down: Firefox goes on scrolling smoothly and moves the new results too.
  const scroll = () => list(page).evaluate((element) => (element.scrollTop = 300));
  await scroll();
  expect(await top(page)).toBe(300);
  await field(page).pressSequentially('r');
  await expect(status(page)).toHaveText(/^\d+ results$/);
  expect(await top(page)).toBe(0);
  await scroll();
  await button(page, 'Clear').click();
  await expect(sections(page).first()).toBeVisible();
  expect(await top(page)).toBe(0);
});

for (const [width, height] of [
  [1280, 720],
  [1024, 720],
  [320, 640],
] as const) {
  test(`the search fits at ${width} px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    await openMage(page);
    await loaded(page);
    const box = async () => (await menu(page).boundingBox())!;
    const before = await box();
    for (const query of ['a', 'fire', 'zzz']) {
      await field(page).fill(query);
      await expect(status(page)).toHaveText(query === 'zzz' ? 'No results' : /^\d+ results$/);
      expect(await box(), query).toEqual(before);
      const sideways = await page.evaluate(() =>
        [document.documentElement, document.querySelector('.list')!].map(
          ({ scrollWidth, clientWidth }) => scrollWidth - clientWidth,
        ),
      );
      expect(sideways, query).toEqual([0, 0]);
      const input = (await field(page).boundingBox())!;
      const clear = (await button(page, 'Clear').boundingBox())!;
      expect(clear.x, query).toBeGreaterThan(input.x + input.width);
      expect(Math.abs(clear.y - input.y), query).toBeLessThan(input.height / 2);
      expect((await new AxeBuilder({ page }).analyze()).violations, query).toEqual([]);
      await page.screenshot({ path: testInfo.outputPath(`search-${width}-${query}.png`) });
    }
  });
}

test('results are there within 50 ms', async ({ page }) => {
  await openMage(page);
  await loaded(page);
  await button(page, 'Show lower ranks').click();
  const queries = ['a', 'ab', 'fireball', 'potion of heeling', 'misteak '.repeat(7).slice(0, 50)];
  const measured = await field(page).evaluate(async (element, texts) => {
    const input = element as HTMLInputElement;
    const box = document.querySelector('.list')!;
    /** From the event to the finished layout */
    const type = async (text: string) => {
      input.value = text;
      const start = performance.now();
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await Promise.resolve(); // Svelte has then updated the page
      const count = box.querySelectorAll('li').length;
      void box.scrollHeight;
      return { time: performance.now() - start, count };
    };
    const all = [];
    for (const text of texts) {
      const tries = [];
      for (let i = 0; i < 5; i++) {
        tries.push(await type(text));
        await type('');
      }
      const times = tries.map(({ time }) => time);
      all.push({ text, first: times[0], best: Math.min(...times), count: tries[0]!.count });
    }
    return all;
  }, queries);
  expect(measured[0]!.count).toBeGreaterThan(200);
  // The best of five: a busy machine disturbs single tries, but what is too slow is slow every time.
  for (const { text, best } of measured) expect(best, text).toBeLessThan(50);
});
