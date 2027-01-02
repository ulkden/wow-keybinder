import { render } from 'svelte/server';
import { expect, it } from 'vitest';
import type { Names } from '../core/describe.ts';
import type { Layer } from '../core/layers.ts';
import { slotOf, type Bindable } from '../core/layout.ts';
import Keyboard from './Keyboard.svelte';
import { loadData } from './load-data.ts';

const { names } = await loadData();

/** The markup of the Q key with something on it, on the base layer. */
function keyQ(bindable: Bindable, known: Names | undefined): string {
  const bindings = new Map([[slotOf(0, 'KeyQ'), bindable]]);
  const { body } = render(Keyboard, {
    props: { bindings, mouseButtons: 5, layer: 0, system: 'macOS', names: known },
  });
  return /<button[^>]*aria-label="Q[",].*?<\/button>/s.exec(body)?.[0] ?? '';
}

it.each<[string, Bindable, Names | undefined, short: string, rank?: string]>([
  ['Q, Action Button 1', { kind: 'function', id: 32 }, names, 'AB1'],
  ['Q, Fireball (Rank 4)', { kind: 'spell', id: 3140 }, names, 'Fir', '4'],
  ['Q, macro Burst', { kind: 'macro', name: 'Burst' }, names, 'Burs'],
  ['Q, unknown assignment', { kind: 'spell', id: 0 }, names, '?'],
  ['Q, name not loaded', { kind: 'spell', id: 3140 }, undefined, '…'],
])('shows "%s"', (name, bindable, known, short, rank) => {
  const key = keyQ(bindable, known);
  expect(/aria-label="([^"]*)"/.exec(key)?.[1]).toBe(name);
  expect(/data-short="([^"]*)"/.exec(key)?.[1]).toBe(short);
  expect(/data-rank="([^"]*)"/.exec(key)?.[1]).toBe(rank);
});

it('shows the name of a macro as text (N3)', () => {
  const key = keyQ({ kind: 'macro', name: '<b>&"' }, names);
  expect(key).toContain('aria-label="Q, macro &lt;b>&amp;&quot;"');
  expect(key).not.toContain('<b>');
});

it.each<[Layer, string[]]>([
  [0, ['Q, macro Base', 'W']],
  [1, ['Shift+Q, macro Shifted', 'Shift+W']],
  [11, ['Shift+Ctrl+Command+Q, empty, plain key: macro Base', 'Shift+Ctrl+Command+W, macro Three']],
])('shows what is on layer %i, or faded what the plain key does', (layer, expected) => {
  const macro = (name: string): Bindable => ({ kind: 'macro', name });
  const bindings = new Map([
    [slotOf(0, 'KeyQ'), macro('Base')],
    [slotOf(1, 'KeyQ'), macro('Shifted')],
    [slotOf(11, 'KeyW'), macro('Three')],
  ]);
  const { body } = render(Keyboard, {
    props: { bindings, mouseButtons: 5, layer, system: 'macOS', names },
  });
  const labels = [...body.matchAll(/<button[^>]*aria-label="([^"]*)"/g)].map(([, name]) => name);
  expect(labels.filter((name) => /(^|\+)[QW](,|$)/.test(name!))).toEqual(expected);
  expect(body.match(/class="assigned/g)).toHaveLength(1);
});

it.each([
  [2, 2],
  [40, 20],
])('shows the mouse of a layout with %i buttons', (mouseButtons, shown) => {
  const macro: Bindable = { kind: 'macro', name: 'Burst' };
  const bindings = new Map([
    [slotOf(1, 'M2'), macro],
    [slotOf(1, 'M3'), macro],
  ]);
  const { body } = render(Keyboard, {
    props: { bindings, mouseButtons, layer: 1, system: 'macOS', names, onstep: () => {} },
  });
  const status = /<span role="status">(.*?)<\/span><\/span>/.exec(body)?.[1];
  expect(status?.replace(/<[^>]*>/g, '')).toBe(`Mouse buttons: ${shown}`);
  const add = /<button[^>]*aria-label="Add a mouse button"[^>]*>/.exec(body)?.[0];
  expect(add).toContain(`aria-disabled="${shown === 20}"`);
  const row = body.slice(body.indexOf('aria-label="Mouse"'));
  const labels = [...row.matchAll(/<button[^>]*aria-label="([^"]*)"/g)].map(([, name]) => name);
  expect(labels).toHaveLength(shown + 2);
  expect(labels.slice(0, 2)).toEqual(['Shift+M1', 'Shift+M2, macro Burst']);
  expect(labels.slice(-2)).toEqual(['Shift+Wheel Up', 'Shift+Wheel Down']);
});

it.each([
  [3, ''],
  [2, '1 assignment hidden'],
  [1, '2 assignments hidden'],
])('with %i mouse buttons, a second live region says "%s"', (mouseButtons, text) => {
  const macro: Bindable = { kind: 'macro', name: 'Burst' };
  const bindings = new Map([
    [slotOf(0, 'M2'), macro],
    [slotOf(1, 'M3'), macro],
  ]);
  const { body } = render(Keyboard, {
    props: { bindings, mouseButtons, layer: 0, system: 'macOS', names },
  });
  const regions = [...body.matchAll(/<span[^>]*role="status"[^>]*>([^<]*)/g)];
  expect(regions.map(([, content]) => content!.trim())).toEqual(['Mouse buttons:', text]);
});

it.each([
  [true, 'Tap a key to read it in full.'],
  [false, ''],
])('before a key is chosen, with phone %s the line says "%s"', (phone, text) => {
  const { body } = render(Keyboard, {
    props: { bindings: new Map(), mouseButtons: 5, layer: 0, system: 'macOS', names, phone },
  });
  expect(/<p class="line[^>]*>([^<]*)/.exec(body)?.[1]?.trim()).toBe(text);
});

it('marks a combination that a system uses, with something on it or not', () => {
  const macro: Bindable = { kind: 'macro', name: 'Burst' };
  const bindings = new Map([[slotOf(2, 'ArrowUp'), macro]]);
  const { body } = render(Keyboard, {
    props: { bindings, mouseButtons: 5, layer: 2, system: 'macOS', names },
  });
  const keys = [...body.matchAll(/<button class="([^"]*)" aria-label="([^"]*)"/g)];
  const classOf = (name: string) => keys.find(([, , label]) => label === name)?.[1]?.split(' ');
  expect(classOf('Ctrl+Up Arrow, macro Burst, macOS: opens Mission Control')).toContain('noted');
  expect(classOf('Ctrl+M1, macOS: refused by the game')).toContain('noted');
  expect(classOf('Ctrl+Q')).not.toContain('noted');
});
