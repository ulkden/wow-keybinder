<script lang="ts">
  import type { ClassSection } from '../core/catalog.ts';

  interface Props {
    classes: readonly ClassSection[];
    /** The layout's class number, 0 for none. */
    current: number;
    onchoose: (classId: number) => void;
    /** Only when there is a class to go back to. */
    oncancel?: (() => void) | undefined;
  }

  let { classes, current, onchoose, oncancel }: Props = $props();
</script>

{#if oncancel}
  <p><button class="button" onclick={oncancel}>Cancel</button></p>
{:else}
  <p>
    Plan your World of Warcraft: Forever keybinds and share them as a link. This page is being
    built. Only the link keeps your layout: when you are done, copy it or bookmark the page. Later
    edits need a new one.
  </p>
{/if}
<!-- Safari drops the list with `list-style: none`, unless it has the role. -->
<ul class="panel" role="list">
  {#each classes as { class: id, name } (id)}
    <li>
      <button
        class="row"
        data-class={id}
        aria-pressed={id === current}
        onclick={() => onchoose(id)}
      >
        {name}
      </button>
    </li>
  {/each}
</ul>

<style>
  ul {
    display: grid;
    gap: var(--space-1); /* room for the glow of the selected row */
    max-width: 20rem;
    margin: 0;
    list-style: none;
  }

  /* By the class's number in links. The colour never shows a state: it is the same in all of them. */
  [data-class='1'] {
    color: var(--color-class-warrior);
  }

  [data-class='2'] {
    color: var(--color-class-paladin);
  }

  [data-class='3'] {
    color: var(--color-class-hunter);
  }

  [data-class='4'] {
    color: var(--color-class-rogue);
  }

  [data-class='5'] {
    color: var(--color-class-priest);
  }

  [data-class='7'] {
    color: var(--color-class-shaman);
  }

  [data-class='8'] {
    color: var(--color-class-mage);
  }

  [data-class='9'] {
    color: var(--color-class-warlock);
  }

  [data-class='11'] {
    color: var(--color-class-druid);
  }
</style>
