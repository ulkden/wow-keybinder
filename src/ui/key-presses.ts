/**
 * Without a modifier, and not while text is being composed (an input method, the accent popup).
 * Safari is said to send the Enter that ends a composition without `isComposing`: only 229 shows it.
 */
export function isPlain(event: KeyboardEvent): boolean {
  const { shiftKey, ctrlKey, altKey, metaKey, isComposing, keyCode } = event;
  return !(shiftKey || ctrlKey || altKey || metaKey || isComposing || keyCode === 229);
}

/**
 * Ctrl+Z or Command+Z on every system. With Caps Lock it is "Z". On a keyboard with letters of
 * another script ("я") the place of the key counts, but not if it types a sign: ";" on Dvorak.
 */
export function isUndo(event: KeyboardEvent): boolean {
  const { key, code, ctrlKey, metaKey, shiftKey, altKey } = event;
  const isZ =
    key.toLowerCase() === 'z' ||
    (code === 'KeyZ' && /[^\p{Script=Latin}\p{Script=Common}]/u.test(key));
  return isZ && ctrlKey !== metaKey && !shiftKey && !altKey;
}
