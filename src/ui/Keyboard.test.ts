import { render } from 'svelte/server';
import { expect, it } from 'vitest';
import type { Names } from '../core/describe.ts';
import { slotOf, type Bindable } from '../core/layout.ts';
import Keyboard from './Keyboard.svelte';
import { loadNames } from './load-names.ts';

const names = await loadNames();

/** The markup of the Q key with something on it. */
function keyQ(bindable: Bindable, known: Names | undefined): string {
  const bindings = new Map([[slotOf(0, 'KeyQ'), bindable]]);
  const { body } = render(Keyboard, { props: { bindings, names: known } });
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
