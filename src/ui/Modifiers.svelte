<script lang="ts">
  import {
    hasModifier,
    MODIFIER_NAMES,
    MODIFIERS,
    type Layer,
    type Modifier,
  } from '../core/layers.ts';

  interface Props {
    /** The layer that the page shows */
    layer: Layer;
    ontoggle: (modifier: Modifier) => void;
  }
  let { layer, ontoggle }: Props = $props();
</script>

<div role="group" aria-label="Modifiers">
  {#each MODIFIERS as modifier (modifier)}
    <button
      class="button"
      aria-pressed={hasModifier(layer, modifier)}
      onclick={() => ontoggle(modifier)}
    >
      {MODIFIER_NAMES[modifier]}{modifier === 'command' ? ' (Mac only)' : ''}
    </button>
  {/each}
</div>

<style>
  div {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2); /* room for the focus ring */
    margin-bottom: var(--space-4);
  }
</style>
