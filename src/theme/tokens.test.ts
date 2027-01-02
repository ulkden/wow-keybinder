import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CLASS_IDS } from '../core/link-numbers.ts';

const SRC = join(import.meta.dirname, '..');
const TOKENS = join('theme', 'tokens.css');

/** Which colours may meet. Components use only these; add a new combination here first. */
const SURFACES = ['page', 'panel', 'raised', 'well'];
const PAIRS: [atLeast: number, foreground: string, backgrounds: string[]][] = [
  [4.5, 'text', [...SURFACES, 'button-hover']],
  [4.5, 'text-muted', SURFACES],
  [4.5, 'text-disabled', SURFACES],
  [4.5, 'text-warning', SURFACES],
  [4.5, 'text-accent', [...SURFACES, 'button', 'button-hover']],
  [4.5, 'key-letter', ['key-outline']],
  ...Object.keys(CLASS_IDS).map((name): (typeof PAIRS)[number] => [
    4.5,
    `class-${name}`,
    ['panel', 'raised'],
  ]),
  [4.5, 'well', ['selected']],
  [3, 'border', [...SURFACES, 'button']],
  [3, 'border-hover', [...SURFACES, 'button-hover']],
  [3, 'selected', [...SURFACES, 'button', 'button-hover', 'border']],
  [3, 'focus', SURFACES],
];
const WITHOUT_PAIR = {
  line: 'decoration: nothing may depend on it',
  backdrop: 'nothing is drawn on it',
};

/** The name and value of every declaration. A selector such as `a:hover {` isn't one. */
const declarations = (css: string) =>
  [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([\w-]+)\s*:\s*([^;{}]+)(?=[;}])/g)].map(
    ([, name = '', value = '']) => ({ name, value: value.trim() }),
  );

const declared = declarations(readFileSync(join(SRC, TOKENS), 'utf8'));
const tokens = new Map(declared.map(({ name, value }) => [name, value]));

/** WCAG's contrast ratio of two `#rrggbb` colours. */
function contrast(one: string, other: string): number {
  const luminance = (colour: string) => {
    const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((at) => {
      const channel = parseInt(colour.slice(at, at + 2), 16) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const [dark = 0, light = 0] = [luminance(one), luminance(other)].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}

const RESERVED = /^--(color|size|space|font|line-height)-/;
const RAW_COLOUR = new RegExp(
  [
    /#[\da-f]{3,8}\b/,
    /\b(rgba?|hsla?|hwb|(ok)?lab|(ok)?lch|color(-mix)?|light-dark)\(/,
    /(?<![\w-])(aqua|black|blue|fuchsia|gray|green|lime|maroon|navy|olive|purple|red)(?![\w-])/,
    /(?<![\w-])(silver|teal|white|yellow|grey|orange|gold)(?![\w-])/,
  ]
    .map(({ source }) => source)
    .join('|'),
  'i',
);

/** The custom properties that a value uses. */
const used = (value: string) =>
  [...value.matchAll(/var\(\s*(--[\w-]+)/g)].map(([, name = '']) => name);

const namesIn = (css: string) => new Set(declarations(css).map(({ name }) => name));

/**
 * What CSS outside the token file does that only the token file may do, and the custom properties
 * it uses that are neither a token nor `known`: declared in any of the scanned files.
 */
const problems = (css: string, known = namesIn(css)) =>
  declarations(css).flatMap(({ name, value }) => [
    ...(RESERVED.test(name) ? [`declares ${name}`] : []),
    ...(RAW_COLOUR.test(value) ? [`raw colour in ${name}: ${value}`] : []),
    ...used(value)
      .filter((property) => !tokens.has(property) && !known.has(property))
      .map((property) => `unknown property ${property}`),
  ]);

describe('the contrast function', () => {
  it('gives the known ratios, in either order', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 10);
    expect(contrast('#ffffff', '#000000')).toBeCloseTo(21, 10);
  });

  it('tells apart the greys on either side of 4.5', () => {
    expect(contrast('#767676', '#ffffff')).toBeGreaterThan(4.5);
    expect(contrast('#777777', '#ffffff')).toBeLessThan(4.5);
  });
});

describe('the tokens', () => {
  it.each(
    PAIRS.flatMap(([atLeast, foreground, backgrounds]) =>
      backgrounds.map((background) => [foreground, background, atLeast] as const),
    ),
  )('%s on %s has a contrast of at least %d', (foreground, background, atLeast) => {
    const colours = [foreground, background].map((name) => tokens.get(`--color-${name}`) ?? '');
    for (const colour of colours) expect(colour).toMatch(/^#[\da-f]{6}$/);
    expect(contrast(colours[0]!, colours[1]!)).toBeGreaterThanOrEqual(atLeast);
  });

  it('are each declared once', () => {
    expect(declared.map(({ name }) => name)).toEqual([...tokens.keys()]);
  });

  it('have reserved names, so that no other file can declare them', () => {
    expect([...tokens.keys()].filter((name) => !RESERVED.test(name))).toEqual([]);
  });

  it('hold a raw colour only if they are called a colour', () => {
    const raw = declared.filter(({ value }) => RAW_COLOUR.test(value)).map(({ name }) => name);
    expect(raw.filter((name) => !name.startsWith('--color-'))).toEqual([]);
  });

  it('use only other tokens', () => {
    const all = declared.flatMap(({ value }) => used(value));
    expect(all.filter((name) => !tokens.has(name))).toEqual([]);
  });

  it('have every colour in a pair or in the list of exceptions, not both', () => {
    const paired = new Set(PAIRS.flatMap(([, foreground, on]) => [foreground, ...on]));
    const colours = [...tokens.keys()].filter((name) => name.startsWith('--color-'));
    expect(colours.sort()).toEqual(
      [...paired, ...Object.keys(WITHOUT_PAIR)].map((name) => `--color-${name}`).sort(),
    );
  });
});

describe('CSS outside the token file', () => {
  const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.(css|svelte)$/.test(file) && file !== TOKENS)
    .map((file) => {
      const text = readFileSync(join(SRC, file), 'utf8');
      const blocks = [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)];
      return [
        file,
        file.endsWith('.css') ? text : blocks.map(([, css]) => css).join('\n'),
      ] as const;
    });

  const known = new Set(files.flatMap(([, css]) => [...namesIn(css)]));

  it('is found by the scan', () => {
    const found = files.filter(([, css]) => declarations(css).length > 0).map(([file]) => file);
    expect(found).toEqual(expect.arrayContaining(['app.css', join('ui', 'App.svelte')]));
  });

  it.each(files)('%s uses only names that exist, and no raw colour', (_, css) => {
    expect(problems(css, known)).toEqual([]);
  });

  it('may use a property that another file declares', () => {
    const css = 'a { width: var(--key-width); }';
    expect(problems(css)).toHaveLength(1);
    expect(problems(css, namesIn('b { --key-width: 3rem; }'))).toEqual([]);
  });

  it.each([
    'a { color: #fff }',
    'a { color: #FFD100; }',
    'a { border: 1px solid gold; }',
    'a:hover { background: linear-gradient(White, var(--color-page)); }',
    'a { box-shadow: 0 0 1px rgb(0 0 0); }',
    'a { color: color-mix(in srgb, var(--color-page), var(--color-text)); }',
    'a { --glow: oklch(0.9 0.1 90); }',
    '@media (min-width: 40rem) { a { color: red } }',
    ':root { --color-text: var(--color-page); }',
    'a { --space-7: 3rem; }',
    'a { color: var(--color-pannel); }',
    'a { padding: var(--space-1) var( --space-9 ); }',
    'a { color: var(--colour-page); }',
    'a { color: var(--glow, var(--color-page)); }',
    'a { --size-slot: 3rem; }',
  ])('the scan reports %s', (css) => {
    expect(problems(css)).toHaveLength(1);
  });

  it.each([
    'a { white-space: nowrap; color: var(--color-text); }',
    'a { transition: white-space 1s; }',
    'a { --slot-size: 3rem; width: var(--slot-size); }',
    '/* color: gold; */ a { margin: 0; }',
    '#fade a.red:hover, .gold { margin: 0; }',
  ])('the scan accepts %s', (css) => {
    expect(problems(css)).toEqual([]);
  });
});
