<script lang="ts">
  import { flushSync, untrack } from 'svelte';
  import { classesOf, classNameOf } from '../core/catalog.ts';
  import { EMPTY_LAYOUT, setClass, type Layout } from '../core/layout.ts';
  import menu from '../data/menu.json';
  import ClassPage from './ClassPage.svelte';

  /** `start` is read once. */
  let { start = EMPTY_LAYOUT }: { start?: Layout } = $props();

  let layout = $state.raw(untrack(() => start));
  let changing = $state(false);
  let heading: HTMLHeadingElement;

  // In another game our class numbers would be wrong, so its class can't be chosen here.
  const gameKnown = $derived(layout.game === menu.game);
  const choosing = $derived(gameKnown && (layout.classId === 0 || changing));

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

<main>
  <h1>WoW Keybinder</h1>
  <h2 bind:this={heading} tabindex="-1">
    {choosing ? 'Choose your class' : (classNameOf(menu, layout) ?? 'Unknown class')}
  </h2>
  {#if choosing}
    <ClassPage
      classes={classesOf(menu)}
      current={layout.classId}
      onchoose={choose}
      oncancel={changing ? cancel : undefined}
    />
  {:else}
    {#if gameKnown}
      <p><button class="button" onclick={changeClass}>Change class</button></p>
    {/if}
    <p>The keyboard and the list of abilities are still being built.</p>
  {/if}
</main>
<footer>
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

  footer {
    color: var(--color-text-muted);
  }

  h2 {
    width: fit-content; /* the ring follows the text */
  }

  h2:focus-visible {
    outline: var(--size-ring) solid var(--color-focus);
    outline-offset: var(--size-ring);
  }
</style>
