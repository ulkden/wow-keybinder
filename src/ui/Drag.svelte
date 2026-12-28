<script module lang="ts">
  import type { KeyId } from '../core/keys.ts';

  /** What is dragged. The functions are asked again on each key, so a new layer counts at once. */
  export interface Load {
    /** What letting go here would do, or without a key only what is dragged */
    text: (key: KeyId | undefined) => string;
    /** False for the place that it comes from */
    fits: (key: KeyId) => boolean;
    drop: (key: KeyId) => void;
  }
</script>

<script lang="ts">
  /** From here on, in pixels, a press is a drag. Room for a shaky click. */
  const THRESHOLD = 5;

  /** The main button is down on something that can be dragged. */
  let held: { load: Load; pointer: number; x: number; y: number } | undefined;
  /** Set once it is a drag */
  let load = $state.raw<Load>();
  let at = $state.raw({ x: 0, y: 0 });
  /** The key under the mouse */
  let over = $state<KeyId>();
  const goal = $derived(over && load?.fits(over) ? over : undefined);
  /** The last press became a drag, so its click must press nothing. */
  let hasDragged = false;

  /** For `onpointerdown`. A finger or a pen scrolls the menu instead. */
  export function grab(event: PointerEvent, what: Load) {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    held = { load: what, pointer: event.pointerId, x: event.clientX, y: event.clientY };
  }

  /** Ends a drag without a change. */
  export function cancel() {
    held = load = over = undefined;
  }

  /** The key that would take what is dragged */
  export const target = () => goal;

  function keyAt({ target }: Event) {
    // Outside the window, it is the document.
    const key = target instanceof Element && target.closest<HTMLElement>('[data-key]');
    return key ? (key.dataset.key as KeyId) : undefined;
  }

  /** Also on `pointerover`: it comes when the wheel scrolls another key under a resting mouse. */
  function moved(event: PointerEvent) {
    if (event.pointerId !== held?.pointer) return; // a finger may rest on the screen
    const { clientX: x, clientY: y } = event;
    // The page didn't see the release. WebKit's `pointerover` after a scroll says 0 in any case.
    if (event.type === 'pointermove' && !(event.buttons & 1)) return cancel();
    if (!load && Math.hypot(x - held.x, y - held.y) < THRESHOLD) return;
    load = held.load;
    hasDragged = true;
    at = { x, y };
    over = keyAt(event);
  }

  function released(event: PointerEvent) {
    if (event.pointerId !== held?.pointer) return;
    const key = keyAt(event);
    const dropped = load;
    cancel();
    if (key && dropped?.fits(key)) dropped.drop(key);
  }

  /** Any pointer. Runs before the `onpointerdown` that calls `grab`. */
  function pressed({ target, pointerType, button }: PointerEvent) {
    cancel();
    hasDragged = false;
    // On selected text, WebKit would try a drag of its own, and then send no click. While the search
    // field has the focus, the selection is its own.
    if (pointerType !== 'mouse' || button !== 0 || document.activeElement?.matches('input')) return;
    if (target instanceof Element && target.closest('button')) getSelection()?.removeAllRanges();
  }

  /** `detail` is 0 for Enter and Space, which work after a drag too. */
  function ignoreClick(event: MouseEvent) {
    if (hasDragged && event.detail > 0) event.stopPropagation();
  }

  function keyPressed(event: KeyboardEvent) {
    // After the drag too, while the key is held: the repeats would clear the search text.
    if (event.key !== 'Escape' || !(load || (event.repeat && hasDragged))) return;
    event.preventDefault(); // Safari may leave full screen
    event.stopPropagation(); // the search text and the selection stay
    cancel();
  }
</script>

<!-- On selected text, the browser would start a drag of its own, and end this one. -->
<svelte:window
  ondragstart={(event) => event.preventDefault()}
  onpointerdowncapture={pressed}
  onpointermove={moved}
  onpointerover={moved}
  onpointerup={released}
  onpointercancel={cancel}
  onblur={cancel}
  onclickcapture={ignoreClick}
  onkeydowncapture={keyPressed}
/>

{#if load}
  <!-- Towards the middle of the window, so that it is never cut off -->
  <div
    class="panel"
    aria-hidden="true"
    style:left="{at.x}px"
    style:top="{at.y}px"
    style:translate="{at.x < innerWidth / 2 ? 'var(--space-3)' : '-100%'}
    {at.y < innerHeight / 2 ? 'var(--space-3)' : '-100%'}"
  >
    {load.text(goal)}
  </div>
{/if}

<style>
  div {
    position: fixed;
    z-index: 2; /* above a focused key */
    width: max-content;
    max-width: min(20rem, 50vw - var(--space-3));
    padding: var(--space-1) var(--space-2);
    overflow-wrap: anywhere;
    pointer-events: none; /* or it would be what is under the mouse */
  }
</style>
