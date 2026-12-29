// What the page says about the parts of a layout that it doesn't know. They stay in the layout (N1).
import { classNameOf, type Menu } from './catalog.ts';
import { isUnknown, type Names } from './describe.ts';
import { KEYS, MAX_MOUSE_BUTTONS } from './keys.ts';
import { LAYERS } from './layers.ts';
import { isVisible, slotOf, unknownParts, type Layout } from './layout.ts';

/** `undefined` if the page knows all of it. `names` is `undefined` as long as they aren't loaded. */
export function unknownNote(
  layout: Layout,
  menu: Menu,
  names: Names | undefined,
): string | undefined {
  // Not `kinds`: it also counts hidden mouse buttons, and leaves out missing ids.
  const { game, mouseButtons, keys } = unknownParts(layout);
  const sentences: string[] = [];
  if (game) {
    sentences.push("This page doesn't know the game of this layout, so it can only be looked at.");
  } else if (layout.classId !== 0 && !classNameOf(menu, layout)) {
    sentences.push("This page doesn't know the class of this layout.");
  }
  if (showsUnknown(layout, names)) {
    sentences.push('A "?" on a key is an assignment that this page doesn\'t know.');
  }
  if (keys > 0) {
    const start = keys === 1 ? '1 assignment is on a key' : `${keys} assignments are on keys`;
    sentences.push(`${start} that this page doesn't have.`);
  }
  if (mouseButtons) {
    sentences.push(
      `The layout has ${layout.mouseButtons} mouse buttons, and this page shows ${MAX_MOUSE_BUTTONS}.`,
    );
  }
  if (sentences.length === 0) return undefined;
  const end =
    'All of it stays in the link. A reload may bring a newer version of this page that knows it. ' +
    'If not, the link may be old or damaged.';
  return [...sentences, end].join(' ');
}

/** A "?" is on a key or mouse button that the page shows, on any layer. */
function showsUnknown(layout: Layout, names: Names | undefined): boolean {
  const visible = KEYS.filter((key) => isVisible(layout, key));
  return LAYERS.some((layer) =>
    visible.some((key) => {
      const bindable = layout.bindings.get(slotOf(layer, key));
      return !!bindable && isUnknown(bindable, names);
    }),
  );
}
