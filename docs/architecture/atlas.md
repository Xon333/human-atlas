# Human Atlas architecture

Human Atlas opens a region chooser before it loads 3D. A public region shows the complete source meshes that intersect that assembly. Full Body Explorer loads the entire model when requested. A private course can open an authored view, highlight a taught target, or show neutral context for an unmapped objective.

## Dependencies

```mermaid
flowchart TD
  Web["Vite entry"] --> Page["React page and navigation"]
  Page --> Catalogue["BodyParts3D catalogue"]
  Page --> CourseClient["Private course client"]
  Page --> Route["Hash link resolver"]
  Page --> UI["Region, Explorer, and course controls"]
  Page --> Scene["Lazy scene and geometry projection"]
  Route --> Catalogue
  Route --> Region["Region membership, side, layer, and camera rules"]
  Route --> Contract["Course snapshot validation"]
  Region --> Catalogue
  CourseClient --> Contract
  CourseClient --> Runtime["Private runtime over HTTP"]
  Runtime --> Contract
  UI --> SourceLinks["Course source URLs"]
  Runtime --> SourceLinks
  Runtime --> Sources["Registered source files"]
  Runtime --> Public["Built public assets"]
  Producer["SpaceO course producer"] --> Runtime
  Scene --> Renderer["Three.js renderer, picking, and frame scheduling"]
  Renderer --> Chunks["Content-addressed geometry chunks"]
  Partition["Offline geometry partitioner"] --> Catalogue
  Partition --> Chunks
  Build["Vite build and public asset guard"] --> Public
```

## Module decisions and state

| Module | Decision and state owner |
| --- | --- |
| [Catalogue types](../../app/anatomy.ts) and [public regions](../../app/atlas-regions.ts) | The public catalogue owns mesh and concept identities, geometry spans, and generated membership. Region definitions own presentation order and source anchors. |
| [Study regions](../../app/study-region.ts) and [camera views](../../app/camera-views.ts) | The domain rules define side, layer, source-side exceptions, and camera labels. The camera position remains in the renderer. |
| [Course contract](../../app/course.ts) | The decoder checks a generated v1 snapshot against the exact catalogue. It preserves authored targets, surrounding regions, source evidence, and unmapped objectives. |
| [Catalogue client](../../app/catalogue-client.ts) and [course client](../../app/course-client.ts) | The catalogue owns parsed records and their exact response bytes. The course client binds an outcome to that catalogue and verifies bytes with Web Crypto where available. |
| [Course source links](../../app/course-sources.ts) | Exact note returns, browser source URLs, and normalized private source keys. |
| [Navigation](../../app/course-navigation.ts) and [page](../../app/page.tsx) | The hash records shareable navigation state. The resolver determines valid requests and scopes. The page owns history updates, panel state, and session preferences. |
| [UI components](../../components/ui) and [study panels](../../app/course-ui.tsx) | Base UI wrappers own shared primitives. Public and course panels own their display order, labels, and teaching disclosures. |
| [Scene state](../../app/scene-state.ts) | Shared renderer inputs and display preferences. One policy supplies focus, visibility, and highlighting. The page owns updates and the renderer owns resources. |
| [Scene projection](../../app/scene-scope.ts) and [renderer](../../app/scene-renderer.tsx) | Projection groups renderer indices by original chunk and keeps the exact mesh descriptors. One renderer lifetime owns its controls, GPU resources, requests, picking, and cleanup. |
| [Download](../../app/model-download.ts), [geometry](../../app/model-geometry.ts), and [frame scheduling](../../app/scene-frame.ts) | These modules own bounded load concurrency, shared render and picker buffers, and visible frame timing. |
| [Private runtime](../../server/private-runtime.mjs) | The HTTP adapter owns runtime configuration, snapshot refresh, source allowlisting, range delivery, and error reporting. Network access depends on the private service or reverse proxy. |
| [Build guard](../../scripts/private-build-guard.mjs) | The guard owns the reviewed public file policy and client import boundary. The runtime reuses the public output allowlist. |
| [Partitioner](../../scripts/partition-anatomy.mjs) and [course export](../../scripts/export-course.py) | Offline tools own deterministic geometry partitioning and validated course export. SpaceO owns course authoring and source provenance. |
| [WebMCP adapter](../../app/agent-tools.ts) | Optional tools expose catalogue search and selection when the browser supports them. |

## Essential complexity

- A mesh is a `Part` with a stable source ID and geometry descriptor. A `Concept` orders its member mesh IDs. Material systems and anatomical classes serve different purposes.
- A public region refers to catalogue members. A course selection has authored targets and may provide a wider study region. An unmapped objective can reference a context selection.
- Shareable state enters as a scene link. The resolver validates the link before the page can load geometry. The resolved render scope and highlighted targets serve separate purposes.
- The catalogue remains the source for link and snapshot validation. A scene projection uses the original geometry offsets and chunk URLs.
- The private consumer and Python producer each validate data at their process boundary. Browser and Node hash the same Git blob bytes using their native crypto APIs.

## Compatibility boundaries

- Preserve the exact [catalogue and geometry checks](../REGIONAL-ATLAS.md), source mesh IDs, and [BodyParts3D attribution](../../public/ATTRIBUTION.md).
- Preserve [v1 course snapshots, source URLs, and scene links](../course-runtime.md). Plain LAN HTTP keeps the existing server-side catalogue check.
- The opening region chooser works without course data, WebMCP, or WebGL. The public build guard checks inputs, imports, and output.


## Architecture checks

- Type-aware lint rejects import cycles. Compiler types keep catalogue records separate from the scene and course load state.
- Contract tests cover exact catalogue and geometry bytes, ordered mesh membership, route compatibility, and source containment.
- The pre-commit hook and CI use the same verification command. The public build guard checks client imports and copied assets.
- The optimization pool tracks work that needs a decision. [Optimization pool](optimization-pool.md)

## Architecture contracts

- The course producer and consumer own different parts of the export contract. [Course boundaries](course-boundaries.md)
- Local checks, hooks, and CI share a verification baseline. [Engineering floor](engineering-floor.md)
- Scene links preserve region, view, and selection state. [Scene links](scene-links.md)
