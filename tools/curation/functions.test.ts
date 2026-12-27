import { expect, it } from 'vitest';
import description from '../../docs/link-format.md?raw';
import fixed from '../../src/core/fixtures/function-numbers.json';
import { BINDINGS } from './functions.ts';
import { markers } from './markers.ts';

// If one of these fails, links that people have shared could open wrongly (N1). If a number changed,
// correct the curation. If one was added, add it at the end of the fixture too, and to the table in
// docs/link-format.md.

const FIXED = fixed.functions
  .flatMap((row) => row.split(' '))
  .map((command, i) => [i + 1, command] as const);

it('gives every function its fixed number', () => {
  const numbers = BINDINGS.map(([number, command]) => [number, command] as const);
  expect(numbers.sort(([a], [b]) => a - b)).toEqual(FIXED);
});

it('has the same functions in docs/link-format.md', () => {
  const start = description.indexOf('### Functions');
  const section = description.slice(start, description.indexOf('\n## ', start));
  const rows = [...section.matchAll(/^\| (\d+) \| (.+) \|$/gm)];
  const functions = rows.flatMap(([, from, commands = '']) => {
    // "SETVIEW1 to SETVIEW5" stands for all five.
    const row = commands.split(', ').flatMap((command) => {
      const [, letters, first, last] = /^(.*?)(\d+) to \1(\d+)$/.exec(command) ?? [];
      if (!letters) return [command];
      const numbers = Array.from({ length: Number(last) + 1 }, (_, i) => i);
      return numbers.slice(Number(first)).map((number) => letters + number);
    });
    return row.map((command, i) => [Number(from) + i, command]);
  });
  expect(functions).toEqual(FIXED);
});

it('has the same markers in docs/link-format.md', () => {
  const [, names = ''] = /^- \*\*Markers\*\* are 1 to 8 .*?\((.+?)\)/m.exec(description) ?? [];
  const entries = markers.blocks.flatMap((block) => block.entries);
  const byNumber = new Map(entries.map(({ ids, name }) => [ids[0], name]));
  expect(names.split(', ')).toEqual([1, 2, 3, 4, 5, 6, 7, 8].map((id) => byNumber.get(id)));
  expect([...byNumber.keys()].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
});
