import { render } from 'svelte/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { EMPTY_LAYOUT, slotOf } from '../core/layout.ts';
import { KEY_ORDER } from '../core/link-numbers.ts';
import menu from '../data/menu.json';
import App from './App.svelte';

const REMINDER = 'Closing this tab without one loses your work.';
const WARNING = 'The link is over 1,900 characters';
const textOf = (body: string) => body.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ');

beforeEach(() => {
  vi.stubGlobal('location', { origin: 'https://example.com', pathname: '/' });
});
afterEach(() => vi.unstubAllGlobals());

it.each([
  { game: 1, classId: 0, heading: 'Choose your class', canChange: false },
  { game: 1, classId: 8, heading: 'Mage', canChange: true },
  { game: 1, classId: 63, heading: 'Unknown class', canChange: true },
  { game: 2, classId: 8, heading: 'Unknown class', canChange: false },
  { game: 2, classId: 0, heading: 'Unknown class', canChange: false },
])('game $game, class $classId: $heading', ({ game, classId, heading, canChange }) => {
  const { body } = render(App, { props: { start: { ...EMPTY_LAYOUT, game, classId } } });
  expect(/<h2[^>]*>([^<]*)<\/h2>/.exec(body)?.[1]?.trim()).toBe(heading);
  expect(body.includes('Change class')).toBe(canChange);
  expect(/<button[^>]*>\s*Copy link/.test(body)).toBe(canChange);
  expect(textOf(body).includes(REMINDER)).toBe(canChange);
  expect(textOf(body)).not.toContain(WARNING);
  const editor = heading !== 'Choose your class';
  expect(body.includes('aria-label="Keyboard"')).toBe(editor);
  expect(body.includes('aria-label="Modifiers"')).toBe(editor);
  expect(body.includes('aria-label="Mouse"')).toBe(editor);
  expect(body.includes('Add a mouse button')).toBe(canChange);
  expect(body.includes('Show lower ranks')).toBe(canChange); // no menu for another game
  // Another game is view only: no "Undo", no message, and keys that can't be selected
  expect(/<button[^>]*aria-disabled="true"[^>]*>\s*Undo/.test(body)).toBe(canChange);
  expect(body.includes('Undo')).toBe(canChange);
  expect(body.includes('aria-label="Edit"')).toBe(canChange);
  expect(body.includes('Choose a key')).toBe(canChange);
  expect(/aria-label="Q"[^>]*aria-pressed="false"/.test(body)).toBe(canChange);
  expect(/aria-label="Q"[^>]*aria-pressed/.test(body)).toBe(canChange);
  expect(body.includes("This page doesn't know")).toBe(heading === 'Unknown class');
  expect(body).toMatch(/<footer[^>]*>[^<]*not associated with or endorsed by Blizzard/);
});

it.each([
  { game: 1, name: 'Q, name not loaded', isUnknown: false }, // loading starts in the browser
  { game: 2, name: 'Q, unknown assignment', isUnknown: true },
])('looks up no id in game $game: $name', ({ game, name, isUnknown }) => {
  const bindings = new Map([[slotOf(0, 'KeyQ'), { kind: 'spell', id: 3140 } as const]]);
  const start = { ...EMPTY_LAYOUT, game, classId: 8, bindings };
  const { body } = render(App, { props: { start } });
  expect(body).toContain(`aria-label="${name}"`);
  expect(body.includes('A "?" on a key')).toBe(isUnknown);
});

it('shows an unknown class only what all classes have', () => {
  const { body } = render(App, { props: { start: { ...EMPTY_LAYOUT, classId: 63 } } });
  const names = [...body.matchAll(/aria-expanded="false"[^>]*>([^<]*)/g)].map(([, name]) => name);
  expect(names).toEqual(menu.sections.filter((one) => !('class' in one)).map(({ name }) => name));
  expect(body).not.toContain('aria-expanded="true"');
});

it.each([
  [0, false],
  [KEY_ORDER.length, true],
])('with %i long macros, warns about the length of the link: %s', (count, warns) => {
  const macro = { kind: 'macro', name: 'x'.repeat(16) } as const;
  const bindings = new Map(KEY_ORDER.slice(0, count).map((key) => [slotOf(0, key), macro]));
  const { body } = render(App, { props: { start: { ...EMPTY_LAYOUT, classId: 8, bindings } } });
  expect(textOf(body).includes(WARNING)).toBe(warns);
  const ids = /aria-describedby="([^"]*)"[^>]*>\s*Copy link/.exec(body)?.[1]?.split(' ') ?? [];
  expect(ids).toHaveLength(warns ? 2 : 1);
  for (const id of ids) expect(body).toContain(`id="${id}"`);
});

it.each([
  ['newer', 'Reload the page to get the newest version.'],
  ['damaged', 'Copy the whole link again and open it.'],
] as const)('says why a %s link is refused, and offers nothing to edit', (refused, advice) => {
  const { body } = render(App, { props: { refused } });
  const text = textOf(body);
  expect(/<h2[^>]*>([^<]*)<\/h2>/.exec(body)?.[1]?.trim()).toBe("This link can't be opened");
  expect(text).toContain(advice);
  expect(text).toContain('The link stays in the address until you start a new layout.');
  expect(text).toContain('not associated with or endorsed by Blizzard');
  expect(text).not.toContain(REMINDER);
  const buttons = [...body.matchAll(/<button[^>]*>([^<]*)/g)].map(([, name]) => name);
  expect(buttons).toEqual(['Start a new layout']); // no class, no menu, no "Undo"
});

const spell = new Map([[slotOf(0, 'KeyQ'), { kind: 'spell', id: 3140 } as const]]);
const onUnknownKeys = new Map([[500, { kind: 'spell', id: 3140 } as const]]);
it.each([
  ['a layout', { classId: 8, bindings: spell }, 'Mage', 'View only: '],
  ['an empty layout', { classId: 8 }, 'Mage', 'This layout is empty. View only: '],
  ['only an unknown key', { classId: 8, onUnknownKeys }, 'Mage', 'View only: '],
  ['no class', { bindings: spell }, 'Unknown class', 'View only: '],
  ['no class, an unknown key', { onUnknownKeys }, 'Unknown class', 'View only: '],
  ['only a mouse count', { mouseButtons: 7 }, 'Unknown class', 'This layout is empty. View only: '],
  ['an unknown game', { game: 2, classId: 8 }, 'Unknown class', undefined],
  ['nothing', {}, 'Open a shared layout', undefined],
  ['a refused link', undefined, "This link can't be opened", undefined],
])('on a phone, %s can only be looked at', (_, parts, heading, note) => {
  const props = parts ? { start: { ...EMPTY_LAYOUT, ...parts } } : { refused: 'damaged' as const };
  const { body } = render(App, { props: { ...props, phone: true } });
  expect(/<h2[^>]*>([^<]*)<\/h2>/.exec(body)?.[1]?.trim()).toBe(heading);
  const buttons = [...body.matchAll(/<button([^>]*)>([^<]*)/g)]
    .filter(([, attributes]) => !attributes?.includes('data-key'))
    .map(([, , name]) => name?.trim());
  const reading = ['Windows', 'Mac', 'Shift', 'Ctrl', 'Alt', 'Command (Mac only)'];
  const shown = body.includes('aria-label="Keyboard"') ? reading : [];
  expect(buttons).toEqual(note ? ['Copy link', ...shown] : shown);
  expect(shown.length > 0).toBe(!!parts && heading !== 'Open a shared layout');
  const text = textOf(body);
  const view = /(This layout is empty\. )?View only: /.exec(text)?.[0];
  expect(view).toBe(note);
  expect(text.includes('Layouts are made on a larger screen')).toBe(
    heading === 'Open a shared layout',
  );
  for (const gone of [REMINDER, 'Choose a key', 'until you start a new layout'])
    expect(text).not.toContain(gone);
  expect(text).toContain('not associated with or endorsed by Blizzard');
});

it('on a phone, only the warning about the length describes "Copy link"', () => {
  const long = { kind: 'macro', name: 'x'.repeat(16) } as const;
  for (const bindings of [new Map(), new Map(KEY_ORDER.map((key) => [slotOf(0, key), long]))]) {
    const start = { ...EMPTY_LAYOUT, classId: 8, bindings };
    const { body } = render(App, { props: { start, phone: true } });
    const ids = /<button([^>]*)>\s*Copy link/.exec(body)?.[1]?.match(/aria-describedby="[^"]*"/);
    const warning = /<p[^>]*id="([^"]*-long)"/.exec(body)?.[1];
    expect(ids?.[0]).toBe(warning && `aria-describedby="${warning}"`);
    expect(!!warning).toBe(bindings.size > 0);
  }
});
