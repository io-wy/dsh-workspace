# Workspace links verification — 2026-11-27

The committed change adds plugin-owned Linked Workspace records while deriving the Primary Workspace from DSH. It targets DSH 0.2.2-rc.5 and stores only non-empty linked ID lists in the Web client's versioned local storage.

## Code ablation

- Reused DSH's native Modal instead of maintaining a second overlay, Escape handler, and focus implementation.
- Projected Session cards once, then applied search and Workspace filters to that projection.
- Removed the effect that copied Workspace deletion into filter state; the active filter is derived from the current Workspace catalog.
- Kept one observable links collection with browser persistence; no Host service, RPC, or polling was added.

The final Session Board browser bundle is 22,745 bytes, compared with the recorded pre-ablation build of approximately 24.41 KB. Removing the filter-reset effect reduced the latest 22,760-byte build by 15 bytes. Other simultaneous workspace changes were excluded from this comparison and commit.

## Validation

- TypeScript host and client checks passed.
- Clean production build passed.
- Vitest: 10 test files and 24 tests passed, including package artifacts and tarball contents.
- Browser checks ran against a separate DSH home with three temporary Workspaces and the isolated commit build, without reading or generating images.
- Search, add/remove links, +N counts, primary/linked filtering, refresh persistence, native Escape, focus restoration, and original Session navigation passed without browser errors.
- Native archive hid the Session while retaining links; refresh while archived retained the same records; native unarchive restored the card, links, and original execution directory.
- Native deletion of a Linked Workspace hid its invalid association and returned the filter to all Workspaces while leaving the stored record intact.
- Component/store tests cover waiting for a ready Session catalog and lazily pruning permanently absent Sessions.

Links are local to the current Web origin/browser. Visual layout was not inspected, as requested.
