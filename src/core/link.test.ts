import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import numbers from './fixtures/link-numbers.json';
import fixtures from './fixtures/link-v1.json';
import type { KeyId } from './keys.ts';
import { LAYERS } from './layers.ts';
import * as model from './layout.ts';
import type { Bindable, Layout, Slot } from './layout.ts';
import { KEY_ORDER, MAX_ID } from './link-numbers.ts';
import { decodeLink, encodeLink, fitMacroName } from './link.ts';

const spell = (id: number): Bindable => ({ kind: 'spell', id });
const macro = (name: string): Bindable => ({ kind: 'macro', name });
const unknown = (kindNumber: number, ...bytes: number[]): Bindable => ({
  kind: 'unknown',
  kindNumber,
  bytes,
});

/** A layout for class 8 with five mouse buttons, unless `parts` says otherwise. */
function layoutOf(bindings: Partial<Record<Slot, Bindable>>, parts: Partial<Layout> = {}): Layout {
  const entries = Object.entries(bindings) as [Slot, Bindable][];
  return { ...model.EMPTY_LAYOUT, classId: 8, bindings: new Map(entries), ...parts };
}

/** Slot numbers sort the assignments into the two maps, as a link does. */
function layoutOfNumbers(entries: readonly (readonly [number, Bindable])[]): Layout {
  const bindings = new Map<Slot, Bindable>();
  const onUnknownKeys = new Map<number, Bindable>();
  for (const [number, bindable] of entries) {
    const key = KEY_ORDER[number % 256];
    if (key) bindings.set(`${LAYERS[number >> 8]!}:${key}`, bindable);
    else onUnknownKeys.set(number, bindable);
  }
  return layoutOf({}, { bindings, onUnknownKeys });
}

function expectBothWays(text: string, layout: Layout) {
  expect(decodeLink(text)).toEqual({ ok: true, layout });
  expect(encodeLink(layout)).toBe(text);
}

// If a fixture fails, links that people have shared no longer open (N1). Correct the code.
describe('version 1 fixtures', () => {
  it.each(fixtures.links)('$name', ({ text, layout }) => {
    const { bindings, ...parts } = layout;
    expectBothWays(text, layoutOf(bindings as Partial<Record<Slot, Bindable>>, parts));
  });

  it('every key', () => {
    const keys = numbers.keys.flatMap((row) => row.split(' ')) as KeyId[];
    const kinds = ['spell', 'item', 'function', 'marker'] as const;
    const entries = keys
      .slice(0, 126)
      .map((key, id) => [`${LAYERS[id % 16]!}:${key}`, { kind: kinds[id % 4]!, id }] as const);
    const parts = { classId: 0, mouseButtons: 20 };
    expectBothWays(fixtures.everyKey, layoutOf(Object.fromEntries(entries), parts));
  });

  it('is damaged when characters are missing at the end', () => {
    for (const text of [...fixtures.links.map((link) => link.text), fixtures.everyKey]) {
      for (let length = 0; length < text.length; length++) {
        const result = decodeLink(text.slice(0, length));
        expect(result, `${length} of ${text}`).toEqual({ ok: false, reason: 'damaged' });
      }
    }
  });
});

// Not fixtures: a result changes when its number comes into use.
const NEWER: [string, string, Layout][] = [
  ['game 2', 'BCIFFOEBQ', layoutOf({ '0:KeyQ': spell(133) }, { game: 2 })],
  ['game 63', 'B_AFA', layoutOf({}, { game: 63, classId: 0 })],
  ['21 mouse buttons', 'BBAVA', layoutOf({}, { classId: 0, mouseButtons: 21 })],
  ['63 mouse buttons', 'BBA_A', layoutOf({}, { classId: 0, mouseButtons: 63 })],
  ['key 126', 'BBIFF_gA', layoutOf({}, { onUnknownKeys: new Map([[126, spell(0)]]) })],
  ['the last slot', 'BBIFHP_gA', layoutOf({}, { onUnknownKeys: new Map([[4095, spell(0)]]) })],
  ['kind 5 without bytes', 'BBIFEKA', layoutOf({ '0:Backquote': unknown(5) })],
  ['kind 7', 'BBIFFP0AP8', layoutOf({ '0:KeyQ': unknown(7, 0, 255) })],
  [
    'all at once',
    'B___NThAUOf-W6oAgT_RVBldMr8Ro',
    {
      game: 63,
      classId: 63,
      mouseButtons: 63,
      bindings: new Map<Slot, Bindable>([
        ['0:KeyQ', spell(133)],
        ['0:KeyW', unknown(7, 255)],
        ['15:M20', { kind: 'item', id: 5 }],
      ]),
      onUnknownKeys: new Map([
        [383, unknown(5, 1, 2)],
        [510, macro('Pet')],
      ]),
    },
  ],
];

describe('opens with something unknown', () => {
  it.each(NEWER)('%s', (_, text, layout) => expectBothWays(text, layout));

  it('keeps all of it after an edit to another key', () => {
    for (const [, text] of NEWER) {
      const result = decodeLink(text);
      if (!result.ok) throw new Error(text);
      const edited = model.assign(result.layout, '3:KeyZ', spell(1));
      const again = decodeLink(encodeLink(edited));
      expect(again).toEqual({ ok: true, layout: edited });
      expect(encodeLink(model.clear(edited, '3:KeyZ'))).toBe(text);
    }
  });
});

describe('refused', () => {
  it.each([
    ['nothing', '', 'damaged'],
    ['version 0', 'ABAFA', 'damaged'],
    ['version 2', 'CBAFA', 'newer'],
    ['version 2, then a character outside the alphabet', 'C+', 'newer'],
    ['game 0', 'BAAFA', 'damaged'],
    ['0 mouse buttons', 'BBAAA', 'damaged'],
    ['slot 4,096', 'BBIFHQAAA', 'damaged'],
    ['slot 4,222, with key number 126', 'BBIFHQfgA', 'damaged'],
    ['count 2, but one entry', 'BBIFIAAA', 'damaged'],
    ['kind 7 with length 2, but one byte', 'BBIFEOgAA', 'damaged'],
    ['a name of 17 letters', 'BBIFEJRYWFhYWFhYWFhYWFhYWFhYWE', 'damaged'],
    ['byte FF in a name', 'BBIFEIf8', 'damaged'],
    ['/ in two bytes', 'BBIFEImBXg', 'damaged'],
    ['/ in three bytes', 'BBIFEIvBAV4', 'damaged'],
    ['half a surrogate pair', 'BBIFEIvbQXo', 'damaged'],
    ['above U+10FFFF', 'BBIFEIz0kICAA', 'damaged'],
    ['a character cut short', 'BBIFEInFBA', 'damaged'],
    ["an end that isn't 0", 'BBAFB', 'damaged'],
    ['one character too many', 'BBAFAA', 'damaged'],
    ['+', 'BB+FA', 'damaged'],
    ['=', 'BBAFA=', 'damaged'],
    ['a space', 'BBAFA ', 'damaged'],
    // Not in the spec's table.
    ['a 1 after the two end bits', 'BBIFFOEBR', 'damaged'],
    ['version 63', '_', 'newer'],
  ])('%s', (_, text, reason) => expect(decodeLink(text)).toEqual({ ok: false, reason }));

  // The same texts with that one fault put right, so the ones above fail for the reason given.
  it.each([
    ['BBIFEAA', spell(0)],
    ['BBIFEIvbP34', macro('\ud7ff')],
    ['BBIFEIz0j7-_A', macro('\u{10ffff}')],
  ])('but %s opens', (text, bindable) => {
    expectBothWays(text, layoutOf({ '0:Backquote': bindable }));
  });

  // A thousand times: a decoder that went through all of the text would time out.
  it.each(['A'.repeat(1e6), 'BBAF' + '_'.repeat(1e6)])('a million characters, at once', (text) => {
    for (let i = 0; i < 1000; i++) {
      expect(decodeLink(text)).toEqual({ ok: false, reason: 'damaged' });
    }
  });
});

it.each([
  ['127 unknown bytes', unknown(7, ...Array<number>(127).fill(255))],
  ['16 four-byte characters', macro('🔥'.repeat(16))],
])('the largest layout comes back equal: %s in every slot', (_, bindable) => {
  const layout = layoutOfNumbers(Array.from({ length: 4096 }, (_, number) => [number, bindable]));
  const text = encodeLink(layout);
  if (bindable.kind === 'unknown') expect(text).toHaveLength(704_519);
  expect(decodeLink(text)).toEqual({ ok: true, layout });
});

describe('fitMacroName', () => {
  it.each([
    ['', ''],
    ['Sixteen letters!', 'Sixteen letters!'],
    ['\ufeff<b>', '\ufeff<b>'],
    ['Seventeen letters', 'Seventeen letter'],
    ['🔥'.repeat(17), '🔥'.repeat(16)],
    ['fifteen letters🔥!', 'fifteen letters🔥'],
    ['a\ud83db', 'a\ufffdb'],
    ['\udd25\ud83d', '\ufffd\ufffd'],
  ])('%j becomes %j', (text, name) => {
    expect(fitMacroName(text)).toBe(name);
    const expected = encodeLink(layoutOf({ '0:KeyQ': macro(name) }));
    expect(encodeLink(layoutOf({ '0:KeyQ': macro(text) }))).toBe(expected);
  });
});

const onQ = (bindable: Bindable) => layoutOf({ '0:KeyQ': bindable });
const onNumber = (slot: number) => layoutOf({}, { onUnknownKeys: new Map([[slot, spell(1)]]) });

const UNWRITABLE: (readonly [string, Layout])[] = [
  ...[-1, 1.5, NaN, 2 ** 31].map((id) => [`id ${id}`, onQ(spell(id))] as const),
  ...[0, 64].map((game) => [`game ${game}`, layoutOf({}, { game })] as const),
  ...[0, 64].map((n) => [`${n} mouse buttons`, layoutOf({}, { mouseButtons: n })] as const),
  ['class 64', layoutOf({}, { classId: 64 })],
  ...[4, 8].map((kind) => [`unknown kind ${kind}`, onQ(unknown(kind))] as const),
  ['a byte 256', onQ(unknown(5, 256))],
  ['128 bytes', onQ(unknown(5, ...Array<number>(128).fill(0)))],
  ...[15, 4222].map((slot) => [`unknown key in slot ${slot}`, onNumber(slot)] as const),
];

it.each(UNWRITABLE)('encodeLink throws for %s', (_, layout) => {
  expect(() => encodeLink(layout)).toThrow(RangeError);
});

describe('any layout and any text', () => {
  const id = fc.oneof(fc.nat(), fc.nat(9), fc.constantFrom(0, 1, MAX_ID));
  const name = fc.string({ unit: 'binary', maxLength: 16, size: 'max' });
  const bytes = fc.array(fc.nat(255), { maxLength: 127, size: 'max' });
  const bindable: fc.Arbitrary<Bindable> = fc.oneof(
    fc.record({ kind: fc.constantFrom('spell', 'item', 'function', 'marker'), id }),
    fc.record({ kind: fc.constant('macro'), name }),
    fc.record({ kind: fc.constant('unknown'), kindNumber: fc.integer({ min: 5, max: 7 }), bytes }),
  );
  const entries = fc.uniqueArray(fc.tuple(fc.nat(4095), bindable), {
    maxLength: 60,
    size: 'max',
    selector: ([number]) => number,
  });
  const parts = fc.record({
    game: fc.integer({ min: 1, max: 63 }),
    classId: fc.nat(63),
    mouseButtons: fc.integer({ min: 1, max: 63 }),
  });

  it('a layout comes back equal, and the order of its assignments means nothing', async () => {
    await fc.assert(
      fc.property(entries, parts, (entries, parts) => {
        const layout = { ...layoutOfNumbers(entries), ...parts };
        const text = encodeLink(layout);
        expect(text).toMatch(/^[\w-]*[A-Za-z0-9]$/);
        expect(decodeLink(text)).toEqual({ ok: true, layout });
        const reversed = { ...layoutOfNumbers(entries.toReversed()), ...parts };
        expect(encodeLink(reversed)).toBe(text);
      }),
    );
  });

  /** Whether it opens. */
  function expectSameTextOrRefusal(text: string): boolean {
    const result = decodeLink(text);
    if (result.ok) expect(encodeLink(result.layout)).toBe(text);
    return result.ok;
  }
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const character = fc.constantFrom(...alphabet);

  it('a changed link is refused, or encodes back to itself', async () => {
    const texts = [...fixtures.links, { text: fixtures.everyKey }].map(({ text }) => text);
    const change = fc.record({
      text: fc.constantFrom(...texts, ...NEWER.map(([, text]) => text)),
      place: fc.nat(),
      removed: fc.nat(3),
      added: fc.string({ unit: character, maxLength: 4 }),
    });
    let opened = 0;
    await fc.assert(
      fc.property(change, ({ text, place, removed, added }) => {
        const at = place % (text.length + 1);
        const changed = text.slice(0, at) + added + text.slice(at + removed);
        if (changed !== text && expectSameTextOrRefusal(changed)) opened++;
      }),
      { numRuns: 1000 },
    );
    expect(opened).toBeGreaterThan(10); // about 60
  });

  it('random text gives a result', async () => {
    const inAlphabet = fc.string({ unit: character, size: 'max', maxLength: 200 });
    const text = fc.oneof(
      fc.string({ unit: 'binary' }),
      inAlphabet.map((rest) => `BBAF${rest}`),
    );
    await fc.assert(fc.property(text, (text) => void expectSameTextOrRefusal(text)));
  });
});

it('gives the lengths in ADR 0004', () => {
  const places = LAYERS.flatMap((layer) => KEY_ORDER.map((key) => model.slotOf(layer, key)));
  const lengthOf = (binds: number) => {
    const entries = Array.from({ length: binds }, (_, i) => [
      places[Math.floor((i * 2016) / binds)],
      i < 18 ? macro('Sixteen letters!') : spell(1337374),
    ]);
    const layout = layoutOf(Object.fromEntries(entries), { mouseButtons: 20 });
    return `https://ulkden.github.io/wow-keybinder/#${encodeLink(layout)}`.length;
  };
  expect([120, 250, 266, 267].map(lengthOf)).toEqual([1099, 1805, 1896, 1902]);
});
