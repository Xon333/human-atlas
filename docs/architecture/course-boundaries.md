# Architecture decision record — Course bytes and source identity

**Status** Accepted.

Verify a generated course snapshot against the exact catalogue bytes. Node uses one Git blob hash implementation. The browser checks the fetched bytes with Web Crypto when available. On LAN HTTP, the browser checks the runtime envelope and catalogue membership.

Use one browser and runtime format for registered source links. The runtime resolves both historic URI encodings to the same allowlist key. It resolves each source inside the configured root. PDF page fragments stay in the browser.

Use one course payload projection for the fixture and canonical export paths. The canonical producer verifies the authored bytes and note destination before publication. It preserves the legacy note path and heading and writes only served assets with their receipts.
