<script lang="ts">
  import { onMount } from 'svelte';

  interface Props {
    /** The link that the browser didn't copy */
    link: string;
    /** Without a Ctrl key */
    phone: boolean;
    onclose: () => void;
  }
  let { link, phone, onclose }: Props = $props();

  const id = $props.id();
  let dialog: HTMLDialogElement;
  let field: HTMLTextAreaElement;

  onMount(() => {
    dialog.showModal();
    field.select();
  });

  /**
   * A press keeps focus and selection, or Ctrl+C would copy nothing. The second press of a double
   * click on "Copy link" lands here too. In the field, Chromium would undo the selection only after
   * the `click`.
   */
  const onmousedown = (event: MouseEvent) => event.preventDefault();

  function selectAll() {
    field.focus();
    field.select();
  }
</script>

<dialog class="panel" aria-labelledby="{id}-title" bind:this={dialog} {onclose} {onmousedown}>
  <h2 id="{id}-title">Copy the link yourself</h2>
  <p id="{id}-hint">
    The browser did not let the page copy it.
    {#if phone}
      Hold your finger on the link, then choose Copy.
    {:else}
      The link is selected: press Ctrl+C, or Cmd+C on a Mac.
    {/if}
  </p>
  <label for="{id}-link">Link</label>
  <!-- Not an input: there the page leaves Backspace to the browser, and WebKit could go back a page. -->
  <textarea
    class="field"
    id="{id}-link"
    readonly
    rows="4"
    aria-describedby="{id}-hint"
    value={link}
    bind:this={field}
    onclick={selectAll}></textarea>
  <button
    class="button"
    onclick={(event) => {
      // Not the second click of a double click on "Copy link"
      if (event.detail <= 1) dialog.close();
    }}
  >
    Close
  </button>
</dialog>

<style>
  p {
    margin: 0 0 var(--space-4);
  }

  label,
  .button {
    display: block;
  }

  .field {
    margin-block: var(--space-2) var(--space-4); /* room for the focus ring */
  }

  .button {
    margin-inline-start: auto;
  }
</style>
