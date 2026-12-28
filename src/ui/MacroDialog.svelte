<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { isBlank } from '../core/describe.ts';
  import { fitMacroName } from '../core/link.ts';

  interface Props {
    title: string;
    /** The name at the start. Read once. */
    start: string;
    onname: (name: string) => void;
    /** It has closed, with a name or without. */
    onclose: () => void;
  }
  let { title, start, onname, onclose }: Props = $props();

  const id = $props.id();
  let text = $state(untrack(() => start));
  /** "OK" was pressed without a name. */
  let isMissing = $state(false);
  let dialog: HTMLDialogElement;
  let field: HTMLInputElement;

  onMount(() => {
    dialog.showModal();
    field.select();
  });

  /** The form's own submit, not Enter: the browser knows when an input method is composing. */
  function onsubmit(event: SubmitEvent) {
    event.preventDefault();
    if (isBlank(text)) {
      isMissing = true;
      field.focus();
      return;
    }
    dialog.close(); // first, because it gives the focus back
    onname(fitMacroName(text.trim()));
  }

  /** The Enter that opened the dialog may still be held, and would confirm it at once. */
  function onkeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' && event.repeat) event.preventDefault();
  }

  /** A press began here, and not on the entry that opened the dialog. */
  let hasPressed = false;

  /** The second press of a double click on the entry must not take the focus from the field. */
  function onmousedown(event: MouseEvent) {
    if (event.detail <= 1) hasPressed = true;
    else if (!hasPressed) event.preventDefault();
  }

  /** The click of that press, which can land on a button here */
  const isStray = (event: MouseEvent) => event.detail > 1 && !hasPressed;
</script>

<dialog class="panel" aria-labelledby="{id}-title" bind:this={dialog} {onclose} {onmousedown}>
  <h2 id="{id}-title">{title}</h2>
  <!-- `novalidate`: a name from a link can be longer than the field takes, also after an edit. -->
  <form novalidate {onsubmit}>
    <label for="{id}-name">Name</label>
    <input
      class="field"
      id="{id}-name"
      type="text"
      maxlength="12"
      autocomplete="off"
      spellcheck="false"
      aria-describedby="{id}-hint"
      aria-invalid={isMissing}
      bind:value={text}
      bind:this={field}
      oninput={() => (isMissing = false)}
      {onkeydown}
    />
    <p id="{id}-hint" class={{ missing: isMissing }} role="status">
      {isMissing ? 'Type a name first.' : 'At most 12 characters.'}
    </p>
    <div>
      <button
        class="button"
        onclick={(event) => {
          if (isStray(event)) event.preventDefault();
        }}
      >
        OK
      </button>
      <button
        class="button"
        type="button"
        onclick={(event) => {
          if (!isStray(event)) dialog.close();
        }}
      >
        Cancel
      </button>
    </div>
  </form>
</dialog>

<style>
  h2 {
    overflow-wrap: anywhere;
  }

  label {
    display: block;
    margin-bottom: var(--space-2); /* room for the focus ring */
  }

  p {
    margin: var(--space-2) 0 var(--space-4);
    color: var(--color-text-muted);
  }

  .missing {
    color: var(--color-text-warning);
  }

  div {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--space-2);
  }
</style>
