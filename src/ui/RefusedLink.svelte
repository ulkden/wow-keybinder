<script lang="ts">
  import type { Refusal } from './address.ts';

  let { reason }: { reason: Refusal } = $props();

  /** A new step in the history, so Back returns to the link. main.ts sees the change. */
  const startNew = () => (location.hash = '');
</script>

<p>
  {#if reason === 'newer'}
    It was made by a newer version of this page, or it is damaged. Reload the page to get the newest
    version. If that does not help, copy the link again.
  {:else}
    Part of it may be missing, or a character may have changed on the way. Copy the whole link again
    and open it.
  {/if}
</p>
<p>The link stays in the address until you start a new layout.</p>
<button class="button" onclick={startNew}>Start a new layout</button>
