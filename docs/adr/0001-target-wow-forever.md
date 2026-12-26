# 0001. World of Warcraft: Forever only

Date: 2026-12-26 · Status: Accepted

## Context

The seed didn't name a game version. Its race list is Classic's eight plus "Windwalker", which matches Forever's Windshaper Skyborne. Spells, ranks, racials and items differ between Forever, Classic Era and Retail.

## Decision

1. The first release covers Forever only (client 1.60.x), including both Skyborne races.
2. Data files and links both record which game they belong to, from the first version on.

## Consequences

- One dataset to curate and one set of rules for modifiers and bindings.
- Classic or Retail can be added later without changing old links.
