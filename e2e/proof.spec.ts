import { expect, test } from '@playwright/test';

// Proof 1 of T-16, reverted in the next commit.
test('proof: fails in Firefox', ({ browserName }) => {
  expect(browserName).not.toBe('firefox');
});
