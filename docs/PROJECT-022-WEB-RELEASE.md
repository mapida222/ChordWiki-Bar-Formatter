# PROJECT-022 Web integration (2026-11-29)

The release is based on public main `f9295d29373a2792defea1a05576ddd6fcc19e79`, rather than overwriting it with the older development checkout. Existing Formatter editing, mobile correction, history grouping and scroll changes remain in place.

## Changes

- Unified MusicXML and ChordTube tabs, ChordTube first, with a standard straight accent bottom border. Light active tab is white; inactive tab is recessed. Both themes retain their existing tokens.
- Shared input/result/settings/export layout, beginner guidance, samples, collapsible help and manual input, custom file selection/drop targets.
- History adds only `ChordTube変換ページを新設`. Both conversion page announcements use the `変換ツール` category; the 22 historical entries remain.
- MusicXML keeps the published structured-measure tempo conversion and current/legacy persisted tempo settings. The new UI delegates to those actions. Old stored results retain metadata recovery and optional sourceText support.

## Validation

- Clean npm ci, npm run verify (87 test files plus syntax checks), explicit npm run build and git diff --check passed.
- Real IAB static-production checks: both samples, MusicXML half-speed/reload/normal roundtrip, ChordTube duration roundtrip, tab switching, light/dark themes, 390px viewport without horizontal overflow, Formatter handoff, manual output retained through preview transposition, history save/select/restore, grouped update history and ChordTube-first menu.
- No application console errors in the exercised flows. Static API availability is explicitly checked and disabled controls communicate missing server connection.

## Deployment limitation

GitHub Pages serves static assets only. URL fetch and HTML parsing require an API and are disabled when that API is unavailable. JSON input, samples and MusicXML conversion work without that server. The local Vite API is restricted to localhost and is not deployed as a public backend by this release.

Actual HTML file-picker completion, OS drag and drop, physical touch devices, Firefox, manual-edit confirmation cancellation and clipboard byte-for-byte readback remain manual checks. The browser clipboard API returned an empty string despite the page reporting copy success, so clipboard correctness is not claimed.

Earlier PROJECT-022 documents record historical implementation snapshots; this document describes the public-main integration.

## Follow-up: static HTML input

Saved HTML is now parsed in the browser with the same validated, non-executing parser as the local server. HTML paste and file/drop input no longer require an API; URL retrieval still does. When retrieval is unavailable, the URL field, disabled fetch button and reconnect controls are hidden, and the expanded HTML input provides a usable alternative.

Validation: 88 tests and syntax checks plus production build passed. A static IAB page converted a synthetic saved HTML document through the visible paste controls and retained the previous result after malformed HTML input. Both themes, a 390px viewport without horizontal overflow and the MusicXML sample were checked. Actual HTML file chooser completion remains unconfirmed because the browser automation tool stalled; no application error was reproduced.
