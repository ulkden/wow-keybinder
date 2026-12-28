/**
 * Without a modifier, and not while text is being composed (an input method, the accent popup).
 * Safari is said to send the Enter that ends a composition without `isComposing`: only 229 shows it.
 */
export function isPlain(event: KeyboardEvent): boolean {
  const { shiftKey, ctrlKey, altKey, metaKey, isComposing, keyCode } = event;
  return !(shiftKey || ctrlKey || altKey || metaKey || isComposing || keyCode === 229);
}
