import { expect, it } from 'vitest';
import menu from '../data/menu.json';
import { NO_NAMES, type Names } from './describe.ts';
import { EMPTY_LAYOUT, type Bindable, type Layout, type Slot } from './layout.ts';
import { unknownNote } from './unknown-note.ts';

const GAME = "This page doesn't know the game of this layout, so it can only be looked at.";
const CLASS = "This page doesn't know the class of this layout.";
const ASSIGNMENT = 'A "?" on a key is an assignment that this page doesn\'t know.';
const KEY = "1 assignment is on a key that this page doesn't have.";
const KEYS = "2 assignments are on keys that this page doesn't have.";
const BUTTONS = 'The layout has 40 mouse buttons, and this page shows 20.';
const END =
  'All of it stays in the link. A reload may bring a newer version of this page that knows it. If not, the link may be old or damaged.';

const names: Names = new Map([['spell:133', { id: 133, icon: 1, name: 'Fireball' }]]);
const known: Bindable = { kind: 'spell', id: 133 };
const missing: Bindable = { kind: 'spell', id: 1 };
const newKind: Bindable = { kind: 'unknown', kindNumber: 5, bytes: [] };
const macro: Bindable = { kind: 'macro', name: '?' };

const on = (...bindings: [Slot, Bindable][]) => ({ bindings: new Map(bindings) });
const onUnknownKeys = (...slots: number[]) => ({
  onUnknownKeys: new Map(slots.map((slot) => [slot, newKind])),
});

it.each<[string, Partial<Layout>, Names | undefined, string[]]>([
  ['another game', { game: 2 }, NO_NAMES, [GAME]],
  ['an id in another game', { game: 2, ...on(['0:KeyQ', known]) }, NO_NAMES, [GAME, ASSIGNMENT]],
  ['an unknown class', { classId: 63 }, names, [CLASS]],
  ['a missing id', on(['0:KeyQ', known], ['0:KeyW', missing]), names, [ASSIGNMENT]],
  ['an unknown kind, before the names are there', on(['0:KeyQ', newKind]), undefined, [ASSIGNMENT]],
  ['a missing id on another layer', on(['15:M5', missing]), names, [ASSIGNMENT]],
  ['one unknown key', onUnknownKeys(126), names, [KEY]],
  ['two unknown keys', onUnknownKeys(126, 4095), names, [KEYS]],
  ['40 mouse buttons', { mouseButtons: 40 }, names, [BUTTONS]],
  [
    'all in the class of this game',
    { classId: 63, mouseButtons: 40, ...on(['0:M20', missing]), ...onUnknownKeys(126, 127) },
    names,
    [CLASS, ASSIGNMENT, KEYS, BUTTONS],
  ],
  [
    'all in another game',
    { game: 2, classId: 63, mouseButtons: 40, ...on(['0:KeyQ', known]), ...onUnknownKeys(126) },
    NO_NAMES,
    [GAME, ASSIGNMENT, KEY, BUTTONS],
  ],
])('says what is unknown: %s', (_, parts, loaded, sentences) => {
  const layout = { ...EMPTY_LAYOUT, classId: 8, ...parts };
  expect(unknownNote(layout, menu, loaded)).toBe([...sentences, END].join(' '));
});

it.each<[string, Partial<Layout>, Names | undefined]>([
  ['an empty layout', {}, names],
  ['an empty layout without a class', { classId: 0 }, names],
  ['an empty layout, before the names are there', {}, undefined],
  ['what the page knows', { mouseButtons: 20, ...on(['0:KeyQ', known], ['1:M20', macro]) }, names],
  ['an id, before the names are there', on(['0:KeyQ', missing]), undefined],
  ['a "?" on a hidden mouse button', on(['0:M6', missing], ['3:M9', newKind]), names],
])('says nothing: %s', (_, parts, loaded) => {
  expect(unknownNote({ ...EMPTY_LAYOUT, classId: 8, ...parts }, menu, loaded)).toBeUndefined();
});
