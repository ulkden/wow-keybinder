<script lang="ts">
  import { fullName, type Names } from '../core/describe.ts';
  import { ANSI_104, neighbour, type Direction, type KeyboardKey } from '../core/geometry.ts';
  import { keyName } from '../core/key-names.ts';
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
    /** `undefined` as long as they aren't loaded */
    names: Names | undefined;
  }
  let { bindings, names }: Props = $props();

  /** The one key that Tab reaches: the last that had the focus. */
  let tabStop = $state<KeyboardKey>('Escape');
  const keys: Partial<Record<KeyboardKey, Key>> = {};

  // The line below is about the key with the pointer or the focus, whichever came last.
  let withFocus: KeyboardKey | undefined;
  let withPointer: KeyboardKey | undefined;
  let current = $state<KeyboardKey>();
  const line = $derived.by(() => {
    const bindable = current && bindings.get(slotOf(0, current));
    return current && bindable ? fullName(keyName(current).name, bindable, names) : '';
  });

  function focusChanged(key: KeyboardKey, hasFocus: boolean) {
    withFocus = hasFocus ? key : undefined;
    current = withFocus ?? withPointer;
    if (hasFocus) tabStop = key;
  }

  function pointerChanged(key: KeyboardKey, hasPointer: boolean) {
    withPointer = hasPointer ? key : undefined;
    current = withPointer ?? withFocus;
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
        bindable={bindings.get(slotOf(0, box.key))}
        {names}
        isTabStop={box.key === tabStop}
        onfocuschange={(hasFocus) => focusChanged(box.key, hasFocus)}
        onpointerchange={(hasPointer) => pointerChanged(box.key, hasPointer)}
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
