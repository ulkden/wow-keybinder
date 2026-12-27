<script lang="ts">
  import { ANSI_104, neighbour, type Direction, type KeyboardKey } from '../core/geometry.ts';
  import { keyName } from '../core/key-names.ts';

  const KEYS = ANSI_104.keys.map((box) => ({ ...box, ...keyName(box.key) }));
  const ARROWS: Partial<Record<string, Direction>> = {
    ArrowLeft: 'left',
    ArrowRight: 'right',
    ArrowUp: 'up',
    ArrowDown: 'down',
  };

  /** The one key that Tab reaches: the last that had the focus. */
  let tabStop = $state<KeyboardKey>('Escape');
  const buttons: Partial<Record<KeyboardKey, HTMLButtonElement>> = {};

  function move(event: KeyboardEvent, from: KeyboardKey) {
    const direction = ARROWS[event.key];
    // With a modifier it is the browser's: Alt+Left goes back.
    if (!direction || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
    event.preventDefault(); // at the edge too, or the page would scroll
    const next = neighbour(ANSI_104, from, direction);
    if (next) buttons[next]?.focus();
  }

  function focused(button: HTMLButtonElement, key: KeyboardKey) {
    tabStop = key;
    // Browsers don't always scroll to a key that is partly in view. Not on a click: the key would
    // move away under the pointer.
    if (button.matches(':focus-visible'))
      button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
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
    {#each KEYS as { key, name, label, x, y, width, height } (key)}
      <!-- Safari doesn't focus a button on a click, and the arrow keys need the focus. -->
      <button
        class="slot"
        aria-label={name}
        tabindex={key === tabStop ? 0 : -1}
        style:left="calc({x} * var(--size-slot))"
        style:top="calc({y} * var(--size-slot))"
        style:width="calc({width} * var(--size-slot) - var(--space-1))"
        style:height="calc({height} * var(--size-slot) - var(--space-1))"
        bind:this={buttons[key]}
        onfocus={(event) => focused(event.currentTarget, key)}
        onclick={(event) => event.currentTarget.focus()}
        onkeydown={(event) => move(event, key)}
      >
        {label}
      </button>
    {/each}
  </div>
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

  .slot {
    position: absolute;
    display: flex; /* puts the label at the top */
    font-size: var(--font-size-xs);
    line-height: var(--line-height-heading);
    text-align: start;
    /* Room for the ring. With more, the space bar wouldn't fit at 320 px. */
    scroll-margin-inline: var(--space-2);
  }
</style>
