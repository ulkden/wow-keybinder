// Combinations that macOS or Windows uses itself, or that the game refuses there. Written by hand
// from docs/data-sources.md ("Modifier limits"), which has the source of each: a new row goes there
// first. Only a combination that a source names is here, so Shift+Ctrl+Up Arrow isn't.
import type { KeyId } from './keys.ts';
import { withModifiers, type Layer } from './layers.ts';

/** By modifiers and `KeyId`, in the order of `withModifiers`. */
export const SYSTEM_SHORTCUTS = {
  macOS: {
    'Ctrl+ArrowUp': 'opens Mission Control',
    'Ctrl+ArrowDown': "shows the app's windows",
    'Ctrl+ArrowLeft': 'switches the desktop',
    'Ctrl+ArrowRight': 'switches the desktop',
    'Ctrl+Space': 'switches the input source if you use several',
    'Ctrl+Alt+Space': 'switches the input source if you use several',
    'Ctrl+F2': 'moves the focus to the menu bar',
    'Ctrl+F3': 'moves the focus to the Dock',
    'Ctrl+F4': 'moves the focus to the next window',
    'Ctrl+F5': 'moves the focus to the toolbar',
    'Ctrl+F6': 'moves the focus to the floating window',
    'Shift+Ctrl+F6': 'moves the focus to the previous panel',
    'Ctrl+F7': 'changes how Tab moves the focus',
    'Ctrl+F8': 'moves the focus to the status menu',
    'Ctrl+Tab': "doesn't work in the game",
    'Ctrl+M1': 'refused by the game',
    'Command+KeyQ': 'quits the app',
    'Shift+Command+KeyQ': 'logs out',
    'Shift+Alt+Command+KeyQ': 'logs out at once',
    'Ctrl+Command+KeyQ': 'locks the screen',
    'Alt+Command+Escape': 'forces an app to quit',
    'Command+KeyH': 'hides the app',
    'Alt+Command+KeyH': 'hides the other apps',
    'Command+KeyM': 'minimises the window',
    'Alt+Command+KeyM': 'minimises all windows',
    'Command+KeyW': 'closes the window',
    'Alt+Command+KeyW': 'closes all windows',
    'Ctrl+Command+KeyF': 'switches full screen',
    'Command+Tab': 'switches the app',
    'Command+Backquote': 'switches the window',
    'Shift+Command+Backquote': 'switches the window',
    'Alt+Command+Backquote': 'moves the focus to the window drawer',
    'Command+Space': 'opens Spotlight',
    'Alt+Command+Space': 'opens a Spotlight search',
    'Ctrl+Command+Space': 'opens the Character Viewer',
    'Alt+Command+KeyD': 'shows or hides the Dock',
    'Alt+Command+F5': 'opens the Accessibility Shortcuts',
    'Shift+Command+Digit3': 'takes a screenshot',
    'Shift+Command+Digit4': 'takes a screenshot',
    'Shift+Command+Digit5': 'takes a screenshot',
    'Shift+Ctrl+Command+Digit3': 'takes a screenshot',
    'Shift+Ctrl+Command+Digit4': 'takes a screenshot',
  },
  Windows: {
    PrintScreen: 'takes a screenshot',
    MetaLeft: 'opens the Start menu',
    MetaRight: 'opens the Start menu',
    'Ctrl+Escape': 'opens the Start menu',
    'Shift+Ctrl+Escape': 'opens Task Manager',
    'Ctrl+Alt+Delete': 'opens the security screen',
    'Ctrl+Space': 'switches Chinese input',
    'Ctrl+Alt+Tab': 'switches the window',
    'Alt+Tab': 'switches the window',
    'Alt+Escape': 'switches the window',
    'Alt+F4': 'closes the window',
    'Alt+Space': "opens the window's menu",
    'Alt+PrintScreen': 'takes a screenshot',
    'Shift+Alt+PrintScreen': 'switches High Contrast',
    'Shift+Alt+NumLock': 'switches Mouse Keys',
    // With Num Lock on, Shift turns the number pad into the keys printed below the digits.
    'Shift+Numpad0': 'acts as Insert if Num Lock is on',
    'Shift+Numpad1': 'acts as End if Num Lock is on',
    'Shift+Numpad2': 'acts as Down Arrow if Num Lock is on',
    'Shift+Numpad3': 'acts as Page Down if Num Lock is on',
    'Shift+Numpad4': 'acts as Left Arrow if Num Lock is on',
    'Shift+Numpad6': 'acts as Right Arrow if Num Lock is on',
    'Shift+Numpad7': 'acts as Home if Num Lock is on',
    'Shift+Numpad8': 'acts as Up Arrow if Num Lock is on',
    'Shift+Numpad9': 'acts as Page Up if Num Lock is on',
  },
} as const satisfies Record<string, Readonly<Record<string, string>>>;

export type System = keyof typeof SYSTEM_SHORTCUTS;

/** From the browser's `userAgent`. Whatever isn't a Mac counts as Windows, Linux and phones too. */
export function systemOf(userAgent: string): System {
  return userAgent.includes('Macintosh') ? 'macOS' : 'Windows';
}

/** "macOS: opens Mission Control", or `undefined`. Such a combination can be assigned all the same. */
export function systemNote(system: System, layer: Layer, key: KeyId): string | undefined {
  const shortcuts: Readonly<Record<string, string>> = SYSTEM_SHORTCUTS[system];
  const what = shortcuts[withModifiers(layer, key)];
  return what && `${system}: ${what}`;
}
