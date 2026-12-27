export const MODIFIERS = ['shift', 'ctrl', 'alt', 'command'] as const;
export type Modifier = (typeof MODIFIERS)[number];
export const MODIFIER_NAMES: Readonly<Record<Modifier, string>> = {
  shift: 'Shift',
  ctrl: 'Ctrl',
  alt: 'Alt',
  command: 'Command',
};

/** One bit for each held modifier; 0 is the base layer. */
export const LAYERS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] as const;
export type Layer = (typeof LAYERS)[number];

// Links hold these numbers, so they never change (N1).
const BITS: Record<Modifier, number> = { shift: 1, ctrl: 2, alt: 4, command: 8 };

export function toggleModifier(layer: Layer, modifier: Modifier): Layer {
  return (layer ^ BITS[modifier]) as Layer;
}

export function hasModifier(layer: Layer, modifier: Modifier): boolean {
  return (layer & BITS[modifier]) !== 0;
}

/** "Shift+Ctrl+Q", or "Q" on the base layer. Always in the order of `MODIFIERS`. */
export function withModifiers(layer: Layer, key: string): string {
  const held = MODIFIERS.filter((modifier) => hasModifier(layer, modifier));
  return [...held.map((modifier) => MODIFIER_NAMES[modifier]), key].join('+');
}
