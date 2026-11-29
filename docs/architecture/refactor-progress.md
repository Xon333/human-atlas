# Cartesian refactor progress

The pass starts from the public atlas, private course consumer, and deployment boundaries in the [architecture map](atlas.md). The [optimization pool](optimization-pool.md) records remaining work and decisions.

## Completed

- Audited browser navigation, the geometry lifecycle, public output, private source serving, and the export pipeline with independent read-only reviews.
- Recorded the baseline on `origin/main`. Strict TypeScript passed. All 113 JavaScript behavior tests, 77 course validation checks, and 29 exporter tests passed.
- Checked 2,234 mesh identities, 3,432 concept mappings, 2,288,268 triangles, and every binary buffer. Interaction validation passed.

- Added one verification command for Lefthook, CI, and T3. The checked floor passed 143 Vitest tests, 77 course checks, the 29 exporter tests, and the public build.

## Floor proof

- Installed the Lefthook pre-commit hook in an isolated proof repository. A normal Git commit returned exit 1 after TypeScript reported `floor-proof.ts(1,7): error TS2322: Type 'string' is not assignable to type 'number'.` Git created no commit. The probe was removed.
- Sent `git commit --no-verify` as a shell event to the configured agent handlers. Codex and Claude Code returned exit 2 with `Blocked hook bypass.` Cursor returned `permission: deny`. Pi returned `block: true`.
- Codex 0.172.0 ran the exact shipped hook in a disposable trusted project with a loopback model fixture. The shell tool returned `Command blocked by PreToolUse hook: Blocked hook bypass.` Git kept the same HEAD and the test file stayed staged.

## Navigation batch

- The page uses one resolved route for hash changes. The resolver owns the first authored view and the empty scope for unmapped objectives.
- Public and course picks share filter adjustment. Explicit links keep their original validation rules.
- The independent review compared 2,448 cases with the previous resolver and picker. The final batch passed 144 Vitest tests and 77 course checks.

## Course source route batch

- The course source module owns outbound URLs and incoming allowlist keys. UI, runtime, and the paired source checker use it.
- Independent review compared 462 request cases with the prior routing. The paired source checker passed with a synthetic bundle and no directory exposure.
- Shared verification passed 146 Vitest tests and 77 course checks.

## Catalogue and UI ownership batch

- Catalogue records own region and system types. One named-region lookup preserves definition labels and detached membership.
- Scene state and the shared link control moved out of catalogue and course UI ownership. Their callers import them directly.
- Oxlint rejected a TypeScript value import cycle through the application path alias with `import(no-cycle)`, exit 1.
- Independent review compared 1,790 region lookup and picker cases. Shared verification passed 147 Vitest tests and 77 course checks.

## Course validation batch

- One ordered mesh union serves taught membership and regional context. Each claim keeps its own validation message and boundary.
- The runtime and Node checkers use one Git blob hash. The test compares it to `git hash-object`.
- Independent review matched 684 cases with the previous validator. Both standalone consumer checks passed with a synthetic bundle. Shared verification passed 149 Vitest tests and 77 course checks.

## Browser load state batch

- A loaded catalogue holds parsed records and their exact response bytes. Each private course result is bound to that catalogue.
- Tests cover secure-context byte verification, LAN membership validation, static fallbacks, malformed assets, and cancellation. Shared verification passed 154 Vitest tests and 77 course checks.

## Private exporter batch

- Both exporter entry points use one payload projection. Bundle staging keeps the authored overlay and canonical note bodies out of the filesystem.
- The producer retains the original input digest, legacy note route, canonical return, and atomic publication. Synthetic comparisons matched both JSON receipts and served asset bytes.
- The exporter suite passed 32 tests, including missing, fenced, and duplicate canonical heading refusal.

## Scene projection batch

- Projection groups original meshes by source chunk. The loader uses those groups without copying mesh descriptors or changing chunk indexes.
- The page count, layout, camera fit, and renderer share visibility. Neutral context still suppresses target highlights.
- Independent review matched 2,266 geometry plans and 384 focus, visibility, and highlight states. Shared verification passed 155 Vitest tests and 77 course checks.
- Explorer previously scanned 2,234 parts for each of 250 chunks. The new plan groups all parts once, and loading visits each part once.

## Build dependency batch

- Updated Vite within major version 8 and source-map-js within version 1.2. The package audit returned `found 0 vulnerabilities`.
- A clean install on Node 22.13.0 passed 155 Vitest tests, 77 course checks, 32 exporter tests, the catalogue and interaction checks, and the public build.
- The public build copied the exact tracked catalogue blob. The build reported a scene chunk above 500 kB.

## Study filter batch

- Study side and layer definitions now serve route validation, course validation, picker filters, and UI controls. Course evidence and laterality types are derived from their accepted values.
- Independent review matched 660 link cases and 180 course decoder cases. Shared verification passed 155 Vitest tests and 77 course checks.
- The final public build contains catalogue blob `0e22085db177ba8089d1a168135aea8524846152` and byte-matching attribution.

## Remaining decisions

See the [optimization pool](optimization-pool.md) for approval needed to change offline provenance, WebMCP search semantics, or historical browser commands. Real browser and native validation depends on a separate authorized check with its runtime and source inputs.
