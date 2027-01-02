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
    /** Without it, Command keeps its place but can't be seen or reached. */
    hasCommand: boolean;
    ontoggle: (modifier: Modifier) => void;
  }
  let { layer, hasCommand, ontoggle }: Props = $props();

  const buttons: Partial<Record<Modifier, HTMLButtonElement>> = {};

  // Before the page changes: afterwards the browser may have dropped the focus.
  $effect.pre(() => {
    if (!hasCommand && buttons.command && document.activeElement === buttons.command)
      buttons.alt?.focus();
  });
</script>

<div class="modifiers" role="group" aria-label="Modifiers">
  {#each MODIFIERS as modifier (modifier)}
    <button
      class={['button', { gone: modifier === 'command' && !hasCommand }]}
      bind:this={buttons[modifier]}
      aria-pressed={hasModifier(layer, modifier)}
      onclick={() => ontoggle(modifier)}
    >
      {MODIFIER_NAMES[modifier]}{modifier === 'command' ? ' (Mac only)' : ''}
    </button>
  {/each}
</div>

<style>
  .modifiers {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2); /* room for the focus ring */
  }

  /* Its room stays, so nothing moves when it comes or goes. */
  .gone {
    visibility: hidden;
  }
</style>
