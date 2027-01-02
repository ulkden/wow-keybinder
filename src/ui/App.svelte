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
  import { hasModifier, toggleModifier, withModifiers, type Layer } from '../core/layers.ts';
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
    usesCommand,
    type Bindable,
    type Layout,
  } from '../core/layout.ts';
  import type { System } from '../core/system-shortcuts.ts';
  import { unknownNote } from '../core/unknown-note.ts';
  import menu from '../data/menu.json';
  import { isTooLong, linkTo, type Refusal } from './address.ts';
  import Bindables from './Bindables.svelte';
  import ClassPage from './ClassPage.svelte';
  import Drag from './Drag.svelte';
  import Keyboard from './Keyboard.svelte';
  import LinkDialog from './LinkDialog.svelte';
  import MacroDialog from './MacroDialog.svelte';
  import Modifiers from './Modifiers.svelte';
  import RefusedLink from './RefusedLink.svelte';
  import SystemSwitch from './SystemSwitch.svelte';
  import { isPlain, isUndo } from './key-presses.ts';
  import { loadData, type GameData } from './load-data.ts';

  interface Props {
    /** Read once: for another layout, main.ts mounts the page anew. */
    start?: Layout;
    /** Why the link in the address can't be opened. Then there is no `start`. */
    refused?: Refusal;
    /** The page is view only, and can't start a layout. */
    phone?: boolean;
    /** After each edit and undo. `isNew`: the layout was replaced, not edited. */
    onchange?: (layout: Layout, isNew: boolean) => void;
    /** Which system's names and marks show. Never part of the layout, so not of the link either. */
    system?: System;
    /** So that the next layout in this tab starts with it */
    onsystem?: (system: System) => void;
  }
  let {
    start = EMPTY_LAYOUT,
    refused,
    phone = false,
    onchange,
    system = 'Windows',
    onsystem,
  }: Props = $props();
  const id = $props.id();

  /** Whole layouts. `$state.raw`: a proxy would break their identity. */
  let edits = $state.raw(untrack(() => startHistory(start)));
  const layout = $derived(edits.present);
  /** Not `layout.classId` in the markup: every edit would then work out the menu again. */
  const classId = $derived(layout.classId);

  let changing = $state(false);
  /** Which layer the page shows. It isn't part of the layout, so not of the link either. */
  let layer = $state<Layer>(0);
  const commandUsed = $derived(usesCommand(layout.bindings));
  /** On Windows only if it is needed, or still on: without the button, nothing could turn it off. */
  const hasCommand = $derived(system === 'macOS' || commandUsed || hasModifier(layer, 'command'));
  let heading: HTMLHeadingElement;

  // In another game our class numbers would be wrong, so its class can't be chosen here.
  const gameKnown = $derived(layout.game === menu.game);
  // On a phone nobody could choose the class that leads to what a link without one holds.
  const choosing = $derived(
    gameKnown && (classId === 0 || changing) && !(phone && reset(layout) !== layout),
  );

  /** A layout of the known game shows, with its names. */
  const inEditor = $derived(gameKnown && !choosing);
  const canEdit = $derived(inEditor && !phone);
  const title = $derived.by(() => {
    if (refused) return "This link can't be opened";
    if (choosing) return phone ? 'Open a shared layout' : 'Choose your class';
    return classNameOf(menu, layout) ?? 'Unknown class';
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
  const link = $derived(inEditor ? linkTo(layout) : '');
  const tooLong = $derived(isTooLong(link));
  /** The ids of what describes "Copy link" */
  const aboutCopying = $derived(
    [!phone && `${id}-reminder`, tooLong && `${id}-long`].filter(Boolean).join(' '),
  );
  /**
   * In px, the most that note and warning have taken. They keep that when they get shorter or go: a
   * shorter page that is scrolled to its end would move under the mouse.
   */
  let noteRoom = $state(0);

  // At most one of the two is set.
  let chosenKey = $state<KeyId>();
  let chosenEntry = $state.raw<Bindable>();
  /** What `chosenEntry` puts on a key: for the entry "Macro", the macro with its name */
  let chosen = $state.raw<Bindable>();
  /** The dialog for a macro's name is open: for a key, or for the key that is pressed next. */
  let naming = $state.raw<{ readonly key: KeyId | undefined }>();
  /** The dialog with a link that the browser didn't copy is open. */
  let uncopied = $state<string>();
  const inDialog = $derived(!!naming || !!uncopied);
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
  /** What the last edit or copy did, until something is selected */
  let done = $state('');

  let drag = $state<Drag>();

  const nameOf = (key: KeyId, on = layer) => withModifiers(on, keyName(key, system).name);
  const message = $derived.by(() => {
    if (done) return done; // first, because copying keeps the selection
    if (selectedKey) {
      const name = nameOf(selectedKey, selectedLayer);
      return swapping
        ? `Choose the key that swaps with ${name}.`
        : `${name} is selected. Choose what goes on it.`;
    }
    if (chosen) return `${describe(chosen, data?.names).name} is selected. Choose a key.`;
    return 'Choose a key, then what goes on it, or the other way round.';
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

  function chooseSystem(next: System) {
    if (next === system) return; // or Command could turn off with nothing switched
    system = next;
    if (next === 'Windows' && !commandUsed && hasModifier(layer, 'command'))
      layer = toggleModifier(layer, 'command');
    onsystem?.(next);
  }

  function pressSwap() {
    if (!isFilled) return;
    swapLayer = swapping ? undefined : layer;
    done = '';
  }

  async function copyLink() {
    done = ''; // so that the same message is announced again
    const copied = link;
    try {
      await navigator.clipboard.writeText(copied); // nothing awaited before it, or Safari refuses
    } catch {
      drag?.cancel();
      uncopied = link;
      return;
    }
    // After an edit meanwhile, it would speak about a layout that wasn't copied.
    if (link !== copied) return;
    done = isTooLong(copied)
      ? 'Link copied. It is too long for a Discord message.'
      : 'Link copied.';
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
    const once = '.slot, li > .row, .edit > .button, .share > .button, .modifiers > .button';
    if (event.target.matches(once)) event.preventDefault();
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
      if (event.key === 'Escape' && canEdit && !inDialog && (chosenKey || chosenEntry)) {
        event.preventDefault(); // Safari may leave full screen
        // A held Escape clears the search and leaves the selection.
        if (!event.repeat) select(undefined);
      }
    } else if (isUndo(event) && canEdit && !inField) {
      event.preventDefault(); // with nothing to undo too: Safari may open a closed tab again
      if (!event.repeat && !inDialog) undoEdit();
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
  <div class="top">
    <h1>WoW Keybinder</h1>
    {#if inEditor}
      <div class="share">
        <button class="button" aria-describedby={aboutCopying || undefined} onclick={copyLink}>
          Copy link
        </button>
        {#if phone}
          <p class="copied" role="status">{done}</p>
        {:else}
          <p class="reminder" id="{id}-reminder">
            A copied link or a bookmark holds the layout as it was then, without later edits.
            Closing this tab without one loses your work.
          </p>
        {/if}
      </div>
    {/if}
  </div>
  <div class="bar">
    <h2 bind:this={heading} tabindex="-1">
      {title}
    </h2>
    {#if canEdit}
      <button class="button" onclick={changeClass}>Change class</button>
    {/if}
    {#if !choosing && !refused}<SystemSwitch {system} onchoose={chooseSystem} />{/if}
    {#if canEdit}
      <p class="status" role="status">{message}</p>
    {/if}
  </div>
  {#if inEditor && phone}
    <p class="view-only">
      {#if layout.bindings.size + layout.onUnknownKeys.size === 0}This layout is empty.{/if}
      View only: this screen is too small for editing. To change the layout, open its link on a computer
      or a tablet.
    </p>
  {/if}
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
    <RefusedLink reason={refused} {phone} />
  {:else if choosing && phone}
    <p>Plan your World of Warcraft: Forever keybinds and share them as a link.</p>
    <p>
      Layouts are made on a larger screen, such as a computer or a tablet. On a phone, open a link
      that someone shared to read the layout.
    </p>
  {:else if choosing}
    <ClassPage
      classes={classesOf(menu)}
      current={classId}
      onchoose={choose}
      oncancel={changing ? cancel : undefined}
    />
  {:else}
    <div class={['columns', { menu: canEdit }]}>
      {#if canEdit}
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
          <Modifiers
            {layer}
            {hasCommand}
            ontoggle={(modifier) => (layer = toggleModifier(layer, modifier))}
          />
          {#if canEdit}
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
          {system}
          {names}
          {phone}
          selectedKey={selectedLayer === layer ? selectedKey : undefined}
          dropKey={drag?.target()}
          onpress={canEdit ? pressKey : undefined}
          ongrab={canEdit ? grabKey : undefined}
          onclear={canEdit ? (key) => clearKey(key, layer) : undefined}
          onstep={canEdit ? (step) => edit(stepMouseButtons(layout, step)) : undefined}
        />
      </div>
      <!-- They come and go with an edit, so nothing that can be pressed is below them. Not in the
           box of the keyboard, or the menu would grow with it. -->
      {#if note || tooLong || noteRoom}
        <div
          class="note"
          style:min-height="{noteRoom}px"
          bind:offsetHeight={null, (height) => (noteRoom = Math.max(noteRoom, height ?? 0))}
        >
          {#if tooLong}
            <p class="panel" id="{id}-long">
              The link is over 1,900 characters, too long for a Discord message. You can still copy
              it: to post it, use the link shortener that you prefer.
            </p>
          {/if}
          {#if note}<p class="panel">{note}</p>{/if}
        </div>
      {/if}
    </div>
    {#if canEdit}<Drag bind:this={drag} />{/if}
    {#if naming}
      <MacroDialog
        title={naming.key ? `Macro on ${nameOf(naming.key)}` : 'Macro'}
        start={macroOn(naming.key)}
        onname={named}
        onclose={() => (naming = undefined)}
      />
    {/if}
    {#if uncopied}<LinkDialog link={uncopied} {phone} onclose={() => (uncopied = undefined)} />{/if}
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

  .top,
  .share {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    column-gap: var(--space-4);
  }

  .share {
    flex: 1 1 26rem; /* with less room, it goes below the title */
    row-gap: var(--space-2);
    margin-bottom: var(--space-4);
  }

  .share > p {
    margin: 0;
  }

  .copied {
    flex: 1; /* beside the button, also at 320 px */
  }

  .reminder {
    flex: 1 1 14rem;
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }

  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-4);
    margin-bottom: var(--space-4);
  }

  /* Close together, so that a phone shows much of the keyboard without scrolling */
  .bar:has(+ .view-only) {
    margin-bottom: var(--space-2);
  }

  .view-only {
    margin: 0 0 var(--space-2);
    font-size: var(--font-size-sm);
  }

  .note {
    display: grid;
    grid-column: -2; /* the keyboard's, which is the last */
    gap: var(--space-4);
    align-content: start; /* or what is left would stretch into the kept room */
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

    /* Two lines reach into the space around the row, which stays as high as its buttons. */
    .status {
      align-content: center; /* one line stands beside the middle of the buttons */
      margin-block: calc(-1 * var(--space-2));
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
