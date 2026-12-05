# Lamina

A regional 3D human anatomy atlas built with React and Three.js. Lamina retains **2,234 individually selectable meshes**, **15 anatomical systems**, and **3,432 named concepts** from the BodyParts3D adult male reference model.

[Run locally](#run-locally) · [Explore](#explore) · [UNI study mode](#uni-study-mode) · [Validate](#validate) · [Deploy](#deploy)

Lamina starts in dark mode on a lightweight region chooser without initializing WebGL or downloading geometry. Open an anatomical region, follow a direct study link, or launch **Full Body Explorer** explicitly. The theme toggle remembers your light/dark preference on this device.

## Explore

- **Region-first loading:** Browse permanent regions, composite limb views, and joints; each region downloads only its referenced geometry partitions.
- **Structures & contextual selection:** Regional views open on the **Structures** list. Selecting a structure tints its surface in **Azure** (switchable to **Carmine** or **Amber** in Display settings) while keeping surrounding anatomy visible.
- **Fast filtering & isolation:** Toggle **L / R** body sides, switch anatomical **Layers**, orbit/zoom, or explicitly **Isolate** any structure.
- **Structure study cards:** Inspect catalogue identifiers, atlas regions and groups, **OpenStax Anatomy and Physiology 2e** reference links where available, and model sources. Use **Copy link** to share the exact view or **Save** to build a local study set.
- **Atlas-wide search & Full Body Explorer:** Search anatomical names and catalogue IDs across the atlas, or open **Full Body Explorer** for full-body system controls and exploded views.

## UNI study mode

An optional private runtime connects Lamina to SpaceO's validated anatomy course overlay. Direct study links resolve the requested region before starting 3D. Selecting a name or mesh highlights it within the surrounding anatomy and opens its study card; the **Structures** tab returns to the regional list. Side and layer controls refine the assembly while isolation remains explicit, and each authored selection preserves its terminology and source links.

The regional list preserves authored Slovenian, Latin, and English terms in learning order, followed by additional source-named meshes for spatial context. Context meshes do not acquire teaching labels, evidence, or exam requirements. A region's navigation label can describe the whole anatomical area while the original teaching-selection label and sources remain available in its disclosure. Existing taught-structure links also recover their authored region.

Objectives without verified model geometry are identified in their original sources. Their optional context view shows surrounding anatomy in its normal material, with **no target highlight**. Course data stays in SpaceO or ignored local runtime inputs and is never included in the public static build.

The proposed [UNI anatomy roadmap](docs/uni-anatomy-roadmap.md) starts with one muscle's attachments and an original elbow-flexion study.

See [runtime configuration and scene links](docs/course-runtime.md), [regional geometry](docs/REGIONAL-ATLAS.md), and [integration and native state](docs/NATIVE.md). The authorized regional cutover is complete; [the deployment record](docs/REGIONAL-DEPLOYMENT.md) identifies the serving application and recovery path. Merging to this repository does not deploy a build or synchronize the Mac vault.

## Run locally

Requires Node.js 22.13 or newer (Node 22.13+, Node 24, or Node 26+ for development checks). No API keys or accounts are needed.

```sh
npm ci
npm run dev
```

Open `http://localhost:3016`. To build the static site into `dist/`, run `npm run build`.

## Validate

Run `npm run verify` before committing. It runs strict TypeScript, type-aware Oxlint, Oxfmt, Vitest, and the standalone course validator. Use `npm run format` to format and the focused `test:*` scripts to check individual areas.

In a standalone checkout, run `npm run hooks:install` after `npm ci` to install the Lefthook pre-commit hook. Linked worktrees share Git hooks; if the main checkout has no hook installed, use `CI=1 npm ci` in the worktree and run `npm run verify` before each commit. GitHub Actions runs the same verification plus offline catalogue, interaction, exporter, and public build checks.

The repository ships a hook-bypass guard for Codex, Claude Code, Cursor, and Pi. Review and trust project hooks in your harness before use. See the [verification decision](docs/architecture/engineering-floor.md).

Source checks cover exact geometry and bounded raycasts across shared buffers, GPU-frame fallback and cleanup, visible animation timing, nonoverlapping exploded layouts, search and inspection contracts, and tap-versus-drag handling. Run checks affected by your change and reuse the [recorded native acceptance](docs/NATIVE.md).

Course checks cover catalogue-byte identity, authored versus regional mesh membership, multilingual and source contracts, unmapped-objective separation, side/layer links and legacy routes, private runtime boundaries, and accidental inclusion of local course files in public builds. Repeatable source tests use public synthetic fixtures and the public anatomy catalogue.

`npm run test:browser` runs the [region-first browser checker](scripts/validate-region-first-browser.mjs) against an externally installed Playwright/Chromium without adding a package dependency. Set `PLAYWRIGHT_MODULE` and `CHROMIUM_EXECUTABLE` when needed. `ATLAS_TEST_URL` targets a running instance; otherwise the checker serves `dist/` through the private runtime on an ephemeral loopback port with Chromium sandboxing enabled. Reports and screenshots stay under ignored `.private-course/region-first-browser/` (or `ATLAS_TEST_OUTPUT`).

The single pass verifies a cold chooser with no canvas or geometry; Hand and side navigation; contextual scaphoid highlighting; explicit isolate/restore and rotation; Foot navigation and GL buffer disposal/context loss; explicit Full Body Explorer with 2,234 meshes; return-home disposal; and a 390 × 844 layout with no horizontal overflow. It also checks the right brachialis through its label, list row, keyboard, and canvas; captures its study card in dark and light themes at 1440 × 1000 and 390 × 844; and verifies study-set recall, copied links, source credits, and Full Explorer search. When `/api/course` supplies a course, it additionally verifies direct assembly routes before renderer initialization, exact scope-referenced chunk requests, and source hrefs. `ATLAS_TEST_REQUIRE_COURSE=1` requires a private course runtime, and `ATLAS_TEST_SOURCE_HEAD=1` adds HTTP source checks without opening native note links. Parents can import `checkRegionFirst({page, base, output, sourceHead, requireCourse})` to reuse an existing page.

`npm run test:browser:legacy` preserves the [historical browser driver](scripts/validate-browser.mjs) for reference; it is not the default acceptance pass.

## Anatomy data & sources

Lamina uses **BodyParts3D 4.0**, an adult male reference anatomy licensed under **CC BY 4.0**, and links structure study cards to **OpenStax Anatomy and Physiology 2e** (**CC BY-NC-SA 4.0** online edition). BodyParts3D does not represent every human structure or anatomical variation; individual source meshes are distinct from named concepts, which may group multiple meshes.

The accepted simplified geometry contains **2,288,268 triangles**; the regional partitions preserve its exact vertex, normal, and index bytes. The full catalogue downloads approximately 34 MB of compressed geometry, while regional views load only their referenced partitions. Full credits, source links, and adaptation details are in [ATTRIBUTION.md](public/ATTRIBUTION.md).

Lamina is an educational explorer, not a diagnostic or surgical tool.

## How it works

Content-hashed regional/side files store each original mesh once. Composite views reuse them so crossing structures stay whole. Catalogue regions combine incomplete source groups with documented spatial rules. The scene merges only requested parts into batches; rendering and picking share position, packed-normal, and index buffers. Per-structure GPU textures control translation, visibility, and selection, while wholly hidden batches skip drawing.

Rendering wakes for scene changes, input, model arrival, or resize and stops once settled or hidden. A nonblocking WebGL2 fence keeps at most one anatomy frame in flight, coalescing later updates to the newest state. Animation tracks elapsed visible time so slow GPUs do not accumulate stale frames, and hidden time does not advance it. Cleanup cancels pending work and releases GPU resources.

Optional WebMCP tools expose anatomy search and inspection in compatible browsers; the visible interface works without them.

## Rebuilding geometry

The repository includes browser-ready regional geometry. Rebuilding from upstream is optional: obtain the official BodyParts3D OBJ archive and English metadata tables, prepare the joined concepts and display-system mappings, then run:

1. `python3 scripts/convert-anatomy.py OBJ_DIRECTORY CONCEPT_MAP SYSTEM_MAP`
2. `node scripts/optimize-anatomy.mjs`
3. `node scripts/compress-models.mjs`
4. `node --experimental-strip-types scripts/partition-anatomy.mjs`

Upstream simplification uses a 0.2% relative error limit per structure; partitioning performs no further simplification. Catalogue byte changes require a coordinated SpaceO pin update.

## Deploy

Lamina builds to a fully static Vite bundle in `dist/` (about 92 MiB total, including about 32 MiB of precompressed `.bin.gz` geometry; largest single file 3.8 MiB) using hash routes (`#region=...`), so no server-side SPA rewrite is required:

- **Static hosts at `/` (recommended, e.g. Cloudflare Pages):** Run `npm run build` and publish `dist/`.
- **Subpath hosts (e.g. GitHub Pages project site):** Set Vite's `base` option (e.g. `base: '/lamina/'` or `'./'`) and prefix root-relative asset URLs with `import.meta.env.BASE_URL`, or attach a custom domain serving at `/`.

## License

Original application code is released under the [MIT License](LICENSE). **The BodyParts3D anatomy data is licensed under CC BY 4.0** — preserve the attribution in [ATTRIBUTION.md](public/ATTRIBUTION.md) when redistributing it. Third-party dependencies and linked OpenStax reference materials retain their respective licenses.

Issues and pull requests are welcome. Include reproduction steps and browser/device details for interaction problems.
