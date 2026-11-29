# Architecture optimization pool

| Item | Evidence at the start | Direction | Status |
| --- | --- | --- | --- |
| Shared engineering floor | CI lists separate test commands. Local strict TypeScript is the only default check. | Share one verification command across hooks and CI. Consolidate JavaScript tests in Vitest. | Completed |
| Build dependency audit | The baseline dependency audit reports high-severity findings in Vite and source-map-js. | Update within the existing major lines and repeat the public build guard. | Completed |
| Navigation application | The page resolves a hash already checked by the route resolver. Course defaults and picker filters have multiple owners. | Resolve each route once. Keep validated route state and picker filter policy in navigation. | Completed |
| Catalogue and UI ownership | Region and system types duplicate existing declarations. Public controls import a generic link button from course UI. | Derive catalogue types from their owners and let both panels import the common control. | Completed |
| Study filter values | Course and hash validation list sides and layers independently. The controls repeat the option values. | Derive the types, validation, and controls from one owned vocabulary. | Completed |
| Course source links | UI, runtime, and source checker write parts of the same route grammar. | Share one route codec. Retain accepted encodings and PDF fragment handling. | Completed |
| Course membership | Selection and region validation each derive ordered mesh unions. | Reuse one union operation. Preserve diagnostics, source order, and distinct membership checks. | Completed |
| Catalogue hashing | Several Node consumers write the Git blob header and hash independently. | Share the Node implementation. Keep browser and Python native. Verify with Git. | Completed |
| Client load state | Catalogue text and parsed atlas are separate React state. Course status and payload are separate state. | Publish one value per load. Key the private result to the exact catalogue. | Completed |
| Visibility and geometry | The UI counter, scene projection, and renderer use different scopes. Projection remaps chunk indexes and packs requested IDs into a memo key. | Pin visibility behavior in tests. Review the renderer input before changing projection or counts. | Completed |
| Export staging | Remote export stages a modified course, builds, then restores the original input digest and note provenance. | Pass verified bindings into export projection. Compare exact snapshots and receipts before changing staging. | Completed |
| Geometry gzip intermediate | Partitioning regenerates compressed chunks. The input catalogue hash covers the intermediate catalogue. | Preserve provenance until a new offline derivation is agreed. | Pending Confirmation |
| Historical browser checkers | Legacy and memory checkers preserve earlier assertions and native evidence. | Keep registered commands and use the region-first driver for current acceptance. | Pending Confirmation |
| WebMCP search | The adapter uses literal names. The interactive picker uses ranked, normalized search. | Preserve both public semantics until a shared search contract is approved. | Pending Confirmation |
| External runtime and native compatibility | Local fixtures exercise the consumer. The live course bundle and exact source destinations use external assets. | Preserve the contract. Run a paired live check only in an authorized integration task. | Deferred |
