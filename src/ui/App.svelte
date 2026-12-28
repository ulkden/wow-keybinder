<script lang="ts">
  import { flushSync, untrack } from 'svelte';
  import { classesOf, classNameOf, type MenuRow } from '../core/catalog.ts';
  import { describe, NO_NAMES } from '../core/describe.ts';
  import { record, startHistory, undo } from '../core/history.ts';
  import { keyName } from '../core/key-names.ts';
  import type { KeyId } from '../core/keys.ts';
  import { toggleModifier, withModifiers, type Layer } from '../core/layers.ts';
  import {
    assign,
    EMPTY_LAYOUT,
    isVisible,
    setClass,
    slotOf,
    stepMouseButtons,
    type Layout,
  } from '../core/layout.ts';
  import menu from '../data/menu.json';
  import Bindables from './Bindables.svelte';
  import ClassPage from './ClassPage.svelte';
  import Keyboard from './Keyboard.svelte';
  import Modifiers from './Modifiers.svelte';
  import { loadData, type GameData } from './load-data.ts';

  type Entry = Pick<MenuRow, 'kind' | 'id'>;

  /** `start` is read once. */
  let { start = EMPTY_LAYOUT }: { start?: Layout } = $props();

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

  // At most one of the two is set.
  let chosenKey = $state<KeyId>();
  let chosenEntry = $state.raw<Entry>();
  /** A mouse button that is taken away isn't selected while it is gone. */
  const selectedKey = $derived(chosenKey && isVisible(layout, chosenKey) ? chosenKey : undefined);
  /** What the last edit did, until something is selected */
  let done = $state('');

  const nameOf = (key: KeyId) => withModifiers(layer, keyName(key).name);
  const message = $derived.by(() => {
    if (selectedKey) return `${nameOf(selectedKey)} is selected. Choose what goes on it.`;
    if (chosenEntry) return `${describe(chosenEntry, data?.names).name} is selected. Choose a key.`;
    return done || 'Choose a key, then what goes on it, or the other way round.';
  });

  function select(key: KeyId | undefined, entry?: Entry) {
    chosenKey = key;
    chosenEntry = entry;
    done = '';
  }

  function edit(next: Layout) {
    edits = record(edits, next);
    done = '';
  }

  /** The only place that assigns, so that every way gives the same result */
  function put(key: KeyId, entry: Entry) {
    edit(assign(layout, slotOf(layer, key), entry));
    select(undefined);
    done = `${describe(entry, data?.names).name} is on ${nameOf(key)}.`;
  }

  function pressKey(key: KeyId) {
    if (chosenEntry) put(key, chosenEntry);
    else select(key === selectedKey ? undefined : key);
  }

  function pressEntry(entry: Entry) {
    const isSame = chosenEntry?.kind === entry.kind && chosenEntry.id === entry.id;
    if (selectedKey) put(selectedKey, entry);
    else select(undefined, isSame ? undefined : entry);
  }

  function undoEdit() {
    if (edits.past.length === 0) return;
    edits = undo(edits);
    select(undefined);
    done = `Undone. Steps left: ${edits.past.length}.`;
    if (choosing) focusHeading(); // the first choice of a class was undone, so "Undo" is gone
  }

  /** A held Enter presses again and again: it would undo everything, or select and deselect. */
  function ignoreHeldEnter(event: KeyboardEvent) {
    if (event.key !== 'Enter' || !event.repeat || !(event.target instanceof Element)) return;
    if (event.target.matches('.slot, li > .row, .undo')) event.preventDefault();
  }

  function focusHeading() {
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

<svelte:window onkeydown={ignoreHeldEnter} />

<main class={{ editor: !choosing }}>
  <h1>WoW Keybinder</h1>
  <div class="bar">
    <h2 bind:this={heading} tabindex="-1">
      {choosing ? 'Choose your class' : (classNameOf(menu, layout) ?? 'Unknown class')}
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
  {#if choosing}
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
        />
      {/if}
      <div>
        <div class="bar">
          <Modifiers {layer} ontoggle={(modifier) => (layer = toggleModifier(layer, modifier))} />
          {#if gameKnown}
            <!-- aria-disabled, so that the last press doesn't lose the focus -->
            <button class="button undo" aria-disabled={edits.past.length === 0} onclick={undoEdit}>
              Undo
            </button>
          {/if}
        </div>
        <Keyboard
          bindings={layout.bindings}
          mouseButtons={layout.mouseButtons}
          {layer}
          names={gameKnown ? data?.names : NO_NAMES}
          {selectedKey}
          onpress={gameKnown ? pressKey : undefined}
          onstep={gameKnown ? (step) => edit(stepMouseButtons(layout, step)) : undefined}
        />
      </div>
    </div>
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

  .status {
    flex: 1 1 24rem;
    min-height: calc(2em * var(--line-height-body)); /* so that nothing below it moves */
    margin: 0;
  }

  .undo {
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
