# 0002. A static Svelte app on GitHub Pages

Date: 2026-12-26 · Status: Accepted

## Context

The page is one screen of interactive controls with no accounts or server data. It has to load fast, run entirely in the browser and cost nothing to host.

## Decision

1. **Svelte 5, TypeScript and Vite**, built to static files. No SvelteKit: there is one page and no server.
2. **No UI, drag or state library.** Drag uses pointer events in our own code, because click and keyboard assignment have to work anyway. A new runtime dependency needs the owner's agreement.
3. **GitHub Pages**, at `www.bindon.click` (until 2026-12-26 at `ulkden.github.io/wow-keybinder`), with relative asset paths.
4. **TypeScript 6.0 for now.** Svelte's checker accepts 7.1, but `typescript-eslint` 8.77 needs a version below 6.1. Move when it catches up.
5. **Vitest, Playwright and axe** for tests; ESLint and Prettier for style.

React was the main alternative. Its larger runtime buys little for one screen.

## Consequences

- Pages documents no way to set HTTP headers, so a content security policy has to be a `<meta>` tag.
- Pages has soft limits of 1 GB per site and 100 GB of traffic a month. Icons are the part to watch.
- Pages redirects the old address and `bindon.click` to `www.bindon.click`, and browsers carry the part after `#` across. Links hold the domain, so it has to stay registered. If we leave Pages, a small page there can forward links.
