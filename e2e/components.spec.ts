import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

test.use({ deviceScaleFactor: 4 }); // so that the picture of the states shows single pixels

/** Fills the built page's <main>. The markup exists only here: no page shows all the states. */
async function show(page: Page, markup: string) {
  await page.goto('./');
  await page.locator('main').evaluate((main, html) => {
    main.innerHTML = `<h1>States</h1><div>${html}</div>`;
    // The content security policy blocks a style attribute, but not this.
    main.querySelector('div')!.style.cssText = 'display: flex; flex-wrap: wrap; gap: 4px';
  }, markup);
}

/** The colour of a token as `toHaveCSS` sees it. */
const colour = (page: Page, name: string) =>
  page.evaluate((token) => {
    const root = document.documentElement;
    if (!getComputedStyle(root).getPropertyValue(token)) throw new Error(`no token ${token}`);
    const probe = document.createElement('i');
    probe.style.color = `var(${token})`;
    root.append(probe);
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  }, `--color-${name}`);

const mark = (page: Page, id: string) =>
  page.locator(`#${id}`).evaluate((control) => getComputedStyle(control, '::after').content);

const OFF = 'aria-disabled="true"';
const ON = 'aria-pressed="true"';
const HOVERED = true;

const STATES: [
  control: string,
  attributes: string,
  hovered: boolean,
  face: string,
  border: string,
  text: string,
][] = [
  ['button', '', !HOVERED, 'button', 'border', 'text-accent'],
  ['button', '', HOVERED, 'button-hover', 'border-hover', 'text'],
  ['button', ON, !HOVERED, 'button-hover', 'selected', 'text-accent'],
  ['button', ON, HOVERED, 'button-hover', 'selected', 'text'],
  ['button', 'disabled', !HOVERED, 'raised', 'border', 'text-disabled'],
  ['button', 'disabled', HOVERED, 'raised', 'border', 'text-disabled'],
  ['button', OFF, !HOVERED, 'raised', 'border', 'text-disabled'],
  ['button', OFF, HOVERED, 'raised', 'border', 'text-disabled'],
  ['slot', '', !HOVERED, 'well', 'border', 'text'],
  ['slot', '', HOVERED, 'well', 'border-hover', 'text'],
  ['slot', ON, !HOVERED, 'well', 'selected', 'text'],
  ['slot', ON, HOVERED, 'well', 'selected', 'text'],
  ['slot', 'disabled', !HOVERED, 'well', 'border', 'text-disabled'],
  ['slot', 'disabled', HOVERED, 'well', 'border', 'text-disabled'],
  ['slot', OFF, !HOVERED, 'well', 'border', 'text-disabled'],
  ['slot', OFF, HOVERED, 'well', 'border', 'text-disabled'],
];

test('every state has its colours', async ({ page }) => {
  await show(
    page,
    STATES.map(
      ([control, attributes]) => `<button class="${control}" ${attributes}>Q</button>`,
    ).join(''),
  );
  for (const [index, [control, attributes, hovered, face, border, text]] of STATES.entries()) {
    await test.step(`${control} ${attributes} ${hovered ? 'hovered' : ''}`, async () => {
      const element = page.locator('main button').nth(index);
      await (hovered ? element.hover() : page.mouse.move(0, 0));
      await expect(element).toHaveCSS('background-color', await colour(page, face));
      await expect(element).toHaveCSS('border-color', await colour(page, border));
      await expect(element).toHaveCSS('color', await colour(page, text));
      await expect(element).toHaveCSS('transition-duration', '0s');
    });
  }
});

for (const control of ['slot', 'button']) {
  test(`${control}: selected is exposed and marked, and the mark is not in the name`, async ({
    page,
  }) => {
    await show(
      page,
      `<button class="${control}" id="on" ${ON}>Q</button><button class="${control}" id="off">E</button>`,
    );
    const on = page.getByRole('button', { name: 'Q', exact: true, pressed: true });
    await expect(on).toHaveId('on');
    expect(await mark(page, 'on')).toContain('✓');
    expect(await mark(page, 'off')).not.toContain('✓');
  });

  test(`${control}: focus adds a ring and changes nothing else`, async ({ page }) => {
    await show(
      page,
      `<button class="${control}" id="plain">Q</button><button class="${control}" id="on" ${ON}>E</button>`,
    );
    const well = await colour(page, 'well');
    for (const [id, border] of [
      ['plain', 'border'],
      ['on', 'selected'],
    ] as const) {
      const element = page.locator(`#${id}`);
      const before = await mark(page, id);
      // Not with Tab: WebKit on macOS doesn't tab to buttons.
      await element.focus();
      await expect(element).toHaveCSS('outline-style', 'solid');
      await expect(element).toHaveCSS('outline-color', await colour(page, 'focus'));
      await expect(element).toHaveCSS('outline-width', '2px');
      await expect(element).toHaveCSS('outline-offset', '2px');
      await expect(element).toHaveCSS('z-index', '1');
      const shadow = await element.evaluate((node) => getComputedStyle(node).boxShadow);
      expect(shadow.startsWith(`${well} 0px 0px 0px 6px,`), shadow).toBe(true);
      await expect(element).toHaveCSS('border-color', await colour(page, border));
      expect(await mark(page, id)).toBe(before);
    }
  });
}

test('the glow flares up once, and is there without the animation', async ({ page }) => {
  await show(page, `<button class="slot" ${ON}>Q</button><button class="button" ${ON}>On</button>`);
  const gold = await colour(page, 'selected');
  for (const control of await page.locator('main button').all()) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(control).toHaveCSS('animation-name', 'none');
    expect(await control.evaluate((element) => getComputedStyle(element).boxShadow)).toContain(
      gold,
    );
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    // Selected and read in one call, because a finished animation is no longer listed.
    const running = await control.evaluate((element) => {
      element.removeAttribute('aria-pressed');
      const before = element.getAnimations().length;
      element.setAttribute('aria-pressed', 'true');
      return [before, element.getAnimations().length];
    });
    expect(running).toEqual([0, 1]);
    await expect(control).toHaveCSS('animation-iteration-count', '1');
  }
});

test('axe finds nothing on all the states', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // A bright icon is the hardest case for the border and the mark.
  const icon = `<img alt="" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3Cpath fill='%23ffe680' d='M0 0h1v1H0z'/%3E%3C/svg%3E">`;
  const slot = (attributes: string) =>
    `<button class="slot" aria-label="Slot" ${attributes}>${icon}</button>`;
  await show(
    page,
    [
      ...['', ON, 'disabled', OFF].map((is) => `<button class="button" ${is}>Button</button>`),
      '<button class="button" id="hovered">Hovered</button>',
      ...['', ON, 'disabled', OFF].map((is) => `<button class="slot" ${is}>Q</button>`),
      ...['', ON, '', `id="focused" ${ON}`, ''].map(slot),
    ].join(''),
  );
  await page.locator('#focused').focus();
  await page.locator('#hovered').hover();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  // For the tester and the design review: a person judges the glow and the ring beside a neighbour.
  await page.locator('main').screenshot({ path: testInfo.outputPath('states.png') });
});
