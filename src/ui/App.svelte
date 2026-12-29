<script module lang="ts">
  /**
   * What the first click of a double click has pressed. Here, because another page can be mounted
   * between the two clicks.
   */
  let firstPressed: Element | null = null;
</script>

<script lang="ts">
  import { flushSync, untrack } from 'svelte';
  import { classesOf, classNameOf, UNNAMED } from '../core/catalog.ts';
  import { describe, NO_NAMES } from '../core/describe.ts';
  import { record, startHistory, undo, type History } from '../core/history.ts';
  import { keyName } from '../core/key-names.ts';
  import type { KeyId } from '../core/keys.ts';
  import { toggleModifier, withModifiers, type Layer } from '../core/layers.ts';
  import {
    assign,
    clear,
    EMPTY_LAYOUT,
    isVisible,
    reset,
    sameBindable,
    setClass,
    slotOf,
    stepMouseButtons,
    swap,
    type Bindable,
    type Layout,
  } from '../core/layout.ts';
  import { unknownNote } from '../core/unknown-note.ts';
  import menu from '../data/menu.json';
  import type { Refusal } from './address.ts';
  import Bindables from './Bindables.svelte';
  import ClassPage from './ClassPage.svelte';
  import Drag from './Drag.svelte';
  import Keyboard from './Keyboard.svelte';
  import MacroDialog from './MacroDialog.svelte';
  import Modifiers from './Modifiers.svelte';
  import RefusedLink from './RefusedLink.svelte';
  import { isPlain, isUndo } from './key-presses.ts';
  import { loadData, type GameData } from './load-data.ts';

  interface Props {
    /** Read once: for another layout, main.ts mounts the page anew. */
    start?: Layout;
    /** Why the link in the address can't be opened. Then there is no `start`. */
    refused?: Refusal;
    /** After each edit and undo. `isNew`: the layout was replaced, not edited. */
    onchange?: (layout: Layout, isNew: boolean) => void;
  }
  let { start = EMPTY_LAYOUT, refused, onchange }: Props = $props();

  /** Whole layouts. `$state.raw`: a proxy would break their identity. */
  let edits = $state.raw(untrack(() => startHistory(start)));
  const layout = $derived(edits.present);
  /** Not `layout.classId` in the markup: every edit would then work out the menu again. */
  const classId = $derived(layout.classId);

  let changing = $state(false);
  /** Which layer the page shows. It isn't part of the layout, so not of the link either. */
  let layer = $state<Layer>(0);
  let heading: HTMLHeadingElement;

  // In another game our class numbers would be wrong, so its class can't be chosen here.
  const gameKnown = $derived(layout.game === menu.game);
  const choosing = $derived(gameKnown && (classId === 0 || changing));

  const inEditor = $derived(gameKnown && !choosing);
  const title = $derived.by(() => {
    if (refused) return "This link can't be opened";
    return choosing ? 'Choose your class' : (classNameOf(menu, layout) ?? 'Unknown class');
  });

  let data = $state.raw<GameData>();
  let failed = $state(false);

  function load() {
    failed = false;
    loadData().then(
      (loaded) => (data = loaded),
      () => (failed = true),
    );
  }

  // It doesn't read `failed`, so that opening the editor again tries once more.
  $effect(() => {
    if (inEditor && !data) load();
  });

  const names = $derived(gameKnown ? data?.names : NO_NAMES);
  const note = $derived(unknownNote(layout, menu, names));
  /**
   * In px, the most that the note has taken. It keeps that when it gets shorter or goes: a shorter
   * page that is scrolled to its end would move under the mouse.
   */
  let noteRoom = $state(0);

  // At most one of the two is set.
  let chosenKey = $state<KeyId>();
  let chosenEntry = $state.raw<Bindable>();
  /** What `chosenEntry` puts on a key: for the entry "Macro", the macro with its name */
  let chosen = $state.raw<Bindable>();
  /** The dialog for a macro's name is open: for a key, or for the key that is pressed next. */
  let naming = $state.raw<{ readonly key: KeyId | undefined }>();
  /** A mouse button that is taken away isn't selected while it is gone. */
  const selectedKey = $derived(chosenKey && isVisible(layout, chosenKey) ? chosenKey : undefined);
  /** The layer where a swap began that waits for its second key */
  let swapLayer = $state<Layer>();
  const swapping = $derived(!!selectedKey && swapLayer !== undefined);
  /** The layer of the selected key: the shown one, unless a swap waits */
  const selectedLayer = $derived(swapLayer ?? layer);
  /** Something is on the selected key, so it can be cleared and swapped. */
  const isFilled = $derived(
    !!selectedKey && layout.bindings.has(slotOf(selectedLayer, selectedKey)),
  );
  /** What the last edit did, until something is selected */
  let done = $state('');

  let drag = $state<Drag>();

  const nameOf = (key: KeyId, on = layer) => withModifiers(on, keyName(key).name);
  const message = $derived.by(() => {
    if (selectedKey) {
      const name = nameOf(selectedKey, selectedLayer);
      return swapping
        ? `Choose the key that swaps with ${name}.`
        : `${name} is selected. Choose what goes on it.`;
    }
    if (chosen) return `${describe(chosen, data?.names).name} is selected. Choose a key.`;
    return done || 'Choose a key, then what goes on it, or the other way round.';
  });

  function select(key: KeyId | undefined, entry?: Bindable, bindable = entry) {
    chosenKey = key;
    chosenEntry = entry;
    chosen = bindable;
    swapLayer = undefined;
    done = '';
  }

  /** The only place that changes the layout, so that the address follows every change */
  function change(next: History, isNew = false) {
    drag?.cancel(); // what is dragged may be gone
    if (next === edits) return;
    edits = next;
    onchange?.(next.present, isNew);
  }

  function edit(next: Layout, isNew = false) {
    change(record(edits, next), isNew);
    done = '';
  }

  /** An edit that ends any selection, and what the message says about it */
  function finish(next: Layout, text: string, isNew = false) {
    edit(next, isNew);
    select(undefined);
    done = text;
  }

  /** The only place that assigns, so that every way gives the same result */
  function put(key: KeyId, entry: Bindable) {
    const name = describe(entry, data?.names).name;
    finish(assign(layout, slotOf(layer, key), entry), `${name} is on ${nameOf(key)}.`);
  }

  /** The only place that swaps: a key of any layer with one of the shown layer */
  function swapKeys(key: KeyId, on: Layer, other: KeyId) {
    const next = swap(layout, slotOf(on, key), slotOf(layer, other));
    finish(next, `Swapped ${nameOf(key, on)} and ${nameOf(other)}.`);
  }

  function clearKey(key: KeyId, on: Layer) {
    const next = clear(layout, slotOf(on, key));
    if (next !== layout) finish(next, `${nameOf(key, on)} is empty.`);
  }

  function resetAll() {
    const next = reset(layout);
    if (next !== layout) finish(next, 'Everything is cleared. Undo brings it back.', true);
  }

  function pressSwap() {
    if (isFilled) swapLayer = swapping ? undefined : layer;
  }

  function pressKey(key: KeyId) {
    if (chosen) return put(key, chosen);
    const isSame = key === selectedKey && layer === selectedLayer;
    if (selectedKey && swapping && !isSame) swapKeys(selectedKey, selectedLayer, key);
    else select(isSame ? undefined : key);
  }

  function pressEntry(entry: Bindable) {
    const isSame = !!chosenEntry && sameBindable(chosenEntry, entry);
    if (entry === UNNAMED && !isSame) askName(swapping ? undefined : selectedKey);
    else if (selectedKey && !swapping) put(selectedKey, entry);
    else select(undefined, isSame ? undefined : entry);
  }

  /** Until the dialog is confirmed, nothing else changes. */
  function askName(key: KeyId | undefined) {
    drag?.cancel();
    naming = { key };
  }

  function named(name: string) {
    const macro: Bindable = { kind: 'macro', name };
    if (naming?.key) put(naming.key, macro);
    else select(undefined, UNNAMED, macro);
  }

  function macroOn(key: KeyId | undefined): string {
    const bindable = key && layout.bindings.get(slotOf(layer, key));
    return bindable?.kind === 'macro' ? bindable.name : '';
  }

  function grabEntry(event: PointerEvent, entry: Bindable) {
    const name = () => (entry === UNNAMED ? 'Macro' : describe(entry, data?.names).name);
    drag?.grab(event, {
      text: (key) => (key ? `${name()} on ${nameOf(key)}` : name()),
      fits: () => true,
      drop: (key) => (entry === UNNAMED ? askName(key) : put(key, entry)),
    });
  }

  /** A key with something on it. It is taken from the layer that shows now. */
  function grabKey(event: PointerEvent, from: KeyId) {
    const on = layer;
    const bindable = layout.bindings.get(slotOf(on, from));
    if (!bindable) return;
    drag?.grab(event, {
      text: (key) =>
        key ? `Swap ${nameOf(from, on)} and ${nameOf(key)}` : describe(bindable, data?.names).name,
      fits: (key) => key !== from || layer !== on,
      drop: (key) => swapKeys(from, on, key),
    });
  }

  function undoEdit() {
    if (edits.past.length === 0) return;
    const hadFocus = document.activeElement !== document.body;
    change(undo(edits));
    select(undefined);
    done = `Undone. Steps left: ${edits.past.length}.`;
    flushSync();
    // The first choice of a class was undone, or an entry with the focus went with its class.
    if (choosing || (hadFocus && document.activeElement === document.body)) heading.focus();
  }

  /** A held Enter presses again and again: it would undo everything, or select and deselect. */
  function ignoreHeldEnter(event: KeyboardEvent) {
    if (event.key !== 'Enter' || !event.repeat || !(event.target instanceof Element)) return;
    if (event.target.matches('.slot, li > .row, .edit > .button')) event.preventDefault();
  }

  /** If that is gone, the next click was meant for it too, and not for what is in its place. */
  function ignoreStrayClick(event: MouseEvent) {
    if (event.detail <= 1) {
      firstPressed = event.target instanceof Element ? event.target.closest('button') : null;
    } else if (firstPressed && !firstPressed.isConnected) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  /** Runs after the handlers of the controls, which prevent the default of what they have used. */
  function keyPressed(event: KeyboardEvent) {
    ignoreHeldEnter(event);
    if (event.defaultPrevented) return;
    const inField = event.target instanceof HTMLInputElement;
    if (event.key === 'Backspace' && !inField) {
      // WebKit goes back a page, or forward with Shift, and the steps to undo would be lost.
      event.preventDefault();
    } else if (isPlain(event)) {
      if (event.key === 'Escape' && inEditor && !naming && (chosenKey || chosenEntry)) {
        event.preventDefault(); // Safari may leave full screen
        // A held Escape clears the search and leaves the selection.
        if (!event.repeat) select(undefined);
      }
    } else if (isUndo(event) && inEditor && !inField) {
      event.preventDefault(); // with nothing to undo too: Safari may open a closed tab again
      if (!event.repeat && !naming) undoEdit();
    }
  }

  export function focusHeading() {
    flushSync();
    heading.focus();
  }

  /** The pressed button is gone after the change, so the focus moves to the heading. */
  function changeScreen(change: () => void) {
    change();
    focusHeading();
  }

  const choose = (chosen: number) =>
    changeScreen(() => {
      edit(setClass(layout, chosen));
      changing = false;
    });
  const cancel = () => changeScreen(() => (changing = false));
  const changeClass = () =>
    changeScreen(() => {
      select(undefined);
      changing = true;
    });
</script>

<svelte:window onclickcapture={ignoreStrayClick} onkeydown={keyPressed} />

<main class={{ editor: !choosing }}>
  <h1>WoW Keybinder</h1>
  <div class="bar">
    <h2 bind:this={heading} tabindex="-1">
      {title}
    </h2>
    {#if inEditor}
      <button class="button" onclick={changeClass}>Change class</button>
      <p class="status" role="status">{message}</p>
    {/if}
  </div>
  <!-- `!data`: opening the editor again starts a second load. With its cache off, WebKit then asks for
       the files again, so the first load can fail after the second has worked. -->
  {#if inEditor && failed && !data}
    <div class="bar panel" role="alert">
      <span>
        The abilities could not be loaded. If trying again does not help, reload the page.
      </span>
      <button class="button" onclick={() => changeScreen(load)}>Try again</button>
    </div>
  {/if}
  {#if refused}
    <RefusedLink reason={refused} />
  {:else if choosing}
    <ClassPage
      classes={classesOf(menu)}
      current={classId}
      onchoose={choose}
      oncancel={changing ? cancel : undefined}
    />
  {:else}
    <div class={['columns', { menu: gameKnown }]}>
      {#if gameKnown}
        <Bindables
          {classId}
          data={data?.sections}
          {failed}
          selected={chosenEntry}
          onpress={pressEntry}
          ongrab={grabEntry}
        />
      {/if}
      <div>
        <div class="bar">
          <Modifiers {layer} ontoggle={(modifier) => (layer = toggleModifier(layer, modifier))} />
          {#if gameKnown}
            <!-- aria-disabled, so that the last press doesn't lose the focus -->
            <div class="edit" role="group" aria-label="Edit">
              <button class="button" aria-disabled={edits.past.length === 0} onclick={undoEdit}>
                Undo
              </button>
              <button
                class="button"
                aria-disabled={!isFilled}
                onclick={() => selectedKey && clearKey(selectedKey, selectedLayer)}
              >
                Clear key
              </button>
              <button
                class="button"
                aria-pressed={swapping}
                aria-disabled={!isFilled}
                onclick={(event) => {
                  // A double click starts one swap.
                  if (event.detail <= 1) pressSwap();
                }}
              >
                Swap
              </button>
              <button class="button" aria-disabled={reset(layout) === layout} onclick={resetAll}>
                Reset
              </button>
            </div>
          {/if}
        </div>
        <Keyboard
          bindings={layout.bindings}
          mouseButtons={layout.mouseButtons}
          {layer}
          {names}
          selectedKey={selectedLayer === layer ? selectedKey : undefined}
          dropKey={drag?.target()}
          onpress={gameKnown ? pressKey : undefined}
          ongrab={gameKnown ? grabKey : undefined}
          onclear={gameKnown ? (key) => clearKey(key, layer) : undefined}
          onstep={gameKnown ? (step) => edit(stepMouseButtons(layout, step)) : undefined}
        />
      </div>
      <!-- It comes and goes with an edit, so nothing that can be pressed is below it. Not in the box
           of the keyboard, or the menu would grow with it. -->
      {#if note || noteRoom}
        <div
          class="note"
          style:min-height="{noteRoom}px"
          bind:offsetHeight={null, (height) => (noteRoom = Math.max(noteRoom, height ?? 0))}
        >
          {#if note}<p class="panel">{note}</p>{/if}
        </div>
      {/if}
    </div>
    {#if gameKnown}<Drag bind:this={drag} />{/if}
    {#if naming}
      <MacroDialog
        title={naming.key ? `Macro on ${nameOf(naming.key)}` : 'Macro'}
        start={macroOn(naming.key)}
        onname={named}
        onclose={() => (naming = undefined)}
      />
    {/if}
  {/if}
</main>
<footer class={{ editor: !choosing }}>
  This is an independent project. It is not associated with or endorsed by Blizzard, Activision or
  Microsoft.
</footer>

<style>
  main,
  footer {
    max-width: 40rem;
    margin: 0 auto;
    padding: var(--space-4);
  }

  .editor {
    max-width: 83rem; /* at most 20rem for the menu, 1rem between, and the keyboard */
  }

  footer {
    color: var(--color-text-muted);
  }

  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-4);
    margin-bottom: var(--space-4);
  }

  .note {
    grid-column: -2; /* the keyboard's, which is the last */
  }

  .note > p {
    margin: 0;
  }

  .status {
    flex: 1 1 24rem;
    min-height: calc(2em * var(--line-height-body)); /* so that nothing below it moves */
    margin: 0;
  }

  .edit {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2); /* room for the focus ring */
    margin-inline-start: auto;
  }

  .columns {
    display: grid;
    grid-template-columns: minmax(0, 62rem); /* the keyboard */
    gap: var(--space-4);
  }

  @media (min-width: 64rem) {
    .menu {
      grid-template-columns: minmax(14rem, 1fr) minmax(0, 62rem);
    }

    .status {
      min-height: calc(1em * var(--line-height-body));
    }
  }

  h2 {
    margin: 0;
  }

  h2:focus-visible {
    outline: var(--size-ring) solid var(--color-focus);
    outline-offset: var(--size-ring);
  }
</style>
