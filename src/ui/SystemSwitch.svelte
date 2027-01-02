<script lang="ts">
  import type { System } from '../core/system-shortcuts.ts';

  interface Props {
    system: System;
    onchoose: (system: System) => void;
  }
  let { system, onchoose }: Props = $props();

  const NAMES: [System, string][] = [
    ['Windows', 'Windows'],
    ['macOS', 'Mac'],
  ];
</script>

<div role="group" aria-label="System">
  {#each NAMES as [id, name] (id)}
    <button class="button" aria-pressed={system === id} onclick={() => onchoose(id)}>{name}</button>
  {/each}
</div>

<style>
  div {
    display: flex;
    gap: var(--space-2); /* room for the focus ring */
  }
</style>
