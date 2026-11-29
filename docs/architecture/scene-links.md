# Architecture decision record — Resolved scene links

**Status** Accepted.

Use the navigation module to validate a link and resolve it once. The page applies the resolved scope and target. It keeps ownership of history, panels, view state, and renderer resets. Bare course links select the first authored view through the same resolver used by UI navigation.

The resolver gives unmapped objectives an empty render scope and keeps optional context separate. This makes the limited scope explicit before the page can load geometry. The hash and its accepted fields stay compatible with existing public, course, and Explorer links.

Both public and course pickers use the same side and layer adjustment rule. Public and authored scopes keep their own membership rules and defaults. An explicit hash still rejects an incompatible filter.
