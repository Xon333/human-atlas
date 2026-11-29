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
- Shell handler checks use the harness event shape. A live Codex session needs to trust the new project hook before it can enforce the denial.

## Navigation batch

- The page uses one resolved route for hash changes. The resolver owns the first authored view and the empty scope for unmapped objectives.
- Public and course picks share filter adjustment. Explicit links keep their original validation rules.
- The independent review compared 2,448 cases with the previous resolver and picker. The final batch passed 144 Vitest tests and 77 course checks.

## Active

- Consolidate course source routes, then remove duplicate catalogue, scene, and UI representations.
