# Architecture decision record — Shared verification command

**Status** Accepted.

TypeScript already checks the browser and build configuration in strict mode. Use type-aware Oxlint for the TypeScript and JavaScript sources, Oxfmt for maintained source and tooling files, and Vitest for JavaScript behavior tests. Preserve the focused npm commands and the standalone validators used by paired course checks.

Use `npm run verify` for the Lefthook pre-commit check, T3 check action, and pull request workflow. CI also runs Python export tests, the existing catalogue and interaction validators, and the public build. This preserves the toolchain and its public asset check.

Shell hooks share one Git command policy. They block recognizable attempts to skip commit hooks. Configure and trust these hooks in the agent harness in use. CI enforces the shared checks for every pull request.
