import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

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

const RESERVED = /^--(color|space|font|line-height)-/;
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

/** What CSS outside the token file does that only the token file may do. */
const problems = (css: string) =>
  declarations(css).flatMap(({ name, value }) => [
    ...(RESERVED.test(name) ? [`declares ${name}`] : []),
    ...(RAW_COLOUR.test(value) ? [`raw colour in ${name}: ${value}`] : []),
    ...[...value.matchAll(/var\(\s*(--[\w-]+)/g)]
      .map(([, used = '']) => used)
      .filter((used) => RESERVED.test(used) && !tokens.has(used))
      .map((used) => `unknown token ${used}`),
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

  it('is found by the scan', () => {
    const found = files.filter(([, css]) => declarations(css).length > 0).map(([file]) => file);
    expect(found).toEqual(expect.arrayContaining(['app.css', join('ui', 'App.svelte')]));
  });

  it.each(files)('%s takes its colours from tokens that exist', (_, css) => {
    expect(problems(css)).toEqual([]);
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
