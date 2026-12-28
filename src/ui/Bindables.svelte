<script lang="ts">
  import { rowsFor, sectionsFor, type MenuRow, type SectionData } from '../core/catalog.ts';
  import { search, searchables, wordsOf } from '../core/search.ts';
  import menu from '../data/menu.json';

  interface Props {
    /** The layout's class, also one that the menu doesn't have */
    classId: number;
    /** By section id. `undefined` as long as they aren't loaded */
    data: ReadonlyMap<string, SectionData> | undefined;
    /** Loading didn't work. The page says so above. */
    failed: boolean;
    selected: Pick<MenuRow, 'kind' | 'id'> | undefined;
    onpress: (entry: Pick<MenuRow, 'kind' | 'id'>) => void;
  }
  let { classId, data, failed, selected, onpress }: Props = $props();

  let lowerRanks = $state(false);
  /** What the user has opened or folded, by section id or "section/group" */
  const folds = $state<Record<string, boolean>>({});

  let query = $state('');
  /** Spaces or "..." leave the menu as it is. */
  const searching = $derived(wordsOf(query).length > 0);
  // Prepared at the first letter, then kept until the data or the class changes
  const entries = $derived(data ? searchables(menu, data, classId) : []);
  const results = $derived(searching ? search(entries, query, lowerRanks) : []);
  const status = $derived.by(() => {
    if (!searching) return '';
    if (!data) return failed ? 'Not loaded' : 'Loading…';
    if (results.length === 0) return 'No results';
    return results.length === 1 ? '1 result' : `${results.length} results`;
  });

  let field: HTMLInputElement;
  let list: HTMLElement;

  const toTop = () => (list.scrollTop = 0);

  function clear() {
    query = '';
    toTop();
    field.focus(); // the "Clear" button goes away
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || query === '') return;
    event.preventDefault(); // Safari may leave full screen
    clear();
  }

  function onfocus({ currentTarget }: FocusEvent & { currentTarget: HTMLElement }) {
    // Firefox leaves a wrapped name partly outside the list. Not on a click: the row would move away
    // under the pointer.
    if (currentTarget.matches(':focus-visible')) currentTarget.scrollIntoView({ block: 'nearest' });
  }
</script>

{#snippet fold(id: string, name: string, isOpen: boolean)}
  <button class="row" aria-expanded={isOpen} onclick={() => (folds[id] = !isOpen)} {onfocus}>
    {name}
  </button>
{/snippet}

{#snippet rows(all: readonly MenuRow[])}
  {#each all as { kind, id, name, rank } (`${kind}:${id}`)}
    <li>
      <!-- Not on the second click of a double click: it would undo what the first one did. -->
      <button
        class="row"
        aria-pressed={selected?.kind === kind && selected.id === id}
        onclick={(event) => {
          if (event.detail <= 1) onpress({ kind, id });
        }}
        {onfocus}
      >
        {name}
        {#if rank}<span>Rank {rank}</span>{/if}
      </button>
    </li>
  {/each}
{/snippet}

<section class="panel" aria-label="Abilities, items and functions">
  <div class="tools">
    <input
      class="field"
      type="search"
      aria-label="Search abilities, items and functions"
      placeholder="Search"
      maxlength="50"
      autocomplete="off"
      spellcheck="false"
      bind:value={query}
      bind:this={field}
      oninput={toTop}
      {onkeydown}
    />
    {#if query}<button class="button" onclick={clear}>Clear</button>{/if}
    <button class="button" aria-pressed={lowerRanks} onclick={() => (lowerRanks = !lowerRanks)}>
      Show lower ranks
    </button>
  </div>
  <p role="status">{status}</p>
  <!-- The tabindex keeps Firefox from making it a Tab stop of its own when it scrolls. -->
  <div class="list" bind:this={list} tabindex="-1">
    <!-- Safari drops a list with `list-style: none`, unless it has the role. -->
    {#if searching}
      <ul class="results" role="list" aria-label="Results">{@render rows(results)}</ul>
    {:else}
      {#each sectionsFor(menu, classId) as section (section.id)}
        <!-- The class's own section starts open. -->
        {const isOpen = $derived(folds[section.id] ?? section.class !== undefined)}
        <h3>{@render fold(section.id, section.name, isOpen)}</h3>
        {#if isOpen}
          {#each data?.get(section.id)?.groups as group (group.id)}
            {const foldId = $derived(`${section.id}/${group.id}`)}
            <h4>{@render fold(foldId, group.name, !!folds[foldId])}</h4>
            {#if folds[foldId]}
              <ul role="list">{@render rows(rowsFor(group, classId, lowerRanks))}</ul>
            {/if}
          {:else}
            <p>{failed ? 'Not loaded' : 'Loading…'}</p>
          {/each}
        {/if}
      {/each}
    {/if}
  </div>
</section>

<style>
  section {
    display: flex;
    flex-direction: column;
    height: 20rem; /* not the maximum: the keyboard below would move with the results */
    padding: 0;
  }

  /* Beside the keyboard: as high as that, whatever is open */
  @media (min-width: 64rem) {
    section {
      contain: size;
      height: auto;
    }
  }

  div {
    padding: var(--space-2); /* room for the focus ring */
  }

  .tools {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .field {
    flex: 1 0 45%; /* leaves room for "Clear" on its line */
  }

  /* "Clear" does the same, and Tab reaches it. */
  .field::-webkit-search-cancel-button {
    display: none;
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
  .row[aria-expanded]::before {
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
    display: grid;
    gap: var(--space-1); /* room for the glow of a selected row */
    margin: 0;
    padding: 0 0 0 calc(var(--space-6) - var(--space-1)); /* below the name of the group */
    list-style: none;
  }

  .results {
    padding: 0;
  }

  li {
    overflow-wrap: anywhere;
  }

  span {
    color: var(--color-text-muted);
    white-space: nowrap;
  }
</style>
