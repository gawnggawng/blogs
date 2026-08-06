# Button pending states (client actions)

Audit and align mutating client controls so each shows `disabled` + a gerund
label (`Publishing…`) while its request/action is in flight. No global header
spinner. Feed scroll skeletons and search result skeletons stay as-is.

## Pattern

- `disabled={pending}` on the control that started the work
- Label swaps to a gerund while pending
- Lists track pending per row/id when multiple identical actions exist
- Dialogs: disable Cancel + confirm while pending; block dismiss while pending

## In scope (gaps)

1. Publish / Unpublish — loading label
2. Studio Sign out — client pending + `Signing out…`
3. Delete post — per-row pending; confirm `Deleting…`
4. Image insert — disable image control + `Uploading…` while upload runs
5. Copy code — disable briefly during clipboard write (low priority)

## Out of scope

Infinite feed sentinel, search-as-you-type, demos.
