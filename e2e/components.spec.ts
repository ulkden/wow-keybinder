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

/** One control with a name. The state is in its attributes. */
const control = (kind: string, attributes = '', name = 'Q') =>
  kind === 'field'
    ? `<input class="field" aria-label="${name}" ${attributes}>`
    : `<button class="${kind}" ${attributes}>${name}</button>`;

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
  page.locator(`#${id}`).evaluate((element) => {
    const { content, backgroundColor, color, position, top, right } = getComputedStyle(
      element,
      '::after',
    );
    return { content, backgroundColor, color, position, top, right };
  });

const OFF = 'aria-disabled="true"';
const ON = 'aria-pressed="true"';
const HOVERED = true;

const STATES: [
  kind: string,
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
  ['row', '', !HOVERED, 'panel', 'none', 'text'],
  ['row', '', HOVERED, 'raised', 'none', 'text'],
  ['row', ON, !HOVERED, 'raised', 'selected', 'text'],
  ['row', ON, HOVERED, 'raised', 'selected', 'text'],
  ['row', 'disabled', !HOVERED, 'panel', 'none', 'text-disabled'],
  ['row', 'disabled', HOVERED, 'panel', 'none', 'text-disabled'],
  ['row', OFF, !HOVERED, 'panel', 'none', 'text-disabled'],
  ['row', OFF, HOVERED, 'panel', 'none', 'text-disabled'],
  ['field', '', !HOVERED, 'well', 'border', 'text'],
  ['field', '', HOVERED, 'well', 'border-hover', 'text'],
  ['field', 'disabled', !HOVERED, 'well', 'border', 'text-disabled'],
  ['field', 'disabled', HOVERED, 'well', 'border', 'text-disabled'],
];

const ROWS = [
  ['Default', ''],
  ['Selected', ON],
  ['Default', ''],
  ['Disabled', 'disabled'],
  ['Unavailable', OFF],
  ['Hovered', 'id="row-hovered"'],
  ['Default', ''],
  ['Selected and focused', `id="row-focused" ${ON}`],
  ['Default', ''],
];

test('every state has its colours', async ({ page }) => {
  await show(page, STATES.map(([kind, attributes]) => control(kind, attributes)).join(''));
  const rim = `${await colour(page, 'well')} 0px 0px 0px 1px inset`;
  for (const [index, [kind, attributes, hovered, face, border, text]] of STATES.entries()) {
    await test.step(`${kind} ${attributes} ${hovered ? 'hovered' : ''}`, async () => {
      const element = page.locator('main :is(button, input)').nth(index);
      await (hovered ? element.hover() : page.mouse.move(0, 0));
      await expect(element).toHaveCSS('background-color', await colour(page, face));
      await expect(element).toHaveCSS(
        'border-color',
        border === 'none' ? 'rgba(0, 0, 0, 0)' : await colour(page, border),
      );
      await expect(element).toHaveCSS('color', await colour(page, text));
      await expect(element).toHaveCSS('transition-duration', '0s');
      const shadow = await element.evaluate((node) => getComputedStyle(node).boxShadow);
      expect(shadow.includes(rim), shadow).toBe(kind !== 'row');
    });
  }
});

test('a slot is 44 px wide and high', async ({ page }) => {
  await show(page, control('slot'));
  await expect(page.locator('.slot')).toHaveCSS('width', '44px');
  await expect(page.locator('.slot')).toHaveCSS('height', '44px');
});

for (const kind of ['slot', 'button', 'row']) {
  test(`${kind}: selected is exposed and marked, and the mark is not in the name`, async ({
    page,
  }) => {
    await show(page, control(kind, `id="on" ${ON}`, 'Q') + control(kind, 'id="off"', 'E'));
    const on = page.getByRole('button', { name: 'Q', exact: true, pressed: true });
    await expect(on).toHaveId('on');
    expect(await mark(page, 'on')).toEqual({
      content: expect.stringContaining('✓'),
      backgroundColor: await colour(page, 'selected'),
      color: await colour(page, 'well'),
      position: 'absolute',
      top: '0px',
      right: '0px',
    });
    expect((await mark(page, 'off')).content).not.toContain('✓');
  });
}

for (const kind of ['slot', 'button', 'row', 'field']) {
  test(`${kind}: focus adds a ring and changes nothing else`, async ({ page }) => {
    await show(
      page,
      control(kind, 'id="plain"') + (kind === 'field' ? '' : control(kind, `id="on" ${ON}`, 'E')),
    );
    const well = await colour(page, 'well');
    for (const element of await page.locator('main :is(button, input)').all()) {
      const id = (await element.getAttribute('id'))!;
      const border = await element.evaluate((node) => getComputedStyle(node).borderColor);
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
      await expect(element).toHaveCSS('border-color', border);
      expect(await mark(page, id)).toEqual(before);
    }
  });
}

test('the glow flares up once, and is there without the animation', async ({ page }) => {
  await show(page, ['slot', 'button', 'row'].map((kind) => control(kind, ON)).join(''));
  const gold = await colour(page, 'selected');
  for (const element of await page.locator('main button').all()) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(element).toHaveCSS('animation-name', 'none');
    expect(await element.evaluate((node) => getComputedStyle(node).boxShadow)).toContain(gold);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    // Selected and read in one call, because a finished animation is no longer listed.
    const running = await element.evaluate((node) => {
      node.removeAttribute('aria-pressed');
      const before = node.getAnimations().length;
      node.setAttribute('aria-pressed', 'true');
      return [before, node.getAnimations().length];
    });
    expect(running).toEqual([0, 1]);
    await expect(element).toHaveCSS('animation-iteration-count', '1');
  }
});

test('forced colours grey out what is only aria-disabled', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await show(page, '<i id="grey">Grey</i>');
  const grey = await page.locator('#grey').evaluate((probe) => {
    probe.style.color = 'GrayText';
    return getComputedStyle(probe).color;
  });
  for (const kind of ['button', 'slot', 'row']) {
    await show(page, control(kind, OFF, 'Off') + control(kind, '', 'On'));
    const off = page.getByRole('button', { name: 'Off', exact: true });
    await expect(off).toHaveCSS('color', grey);
    await expect(off).toHaveCSS('border-color', grey);
    await expect(page.getByRole('button', { name: 'On', exact: true })).not.toHaveCSS(
      'color',
      grey,
    );
  }
});

test('a row scrolled to the edge of a panel keeps room for its ring', async ({ page }) => {
  await show(page, `<div class="panel">${control('row').repeat(10)}</div>`);
  const [before, after] = await page.locator('.panel').evaluate((panel: HTMLElement) => {
    panel.style.cssText = 'height: 10rem; overflow: auto';
    const row = panel.querySelectorAll('.row')[6]!;
    const room = () => panel.getBoundingClientRect().bottom - row.getBoundingClientRect().bottom;
    const hidden = room();
    // Not focus(): it centres the row.
    row.scrollIntoView({ block: 'nearest' });
    return [hidden, room()];
  });
  expect(before).toBeLessThan(0);
  expect(after).toBeGreaterThanOrEqual(8); // the panel's border and the ring
});

test('a row reached by Tab in a scrolling panel keeps room for its ring', async ({
  page,
  browserName,
}) => {
  test.skip(browserName === 'webkit', "WebKit on macOS doesn't tab to buttons");
  const COUNT = 14;
  await show(page, `<div class="panel"><div>${control('row').repeat(COUNT)}</div></div>`);
  const panel = page.locator('.panel');
  const rows = page.locator('.row');
  // Firefox cuts off the ring at these heights if the scroll margin is too small.
  for (const height of [120, 134, 169, 190]) {
    await panel.evaluate((element: HTMLElement, px) => {
      element.style.cssText = `width: 20rem; height: ${px}px; overflow: auto`;
      (element.firstElementChild as HTMLElement).style.cssText = 'display: grid; gap: 4px';
    }, height);
    await rows.first().focus();
    for (const [key, end] of [
      ['Tab', rows.last()],
      ['Shift+Tab', rows.first()],
    ] as const) {
      for (let press = 1; press < COUNT; press++) {
        await page.keyboard.press(key);
        const room = await panel.evaluate(async (element) => {
          const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
          await frame();
          await frame();
          const outer = element.getBoundingClientRect();
          const row = document.activeElement!.getBoundingClientRect();
          return Math.min(row.top - outer.top, outer.bottom - row.bottom);
        });
        // The panel's border and the ring.
        expect(room, `${height} px high, ${key} ${press}`).toBeGreaterThanOrEqual(8);
      }
      await expect(end).toBeFocused();
    }
  }
});

test('a hidden row is not visible', async ({ page }) => {
  await show(page, control('row', 'hidden'));
  await expect(page.locator('.row')).toBeHidden();
});

test('field: the placeholder is muted, and a search field looks like a text field', async ({
  page,
}) => {
  await show(
    page,
    ['text', 'search']
      .map((type) => control('field', `type="${type}" placeholder="Name"`))
      .join(''),
  );
  const [text, search] = await page.locator('.field').evaluateAll((fields) =>
    fields.map((field) => {
      const { backgroundColor, border, borderRadius, boxShadow, appearance } =
        getComputedStyle(field);
      const { color, opacity } = getComputedStyle(field, '::placeholder');
      return { backgroundColor, border, borderRadius, boxShadow, appearance, color, opacity };
    }),
  );
  expect(text).toMatchObject({ color: await colour(page, 'text-muted'), opacity: '1' });
  expect(search).toEqual(text);
});

test('a dialog has the theme, fits a narrow screen, and is hidden until it opens', async ({
  page,
}, testInfo) => {
  await show(
    page,
    `<button class="button">Behind</button>
    <dialog class="panel" aria-labelledby="title">
      <h2 id="title">Name of the macro</h2>
      <p>Keys show this name when the macro has no icon.</p>
      <p><label>Name <input class="field" type="text" placeholder="Burst"></label></p>
      <button class="button">Save</button>
    </dialog>`,
  );
  const dialog = page.locator('dialog');
  await expect(dialog).toBeHidden();
  await dialog.evaluate((element: HTMLDialogElement) => element.showModal());
  await expect(page.getByRole('dialog', { name: 'Name of the macro' })).toBeVisible();

  await expect(dialog).toHaveCSS('background-color', await colour(page, 'panel'));
  await expect(dialog).toHaveCSS('border-color', await colour(page, 'border'));
  await expect(dialog).toHaveCSS('color', await colour(page, 'text'));
  await expect(dialog).toHaveCSS('width', '448px');
  expect(
    await dialog.evaluate((element) => getComputedStyle(element, '::backdrop').backgroundColor),
  ).toBe(await colour(page, 'backdrop'));

  const heading = dialog.locator('h2');
  await expect(heading).toHaveCSS('color', await colour(page, 'text-accent'));
  await expect(heading).toHaveCSS('font-size', '20px');
  const font = await page.locator('h1').evaluate((h1) => getComputedStyle(h1).fontFamily);
  await expect(heading).toHaveCSS('font-family', font);

  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({ path: testInfo.outputPath('dialog.png') });

  await page.setViewportSize({ width: 320, height: 640 });
  const box = (await dialog.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  for (const element of [dialog, page.locator('html')]) {
    expect(await element.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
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
      '<div class="panel"><h2>Panel</h2><div id="list">',
      '<input class="field" type="search" aria-label="Search" placeholder="Search">',
      ...ROWS.map(([name, is]) => `<button class="row" ${is}>${icon}${name}</button>`),
      '</div></div>',
    ].join(''),
  );
  await page.locator('#list').evaluate((list) => {
    list.style.cssText = 'display: grid; gap: 4px; width: 20rem';
  });
  // For the tester and the design review: a person judges the glow and the ring beside a neighbour.
  // Only one control at a time has the focus or the pointer, so the rows get a picture of their own.
  for (const [picture, prefix] of [
    ['states.png', ''],
    ['rows.png', 'row-'],
  ] as const) {
    await page.locator(`#${prefix}focused`).focus();
    await page.locator(`#${prefix}hovered`).hover();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.locator('main').screenshot({ path: testInfo.outputPath(picture) });
  }
});
