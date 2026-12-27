import { render } from 'svelte/server';
import { expect, it } from 'vitest';
import type { Names } from '../core/describe.ts';
import type { Layer } from '../core/layers.ts';
import { slotOf, type Bindable } from '../core/layout.ts';
import Keyboard from './Keyboard.svelte';
import { loadNames } from './load-names.ts';

const names = await loadNames();

/** The markup of the Q key with something on it, on the base layer. */
function keyQ(bindable: Bindable, known: Names | undefined): string {
  const bindings = new Map([[slotOf(0, 'KeyQ'), bindable]]);
  const { body } = render(Keyboard, { props: { bindings, layer: 0, names: known } });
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
  [11, ['Shift+Ctrl+Command+Q', 'Shift+Ctrl+Command+W, macro Three']],
])('shows what is on layer %i, and only that', (layer, expected) => {
  const macro = (name: string): Bindable => ({ kind: 'macro', name });
  const bindings = new Map([
    [slotOf(0, 'KeyQ'), macro('Base')],
    [slotOf(1, 'KeyQ'), macro('Shifted')],
    [slotOf(11, 'KeyW'), macro('Three')],
  ]);
  const { body } = render(Keyboard, { props: { bindings, layer, names } });
  const labels = [...body.matchAll(/<button[^>]*aria-label="([^"]*)"/g)].map(([, name]) => name);
  expect(labels.filter((name) => /(^|\+)[QW](,|$)/.test(name!))).toEqual(expected);
  expect(body.match(/data-short/g)).toHaveLength(1);
});
