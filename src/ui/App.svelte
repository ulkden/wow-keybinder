<script lang="ts">
  import { flushSync, untrack } from 'svelte';
  import { classesOf, classNameOf } from '../core/catalog.ts';
  import { NO_NAMES, type Names } from '../core/describe.ts';
  import { toggleModifier, type Layer } from '../core/layers.ts';
  import { EMPTY_LAYOUT, setClass, stepMouseButtons, type Layout } from '../core/layout.ts';
  import menu from '../data/menu.json';
  import ClassPage from './ClassPage.svelte';
  import Keyboard from './Keyboard.svelte';
  import Modifiers from './Modifiers.svelte';
  import { loadNames } from './load-names.ts';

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

  let names = $state.raw<Names>();
  $effect(() => {
    if (choosing || names) return;
    loadNames().then(
      (loaded) => (names = loaded),
      () => {}, // The keys say "name not loaded", and opening the editor again tries once more.
    );
  });

  /** The pressed button is gone after a change of screen, so the focus moves to the heading. */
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
  <div>
    <h2 bind:this={heading} tabindex="-1">
      {choosing ? 'Choose your class' : (classNameOf(menu, layout) ?? 'Unknown class')}
    </h2>
    {#if gameKnown && !choosing}
      <button class="button" onclick={changeClass}>Change class</button>
    {/if}
  </div>
  {#if choosing}
    <ClassPage
      classes={classesOf(menu)}
      current={layout.classId}
      onchoose={choose}
      oncancel={changing ? cancel : undefined}
    />
  {:else}
    <Modifiers {layer} ontoggle={(modifier) => (layer = toggleModifier(layer, modifier))} />
    <Keyboard
      bindings={layout.bindings}
      mouseButtons={layout.mouseButtons}
      {layer}
      names={gameKnown ? names : NO_NAMES}
      onstep={gameKnown ? (step) => (layout = stepMouseButtons(layout, step)) : undefined}
    />
    <p>The list of abilities is still being built, so nothing can be put on a key yet.</p>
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
    max-width: 62rem; /* the keyboard */
  }

  footer {
    color: var(--color-text-muted);
  }

  div {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-4);
    margin-bottom: var(--space-4);
  }

  h2 {
    margin: 0;
  }

  h2:focus-visible {
    outline: var(--size-ring) solid var(--color-focus);
    outline-offset: var(--size-ring);
  }
</style>
