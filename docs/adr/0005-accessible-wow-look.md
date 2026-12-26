# 0005. A WoW look that meets WCAG 2.2 AA

Date: 2026-12-26 · Status: Accepted

## Context

The page should look like the stock WoW interface: dark textures, gold text, glowing selections. That look easily fails contrast, and dragging and glows exclude people who can't use or see them.

## Decision

1. **Contrast by design:** 4.5:1 for text; 3:1 for large text, control borders, focus rings and selected states. Colour pairs are theme tokens with unit tests, and come before the components that use them.
2. Gold text sits on dark panels. Text never sits directly on a busy texture.
3. **Key letters over icons** are black with a white outline. Tools can't judge that, so it gets a visual check against the lightest, darkest and busiest icons.
4. **Every action works by click and by keyboard.** Dragging is an extra.
5. The gold glow always comes with a second sign that doesn't depend on colour, and the state is exposed to screen readers.
6. `prefers-reduced-motion` turns the glow animation off.
7. Each key is a button whose name says the key, the layer and what's assigned.

## Consequences

- axe runs in CI on every page state that a test reaches. It finds only part of the problems, so T-14 adds a manual pass with a screen reader.
