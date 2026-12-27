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
  import { ANSI_104, neighbour, type Direction, type KeyboardKey } from '../core/geometry.ts';
  import { keyName } from '../core/key-names.ts';
  import { withModifiers, type Layer } from '../core/layers.ts';
  import { slotOf, type Layout } from '../core/layout.ts';
  import Key from './Key.svelte';

  const KEYS = ANSI_104.keys.map((box) => ({ ...box, ...keyName(box.key) }));
  const ARROWS: Partial<Record<string, Direction>> = {
    ArrowLeft: 'left',
    ArrowRight: 'right',
    ArrowUp: 'up',
    ArrowDown: 'down',
  };

  interface Props {
    bindings: Layout['bindings'];
    /** The layer that the modifier buttons show */
    layer: Layer;
    /** `undefined` as long as they aren't loaded */
    names: Names | undefined;
  }
  let { bindings, layer, names }: Props = $props();

  /** The one key that Tab reaches: the last that had the focus. */
  let tabStop = $state<KeyboardKey>('Escape');
  const keys: Partial<Record<KeyboardKey, Key>> = {};

  // The line below is about the key with the pointer or the focus, whichever came last.
  let withFocus: KeyboardKey | undefined;
  let withPointer: KeyboardKey | undefined;
  let current = $state<KeyboardKey>();
  const line = $derived.by(() => {
    const bindable = current && bindings.get(slotOf(layer, current));
    if (!current || !bindable) return '';
    return fullName(withModifiers(layer, keyName(current).name), bindable, names);
  });

  function focusChanged(key: KeyboardKey, hasFocus: boolean) {
    withFocus = hasFocus ? key : undefined;
    current = withFocus ?? withPointer;
    if (hasFocus) tabStop = key;
  }

  /**
   * Not on `pointerenter`: that also comes when the arrow keys scroll another key under a resting
   * pointer. WebKit then sends a `pointermove` too, with the old position. The first position is
   * only remembered, because it may be WebKit's own.
   */
  function pointerMoved(event: PointerEvent, key: KeyboardKey) {
    const { clientX: x, clientY: y } = event;
    if (!pointerAt || (x === pointerAt.x && y === pointerAt.y)) return;
    current = withPointer = key;
  }

  function pointerLeft() {
    withPointer = undefined;
    current = withFocus;
  }

  function move(event: KeyboardEvent, from: KeyboardKey) {
    const direction = ARROWS[event.key];
    // With a modifier it is the browser's: Alt+Left goes back.
    if (!direction || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
    event.preventDefault(); // at the edge too, or the page would scroll
    const next = neighbour(ANSI_104, from, direction);
    if (next) keys[next]?.focus();
  }
</script>

<!-- The tabindex keeps Firefox from making it a Tab stop of its own when it scrolls. -->
<div class="scroller" role="toolbar" aria-label="Keyboard" tabindex="-1">
  <!-- The content security policy blocks a `style` attribute, but not these directives. -->
  <div
    class="board"
    style:width="calc({ANSI_104.width} * var(--size-slot))"
    style:height="calc({ANSI_104.height} * var(--size-slot))"
  >
    {#each KEYS as box (box.key)}
      <Key
        bind:this={keys[box.key]}
        {box}
        name={withModifiers(layer, box.name)}
        bindable={bindings.get(slotOf(layer, box.key))}
        {names}
        isTabStop={box.key === tabStop}
        onfocuschange={(hasFocus) => focusChanged(box.key, hasFocus)}
        onpointermove={(event) => pointerMoved(event, box.key)}
        onpointerleave={pointerLeft}
        onkeydown={(event) => move(event, box.key)}
      />
    {/each}
  </div>
</div>
<!-- Not a live region: the key's name already says it. -->
<p class="line">{line}</p>

<style>
  .scroller {
    margin: calc(-1 * var(--space-2));
    padding: var(--space-2); /* room for the focus ring */
    overflow-x: auto;
  }

  .board {
    position: relative;
  }

  .line {
    min-height: calc(1em * var(--line-height-body)); /* so that nothing below it moves */
    overflow-wrap: anywhere;
  }
</style>
