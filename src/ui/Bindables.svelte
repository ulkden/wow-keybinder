<script lang="ts">
  import { rowsFor, sectionsFor, type SectionData } from '../core/catalog.ts';
  import menu from '../data/menu.json';

  interface Props {
    /** The layout's class, also one that the menu doesn't have */
    classId: number;
    /** By section id. `undefined` as long as they aren't loaded */
    data: ReadonlyMap<string, SectionData> | undefined;
    /** Loading didn't work. The page says so above. */
    failed: boolean;
  }
  let { classId, data, failed }: Props = $props();

  let lowerRanks = $state(false);
  /** What the user has opened or folded, by section id or "section/group" */
  const folds = $state<Record<string, boolean>>({});
</script>

{#snippet fold(id: string, name: string, isOpen: boolean)}
  <button class="row" aria-expanded={isOpen} onclick={() => (folds[id] = !isOpen)}>{name}</button>
{/snippet}

<section class="panel" aria-label="Abilities, items and functions">
  <div>
    <button class="button" aria-pressed={lowerRanks} onclick={() => (lowerRanks = !lowerRanks)}>
      Show lower ranks
    </button>
  </div>
  <!-- The tabindex keeps Firefox from making it a Tab stop of its own when it scrolls. -->
  <div class="list" tabindex="-1">
    {#each sectionsFor(menu, classId) as section (section.id)}
      <!-- The class's own section starts open. -->
      {const isOpen = $derived(folds[section.id] ?? section.class !== undefined)}
      <h3>{@render fold(section.id, section.name, isOpen)}</h3>
      {#if isOpen}
        {#each data?.get(section.id)?.groups as group (group.id)}
          {const id = $derived(`${section.id}/${group.id}`)}
          <h4>{@render fold(id, group.name, !!folds[id])}</h4>
          {#if folds[id]}
            <!-- Text for now: a button that does nothing would mislead. Safari drops the list with
                 `list-style: none`, unless it has the role. -->
            <ul role="list">
              {#each rowsFor(group, classId, lowerRanks) as { kind, id, name, rank } (`${kind}:${id}`)}
                <li>
                  {name}
                  {#if rank}<span>Rank {rank}</span>{/if}
                </li>
              {/each}
            </ul>
          {/if}
        {:else}
          <p>{failed ? 'Not loaded' : 'Loading…'}</p>
        {/each}
      {/if}
    {/each}
  </div>
</section>

<style>
  section {
    display: flex;
    flex-direction: column;
    max-height: 20rem;
    padding: 0;
  }

  /* Beside the keyboard: as high as that, whatever is open */
  @media (min-width: 64rem) {
    section {
      contain: size;
      max-height: none;
    }
  }

  div {
    padding: var(--space-2); /* room for the focus ring */
  }

  .list {
    display: flex;
    flex-direction: column;
    gap: var(--space-1); /* room for the glow of a selected row */
    min-height: 5rem; /* with less, a focused row and its ring don't fit */
    box-sizing: border-box;
    overflow-y: auto;
  }

  h3,
  h4,
  p {
    margin: 0;
    font-size: var(--font-size-md);
  }

  h3 > .row {
    color: var(--color-text-accent);
  }

  h4,
  p {
    padding-inline-start: var(--space-3);
  }

  /* An arrow made of two borders, which forced colours keep */
  .row::before {
    content: '';
    flex: none;
    box-sizing: border-box;
    width: var(--space-2);
    height: var(--space-2);
    border: solid;
    border-width: 0 var(--size-border) var(--size-border) 0;
    rotate: -45deg;
  }

  .row[aria-expanded='true']::before {
    rotate: 45deg;
  }

  ul {
    margin: 0;
    padding: 0 0 0 calc(var(--space-6) + var(--space-2)); /* below the name of the group */
    list-style: none;
  }

  li {
    padding-block: var(--space-1);
    overflow-wrap: anywhere;
  }

  span {
    color: var(--color-text-muted);
    white-space: nowrap;
  }
</style>
