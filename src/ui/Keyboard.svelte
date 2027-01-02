<script module lang="ts">
  /**
   * Where the pointer was last, anywhere in the window. From the start of the page, because the
   * keyboard can appear under a pointer that rests since the click on a class.
   */
  let pointerAt: { x: number; y: number } | undefined;
  // On the window, so that it runs after the handler of a key. The unit tests have none.
  if (typeof window !== 'undefined')
    window.addEventListener('pointermove', ({ clientX: x, clientY: y }) => (pointerAt = { x, y }));
</script>

<script lang="ts">
  import { fullName, type Names } from '../core/describe.ts';
  import {
    ANSI_104,
    mouseRow,
    neighbour,
    type Direction,
    type Geometry,
  } from '../core/geometry.ts';
  import { keyName } from '../core/key-names.ts';
  import { MAX_MOUSE_BUTTONS, MIN_MOUSE_BUTTONS, MOUSE_BUTTONS, type KeyId } from '../core/keys.ts';
  import { withModifiers, type Layer } from '../core/layers.ts';
  import { countHidden, isVisible, plainOf, slotOf, type Layout } from '../core/layout.ts';
  import { systemNote, type System } from '../core/system-shortcuts.ts';
  import Key from './Key.svelte';
  import { isPlain } from './key-presses.ts';

  const ARROWS: Partial<Record<string, Direction>> = {
    ArrowLeft: 'left',
    ArrowRight: 'right',
    ArrowUp: 'up',
    ArrowDown: 'down',
  };

  type Toolbar = 'Keyboard' | 'Mouse';

  interface Props {
    bindings: Layout['bindings'];
    /** From a link up to 63, but the row shows at most 20. */
    mouseButtons: number;
    /** The layer that the modifier buttons show */
    layer: Layer;
    system: System;
    /** `undefined` as long as they aren't loaded */
    names: Names | undefined;
    selectedKey?: KeyId | undefined;
    /** The key that would take what is dragged */
    dropKey?: KeyId | undefined;
    /** Without it, the keys can only be looked at. */
    onpress?: ((key: KeyId) => void) | undefined;
    /** A press that may become a drag */
    ongrab?: ((event: PointerEvent, key: KeyId) => void) | undefined;
    /** Delete or Backspace on a key. Without it, they do nothing. */
    onclear?: ((key: KeyId) => void) | undefined;
    /** One mouse button more or less. Without it, the count can't be changed. */
    onstep?: ((step: 1 | -1) => void) | undefined;
    /** The line stays in view, and keeps its key when the focus goes elsewhere. */
    phone?: boolean;
  }
  let {
    bindings,
    mouseButtons,
    layer,
    system,
    names,
    selectedKey,
    dropKey,
    onpress,
    ongrab,
    onclear,
    onstep,
    phone = false,
  }: Props = $props();

  const count = $derived(Math.min(MAX_MOUSE_BUTTONS, mouseButtons));
  const lastButton = $derived(MOUSE_BUTTONS[count - 1]);
  const hidden = $derived(countHidden({ mouseButtons, bindings }));
  const isShown = (key: KeyId) => isVisible({ mouseButtons }, key);

  /** In each toolbar, the one key that Tab reaches: the last that had the focus. */
  const tabStops = $state<Record<Toolbar, KeyId>>({ Keyboard: 'Escape', Mouse: 'M1' });
  const keys: Partial<Record<KeyId, Key>> = {};

  // The line below is about the key with the pointer or the focus, whichever came last.
  let withFocus: KeyId | undefined;
  let withPointer: KeyId | undefined;
  let current = $state<KeyId>();
  const line = $derived.by(() => {
    if (!current || !isShown(current)) return phone ? 'Tap a key to read it in full.' : '';
    const bindable = bindings.get(slotOf(layer, current));
    const note = systemNote(system, layer, current);
    const plain = plainOf(bindings, layer, current);
    const isEmpty = !bindable && !plain;
    if (isEmpty && !note && !phone) return '';
    const name = withModifiers(layer, keyName(current, system).name);
    // Without "empty", a tap would look as if it had failed.
    return fullName(isEmpty && phone ? `${name}, empty` : name, bindable, names, note, plain);
  });

  /**
   * In px, the most that the line has taken. It keeps that when it gets shorter: a shorter page that
   * is scrolled to its end would move under the mouse. Not on a phone: the room of upright would
   * cover the keyboard on its side.
   */
  let lineRoom = $state(0);
  /** The same for the mouse row, which can take two lines: "−" and "+" would move away. */
  let mouseRoom = $state(0);

  // Before the page changes: a button that goes hands its focus to the last one that stays.
  $effect.pre(() => {
    if (lastButton && withFocus && !isShown(withFocus)) keys[lastButton]?.focus();
    // It may come back under a pointer that hasn't moved.
    if (withPointer && !isShown(withPointer)) pointerLeft();
  });

  /** On a phone it stays when the focus goes to a modifier button: what is it with Shift? */
  const nextCurrent = () => withFocus ?? withPointer ?? (phone ? current : undefined);

  function focusChanged(toolbar: Toolbar, key: KeyId, hasFocus: boolean) {
    withFocus = hasFocus ? key : undefined;
    current = nextCurrent();
    if (hasFocus) tabStops[toolbar] = key;
  }

  /**
   * Not on `pointerenter`: that also comes when the arrow keys scroll another key under a resting
   * pointer. WebKit then sends a `pointermove` too, with the old position. The first position is
   * only remembered, because it may be WebKit's own. A finger only scrolls here: its tap gives the
   * focus.
   */
  function pointerMoved(event: PointerEvent, key: KeyId) {
    const { clientX: x, clientY: y, pointerType } = event;
    if (pointerType === 'touch') return;
    if (!pointerAt || (x === pointerAt.x && y === pointerAt.y)) return;
    current = withPointer = key;
  }

  function pointerLeft() {
    withPointer = undefined;
    current = nextCurrent();
  }

  /** A click between two keys leaves the focus where it was, or the arrow keys would move nothing. */
  function keepFocus(event: MouseEvent) {
    if (event.target instanceof Element && event.target.matches('.board')) event.preventDefault();
  }

  function keyPressed(event: KeyboardEvent, geometry: Geometry<KeyId>, on: KeyId) {
    // With a modifier it is the browser's: Alt+Left goes back.
    if (!isPlain(event)) return;
    const direction = ARROWS[event.key];
    if (direction) {
      event.preventDefault(); // at the edge too, or the page would scroll
      const next = neighbour(geometry, on, direction);
      if (next) keys[next]?.focus();
    } else if (onclear && (event.key === 'Delete' || event.key === 'Backspace')) {
      onclear(on);
    }
  }
</script>

{#snippet board(toolbar: Toolbar, geometry: Geometry<KeyId>)}
  <!-- The tabindex keeps Firefox from making it a Tab stop of its own when it scrolls. -->
  <div class="scroller" role="toolbar" aria-label={toolbar} tabindex="-1" onmousedown={keepFocus}>
    <!-- The content security policy blocks a `style` attribute, but not these directives. -->
    <div
      class="board"
      style:width="calc({geometry.width} * var(--size-slot))"
      style:height="calc({geometry.height} * var(--size-slot))"
    >
      {#each geometry.keys as box (box.key)}
        <Key
          bind:this={keys[box.key]}
          box={{ ...box, label: keyName(box.key, system).label }}
          name={withModifiers(layer, keyName(box.key, system).name)}
          note={systemNote(system, layer, box.key)}
          bindable={bindings.get(slotOf(layer, box.key))}
          plain={plainOf(bindings, layer, box.key)}
          {names}
          isTabStop={box.key === (isShown(tabStops[toolbar]) ? tabStops[toolbar] : lastButton)}
          isTarget={dropKey === box.key}
          isSelected={onpress ? selectedKey === box.key : undefined}
          onpress={() => onpress?.(box.key)}
          onpointerdown={(event) => ongrab?.(event, box.key)}
          onfocuschange={(hasFocus) => focusChanged(toolbar, box.key, hasFocus)}
          onpointermove={(event) => pointerMoved(event, box.key)}
          onpointerleave={({ pointerType }) => {
            if (pointerType !== 'touch') pointerLeft();
          }}
          onkeydown={(event) => keyPressed(event, geometry, box.key)}
        />
      {/each}
    </div>
  </div>
{/snippet}

<!-- It keeps the line from covering what is above and below the keyboard. -->
<div class={{ phone }}>
  {@render board('Keyboard', ANSI_104)}
  <div
    class="mouse"
    style:min-height={mouseRoom ? `${mouseRoom}px` : undefined}
    bind:offsetHeight={mouseRoom}
  >
    <div class="count">
      <div class="numbers">
        <span role="status">Mouse buttons: <span class="number">{count}</span></span>
        <!-- Always there, or screen readers wouldn't announce its first text -->
        <span class="hidden" role="status">
          {hidden ? `${hidden} assignment${hidden === 1 ? '' : 's'} hidden` : ''}
        </span>
      </div>
      {#if onstep}
        <!-- aria-disabled, so that a button at its limit keeps the focus -->
        <button
          class="button"
          aria-label="Remove a mouse button"
          aria-disabled={count === MIN_MOUSE_BUTTONS}
          onclick={() => onstep(-1)}
        >
          −
        </button>
        <button
          class="button"
          aria-label="Add a mouse button"
          aria-disabled={count === MAX_MOUSE_BUTTONS}
          onclick={() => onstep(1)}
        >
          +
        </button>
      {/if}
    </div>
    {@render board('Mouse', mouseRow(count))}
  </div>
  <!-- Not a live region: the key's name already says it. -->
  <p
    class="line"
    style:min-height={lineRoom && !phone ? `${lineRoom}px` : undefined}
    bind:offsetHeight={lineRoom}
  >
    {line}
  </p>
</div>

<style>
  .scroller {
    margin: calc(-1 * var(--space-2));
    padding: var(--space-2); /* room for the focus ring */
    overflow-x: auto;
  }

  .board {
    position: relative;
  }

  .mouse {
    display: flex;
    flex-wrap: wrap; /* with many buttons, the row gets a line of its own */
    align-items: center;
    align-content: start; /* or the lines would share the kept room */
    gap: var(--space-2) var(--space-4);
    margin-top: var(--space-4); /* less would cover the keyboard's scrollbar */
  }

  .mouse > .scroller {
    min-width: 0;
  }

  .count {
    display: flex;
    align-items: center;
    min-height: var(--size-slot); /* as high as the row, so it stays when the row goes below it */
    gap: var(--space-2);
  }

  /* Both lines are as high as the buttons, so only the count's label moves for the second. */
  .numbers {
    display: grid;
    line-height: var(--line-height-heading);
  }

  .hidden {
    min-width: 20ch; /* "304 assignments hidden", the most */
    font-size: var(--font-size-xs);
  }

  .number {
    display: inline-block;
    min-width: 2ch; /* so that the buttons stay under the pointer from 9 to 10 */
    font-variant-numeric: tabular-nums;
  }

  .count .button {
    padding-inline: var(--space-3);
  }

  .line {
    min-height: calc(1em * var(--line-height-body)); /* as if it had text */
    box-sizing: border-box; /* `lineRoom` includes a padding, and would grow without end */
    overflow-wrap: anywhere;
  }

  /* Room for five lines and the ring. At 320 px no entry needs more, only a macro's name of very
     wide characters. The line's height wouldn't do: the browser scrolls to a focused key before its
     text is there. */
  .phone {
    --covered: 9rem;
  }

  /* As wide as what scrolls behind it */
  .phone > .line {
    position: sticky;
    bottom: 0;
    z-index: 2; /* above a focused key */
    margin: var(--space-4) calc(-1 * var(--space-2)) 0;
    padding: var(--space-2) var(--space-3);
    border-top: var(--size-border) solid var(--color-border);
    background: var(--color-panel);
    color: var(--color-text);
  }
</style>
