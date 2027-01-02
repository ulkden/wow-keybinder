<script lang="ts">
  import { describe, fullName, type Names } from '../core/describe.ts';
  import type { KeyBox } from '../core/geometry.ts';
  import type { KeyName } from '../core/key-names.ts';
  import type { KeyId } from '../core/keys.ts';
  import type { Bindable } from '../core/layout.ts';

  interface Props {
    /** Its place and its label */
    box: KeyBox<KeyId> & Pick<KeyName, 'label'>;
    /** With the modifiers that are on: "Shift+Q" */
    name: string;
    /** What a system does with the combination, if it uses it: it gets a sign and is in the name. */
    note: string | undefined;
    /** Its own assignment, never the layout: an edit redraws only the keys that it changes (N8). */
    bindable: Bindable | undefined;
    /** With nothing of its own: what the plain key does. It shows faded. */
    plain: Bindable | undefined;
    names: Names | undefined;
    /** The one key that Tab reaches */
    isTabStop: boolean;
    /** It would take what is dragged. */
    isTarget: boolean;
    /** `undefined` when keys can't be selected */
    isSelected: boolean | undefined;
    onpress: () => void;
    onfocuschange: (hasFocus: boolean) => void;
    onpointerdown: (event: PointerEvent) => void;
    onpointermove: (event: PointerEvent) => void;
    onpointerleave: (event: PointerEvent) => void;
    onkeydown: (event: KeyboardEvent) => void;
  }
  let {
    box,
    name,
    note,
    bindable,
    plain,
    names,
    isTabStop,
    isTarget,
    isSelected,
    onpress,
    onfocuschange,
    onpointerdown,
    onpointermove,
    onpointerleave,
    onkeydown,
  }: Props = $props();

  const visible = $derived(bindable ?? plain);
  const shown = $derived(visible && describe(visible, names));
  let button: HTMLButtonElement;

  export function focus() {
    button.focus();
  }

  function clicked(event: MouseEvent) {
    // Older Safari doesn't do it, and the arrow keys need the focus. The key must not move away.
    button.focus({ preventScroll: true });
    // The second click of a double click would take back what the first one did.
    if (event.detail <= 1) onpress();
  }

  function focused() {
    onfocuschange(true);
    // Browsers don't always scroll to a key that is partly in view. Not on a click: the key would
    // move away under the pointer.
    if (button.matches(':focus-visible'))
      button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
</script>

<button
  class={['slot', { noted: note, target: isTarget, faded: !bindable && plain }]}
  aria-label={fullName(name, bindable, names, note, plain)}
  data-key={box.key}
  aria-pressed={isSelected}
  tabindex={isTabStop ? 0 : -1}
  style:left="calc({box.x} * var(--size-slot))"
  style:top="calc({box.y} * var(--size-slot))"
  style:width="calc({box.width} * var(--size-slot) - var(--space-1))"
  style:height="calc({box.height} * var(--size-slot) - var(--space-1))"
  bind:this={button}
  onfocus={focused}
  onblur={() => onfocuschange(false)}
  {onpointerdown}
  {onpointermove}
  {onpointerleave}
  onclick={clicked}
  {onkeydown}
>
  {#if shown}
    <span class="label">{box.label}</span>
    <span class={bindable ? 'assigned' : 'plain'} data-short={shown.short} data-rank={shown.rank}
    ></span>
  {:else}
    {box.label}
  {/if}
</button>

<style>
  .slot {
    position: absolute;
    display: flex; /* puts the label at the top */
    font-size: var(--font-size-xs);
    line-height: var(--line-height-heading);
    text-align: start;
    /* Room for the ring. With more, the space bar wouldn't fit at 320 px. */
    scroll-margin-inline: var(--space-2);
    /* On a phone, the line of the keyboard may cover that much. */
    scroll-margin-block-end: var(--covered, var(--space-6));
  }

  /* Dashed, unlike the ring of the focus, which it replaces */
  .slot.target {
    z-index: 1;
    outline: var(--size-ring) dashed var(--color-text);
    outline-offset: 1px;
  }

  /* Dotted too, because colour alone isn't enough. The sign also works with an icon. */
  .slot.faded {
    border-style: dotted;
  }

  .label,
  .assigned::before,
  .plain::before {
    overflow: hidden;
    white-space: nowrap;
  }

  .assigned,
  .plain {
    position: absolute;
    inset: auto 1px 1px;
    display: flex;
    justify-content: space-between;
    gap: 2px;
  }

  /*
    WCAG 2.5.3 wants a control's label in its name. We take the character as the label; this text
    says what is on the key, and stands in for the icon. Drawn here, it isn't part of the button's
    text. axe doesn't see it then, so a clean result doesn't confirm that reading.
  */
  .assigned::before,
  .plain::before {
    content: attr(data-short);
  }

  .assigned::after,
  .plain::after {
    content: attr(data-rank);
  }

  /* By colour, not `opacity`: the tests of the tokens know its contrast. */
  .plain {
    color: var(--color-text-muted);
  }

  /* Where the tick of a selected key goes too. The name says it, so the sign needs no text there. */
  .noted::before {
    content: '!';
    position: absolute;
    top: 0;
    right: 0;
    padding: 0 3px;
    background: var(--color-well); /* over a long label, and later over an icon */
    color: var(--color-text-warning);
    font-weight: bold;
  }
</style>
