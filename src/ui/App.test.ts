import { render } from 'svelte/server';
import { expect, it } from 'vitest';
import { EMPTY_LAYOUT } from '../core/layout.ts';
import App from './App.svelte';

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
  expect(body.includes('role="toolbar"')).toBe(heading !== 'Choose your class');
  expect(body).toMatch(/<footer[^>]*>[^<]*not associated with or endorsed by Blizzard/);
});
