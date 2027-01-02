import { expect, type Page } from '@playwright/test';

/**
 * Collects errors, failed responses and requests to other sites. Call it before `goto`.
 * Not in a test that takes a picture: in WebKit, that itself reports a blocked stylesheet.
 */
export function watchForProblems(page: Page, baseURL: string | undefined): string[] {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('response', (response) => {
    if (!response.ok()) problems.push(`${response.status()} ${response.url()}`);
  });
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(baseURL ?? '') && !url.startsWith('data:')) problems.push(url);
  });
  return problems;
}

/** Collects what changes on the page, as "Q aria-pressed": the name of a button or the role, and what. */
export const watchChanges = (page: Page) =>
  page.locator('body').evaluateHandle((body) => {
    const seen: string[] = [];
    new MutationObserver((records) => {
      for (const { type, target, attributeName } of records) {
        const element = target instanceof Element ? target : target.parentElement!;
        const owner = element.closest('button') ?? element;
        const name = owner.ariaLabel ?? owner.getAttribute('role') ?? owner.textContent;
        seen.push(`${name.trim().replace(/\s+/g, ' ')} ${attributeName ?? type}`);
      }
    }).observe(body, { subtree: true, attributes: true, childList: true, characterData: true });
    return seen;
  });

/** The colour of a token as `toHaveCSS` sees it. */
export const colour = (page: Page, name: string) =>
  page.evaluate((token) => {
    const root = document.documentElement;
    if (!getComputedStyle(root).getPropertyValue(token)) throw new Error(`no token ${token}`);
    const probe = document.createElement('i');
    probe.style.color = `var(${token})`;
    root.append(probe);
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  }, `--color-${name}`);

/** Nothing in storage, databases, caches and cookies (N2). */
export async function expectNothingStored(page: Page): Promise<void> {
  const stored = await page.evaluate(async () => ({
    local: Object.keys(localStorage),
    session: Object.keys(sessionStorage),
    databases: (await indexedDB.databases()).map((database) => database.name),
    caches: await caches.keys(),
  }));
  expect(stored).toEqual({ local: [], session: [], databases: [], caches: [] });
  expect(await page.context().cookies()).toEqual([]);
}
