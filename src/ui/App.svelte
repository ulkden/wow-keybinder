<script lang="ts">
  import { flushSync, untrack } from 'svelte';
  import { classesOf, classNameOf } from '../core/catalog.ts';
  import { NO_NAMES } from '../core/describe.ts';
  import { toggleModifier, type Layer } from '../core/layers.ts';
  import { EMPTY_LAYOUT, setClass, stepMouseButtons, type Layout } from '../core/layout.ts';
  import menu from '../data/menu.json';
  import Bindables from './Bindables.svelte';
  import ClassPage from './ClassPage.svelte';
  import Keyboard from './Keyboard.svelte';
  import Modifiers from './Modifiers.svelte';
  import { loadData, type GameData } from './load-data.ts';

  /** `start` is read once. */
  let { start = EMPTY_LAYOUT }: { start?: Layout } = $props();

  let layout = $state.raw(untrack(() => start));
  let changing = $state(false);
  /** Which layer the page shows. It isn't part of the layout, so not of the link either. */
  let layer = $state<Layer>(0);
  let heading: HTMLHeadingElement;

  // In another game our class numbers would be wrong, so its class can't be chosen here.
  const gameKnown = $derived(layout.game === menu.game);
  const choosing = $derived(gameKnown && (layout.classId === 0 || changing));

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

  /** The pressed button is gone after the change, so the focus moves to the heading. */
  function changeScreen(change: () => void) {
    change();
    flushSync();
    heading.focus();
  }

  const choose = (classId: number) =>
    changeScreen(() => {
      layout = setClass(layout, classId);
      changing = false;
    });
  const cancel = () => changeScreen(() => (changing = false));
  const changeClass = () => changeScreen(() => (changing = true));
</script>

<main class={{ editor: !choosing }}>
  <h1>WoW Keybinder</h1>
  <div class="bar">
    <h2 bind:this={heading} tabindex="-1">
      {choosing ? 'Choose your class' : (classNameOf(menu, layout) ?? 'Unknown class')}
    </h2>
    {#if inEditor}
      <button class="button" onclick={changeClass}>Change class</button>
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
      current={layout.classId}
      onchoose={choose}
      oncancel={changing ? cancel : undefined}
    />
  {:else}
    <div class={['columns', { menu: gameKnown }]}>
      {#if gameKnown}
        <Bindables classId={layout.classId} data={data?.sections} {failed} />
      {/if}
      <div>
        <Modifiers {layer} ontoggle={(modifier) => (layer = toggleModifier(layer, modifier))} />
        <Keyboard
          bindings={layout.bindings}
          mouseButtons={layout.mouseButtons}
          {layer}
          names={gameKnown ? data?.names : NO_NAMES}
          onstep={gameKnown ? (step) => (layout = stepMouseButtons(layout, step)) : undefined}
        />
        <p>This page is still being built, so nothing can be put on a key yet.</p>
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

  .columns {
    display: grid;
    grid-template-columns: minmax(0, 62rem); /* the keyboard */
    gap: var(--space-4);
  }

  @media (min-width: 64rem) {
    .menu {
      grid-template-columns: minmax(14rem, 1fr) minmax(0, 62rem);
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
