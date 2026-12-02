import {useEffect, useMemo, useRef} from 'react';
import * as T from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {mergePickerGeometries} from './model-geometry';
import {GpuFrameGate, VisibleFrameClock, updateVisibleControls} from './scene-frame';
import {createExplosionLayout} from './explosion-layout';
import {decodeModelResponse, loadModelChunks} from './model-download';
import {createElbowLabels} from './elbow-labels';
import {PointerTap} from './pointer-tap';
import {CAMERA_VIEWS, type View} from './camera-views';
import {SYSTEMS, type SystemId} from './anatomy';
import type {SceneGeometry} from './scene-scope';
import {HIGHLIGHTS, sceneVisibility, type SceneState} from './scene-state';
let nextOwner = 0;
interface Props {
  geometry: SceneGeometry;
  state: SceneState;
  onSelect: (id: string) => void;
  onProgress: (n: number) => void;
  onError: (s: string) => void;
}
export default function SceneRenderer({geometry, state, onSelect, onProgress, onError}: Props) {
  const visibility = useMemo(() => sceneVisibility(state), [state]);
  const host = useRef<HTMLDivElement>(null),
    latest = useRef({state, visibility}),
    select = useRef(onSelect),
    progress = useRef(onProgress),
    error = useRef(onError),
    invalidate = useRef<() => void>(() => {}),
    resetHover = useRef<() => void>(() => {});
  latest.current = {state, visibility};
  select.current = onSelect;
  progress.current = onProgress;
  error.current = onError;
  useEffect(() => {
    const {parts, chunks} = geometry;
    const el = host.current!;
    el.dataset.sceneOwner = String(++nextOwner);
    el.dataset.loadState = 'loading';
    el.dataset.geometryParts = String(parts.length);
    el.dataset.geometryChunks = String(chunks.length);
    el.dataset.loadedChunks = '0';
    el.dataset.pickerOwners = '0';
    el.dataset.renderBatches = '0';
    el.dataset.highlightedParts = '0';
    el.dataset.visibleParts = '0';
    el.dataset.autoRotate = 'false';
    let disposed = false,
      frame = 0,
      dirty = true,
      ready = false,
      lastView = '',
      lastReset = -1,
      lastIsolate = '',
      layoutKey = '',
      amount = 0;
    let inViewport = true,
      contextUnavailable = false,
      inFrame = false;
    const frameClock = new VisibleFrameClock();
    // Keep chunk arrival CPU-only: drawing every partial assembly multiplies loading work.
    const canRender = () =>
      ready &&
      !disposed &&
      !contextUnavailable &&
      !document.hidden &&
      inViewport &&
      el.clientWidth > 0 &&
      el.clientHeight > 0;
    // One pending frame at most. Camera damping and explicit animation keep it alive;
    // a settled or hidden viewer has no frame callback or polling timer.
    const requestFrame = () => {
      if (!frame && !inFrame && canRender()) frame = requestAnimationFrame(animate);
    };
    const requestRender = () => {
      dirty = true;
      requestFrame();
    };
    const suspend = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      frameClock.reset();
    };
    const visibilityChanged = () => {
      if (canRender()) {
        frameClock.reset();
        requestRender();
      } else {
        clearHover();
        suspend();
      }
    };
    let lastState: SceneState | null = null;
    const abort = new AbortController();
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({antialias: true, alpha: false});
    } catch {
      el.dataset.loadState = 'error';
      error.current(
        'This browser could not start the 3D viewer. Please try a browser with WebGL enabled.',
      );
      return;
    }
    const gpu = new GpuFrameGate(renderer.getContext());
    renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 768 ? 1.5 : 2));
    renderer.setClearColor('#080c13');
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    el.appendChild(renderer.domElement);
    renderer.domElement.setAttribute(
      'aria-label',
      'Interactive human anatomy. Drag to orbit, pinch or scroll to zoom, and tap a structure to inspect it.',
    );
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(34, 1, 0.005, 100),
      controls = new OrbitControls(camera, renderer.domElement);
    camera.position.set(1.4, 1.05, 3.6);
    controls.target.set(0, 0.85, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.085;
    controls.minDistance = 0.07;
    controls.maxDistance = 40;
    controls.minPolarAngle = 0.00001;
    controls.maxPolarAngle = Math.PI - 0.00001;
    const pmrem = new T.PMREMGenerator(renderer),
      room = new RoomEnvironment(),
      env = pmrem.fromScene(room, 0.04);
    scene.environment = env.texture;
    room.dispose();
    pmrem.dispose();
    scene.add(new T.HemisphereLight(0xffffff, 0xb5c6dc, 0.65));
    const key = new T.DirectionalLight(0xfffaf4, 1.7);
    key.position.set(-2, 4, 3);
    scene.add(key);
    const rim = new T.DirectionalLight(0xe9f0ff, 1.0);
    rim.position.set(2, 2, -3);
    scene.add(rim);
    const ground = new T.Mesh(
      new T.CircleGeometry(30, 96),
      new T.MeshStandardMaterial({color: 0x111518, roughness: 1}),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.019;
    scene.add(ground);
    const platform = new T.Mesh(
      new T.CylinderGeometry(0.68, 0.7, 0.028, 100),
      new T.MeshStandardMaterial({color: 0x242b30, metalness: 0.12, roughness: 0.67}),
    );
    platform.position.y = -0.016;
    scene.add(platform);
    const ring = new T.Mesh(
      new T.RingGeometry(0.63, 0.632, 128),
      new T.MeshBasicMaterial({
        color: 0x93a0a8,
        transparent: true,
        opacity: 0.4,
        side: T.DoubleSide,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.001;
    scene.add(ring);
    const innerRing = new T.Mesh(
      new T.RingGeometry(0.55, 0.551, 128),
      new T.MeshBasicMaterial({
        color: 0x697780,
        transparent: true,
        opacity: 0.26,
        side: T.DoubleSide,
      }),
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.001;
    scene.add(innerRing);
    const width = T.MathUtils.ceilPowerOfTwo(parts.length);
    let data = new Float32Array(width * 4),
      selectedData = new Uint8Array(width * 4),
      markerPositions = new Float32Array(parts.length * 3);
    const partTexture = new T.DataTexture(data, width, 1, T.RGBAFormat, T.FloatType);
    partTexture.needsUpdate = true;
    const selectionTexture = new T.DataTexture(selectedData, width, 1);
    selectionTexture.needsUpdate = true;
    const materials: T.Material[] = [],
      geometries: T.BufferGeometry[] = [],
      pickers: (T.Mesh | undefined)[] = [],
      centers = parts.map((p) =>
        new T.Vector3()
          .fromArray(p.bounds[0])
          .add(new T.Vector3().fromArray(p.bounds[1]))
          .multiplyScalar(0.5),
      );
    const pickMaterial = new T.MeshBasicMaterial({side: T.DoubleSide});
    materials.push(pickMaterial);
    const batches: {mesh: T.Mesh; indices: number[]}[] = [];
    const offsets: T.Vector3[] = [],
      bounds = parts.map(
        (p) =>
          new T.Box3(
            new T.Vector3().fromArray(p.bounds[0]),
            new T.Vector3().fromArray(p.bounds[1]),
          ),
      );
    let packingWidth = 1,
      packingHeight = 1;
    const markerGeometry = new T.BufferGeometry();
    markerGeometry.setAttribute('position', new T.BufferAttribute(markerPositions, 3));
    const markerMaterial = new T.PointsMaterial({
      color: 0xb1bcc4,
      size: 5,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.82,
      depthTest: false,
    });
    markerMaterial.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\nif (distance(gl_PointCoord, vec2(0.5)) > 0.5) discard;',
      );
    };
    const markers = new T.Points(markerGeometry, markerMaterial);
    markers.frustumCulled = false;
    markers.renderOrder = 10;
    markers.visible = false;
    scene.add(markers);
    const hover = document.createElement('div');
    hover.className = 'part-hover';
    hover.setAttribute('role', 'tooltip');
    hover.hidden = true;
    el.appendChild(hover);
    type Target = {
      index: number;
      x: number;
      y: number;
      left: number;
      right: number;
      top: number;
      bottom: number;
    };
    let targets: Target[] = [];
    const projected = new T.Vector3();
    const vertex = new T.Vector3();
    const findTarget = (x: number, y: number, radius: number) => {
      let best = -1,
        score = Infinity;
      for (const t of targets) {
        if (!pickable(t.index)) continue;
        const dx = Math.max(t.left - x, 0, x - t.right),
          dy = Math.max(t.top - y, 0, y - t.bottom),
          distance = Math.hypot(dx, dy);
        if (distance > radius) continue;
        const candidate = distance + Math.hypot(t.x - x, t.y - y) * 0.025;
        if (candidate < score) {
          score = candidate;
          best = t.index;
        }
      }
      return best;
    };
    const selectionActive = {value: 0},
      selectionAccent = {value: new T.Color(HIGHLIGHTS.cyan)},
      selectionDisplayAccent = {value: new T.Color(HIGHLIGHTS.cyan).convertLinearToSRGB()};
    const materialFor = (system: string) => {
      const m = new T.MeshStandardMaterial({
        color: SYSTEMS.find((s) => s.id === system)?.color ?? '#aebbb8',
        metalness: 0.02,
        roughness: 0.7,
        envMapIntensity: 0.55,
        side: T.DoubleSide,
        transparent: system === 'integumentary',
        opacity: system === 'integumentary' ? 0.1 : 1,
        depthWrite: system !== 'integumentary',
      });
      m.onBeforeCompile = (shader) => {
        shader.uniforms.partState = {value: partTexture};
        shader.uniforms.selectionState = {value: selectionTexture};
        shader.uniforms.stateWidth = {value: width};
        shader.uniforms.selectionActive = selectionActive;
        shader.uniforms.selectionAccent = selectionAccent;
        shader.uniforms.selectionDisplayAccent = selectionDisplayAccent;
        shader.vertexShader =
          'attribute float partIndex; uniform sampler2D partState; uniform sampler2D selectionState; uniform float stateWidth; varying float partVisible; varying float partSelected;\n' +
          shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvec2 stateUv = vec2((partIndex + 0.5) / stateWidth, 0.5); vec4 state = texture2D(partState, stateUv); transformed += state.xyz; partVisible = state.w; partSelected = texture2D(selectionState, stateUv).r;',
        );
        shader.fragmentShader =
          'uniform float selectionActive; uniform vec3 selectionAccent; uniform vec3 selectionDisplayAccent; varying float partVisible; varying float partSelected;\n' +
          shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\nif (partVisible < 0.5) discard;',
        );
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <color_fragment>',
          '#include <color_fragment>\nfloat contextLight = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));\nvec3 contextColor = vec3(0.10, 0.13, 0.16) + contextLight * vec3(0.26, 0.28, 0.30);\ndiffuseColor.rgb = mix(diffuseColor.rgb, contextColor, selectionActive * (1.0 - partSelected) * 0.88);\ndiffuseColor.rgb = mix(diffuseColor.rgb, selectionAccent, partSelected);\ndiffuseColor.a = mix(diffuseColor.a, 1.0, partSelected);',
        );
        // Apply the selected hue after tone mapping so white lights cannot bleach it.
        // Keep restrained surface shading and normal depth/occlusion, with no extra pass.
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <colorspace_fragment>',
          '#include <colorspace_fragment>\nfloat selectionShade = 0.72 + 0.28 * clamp(dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0);\ngl_FragColor.rgb = mix(gl_FragColor.rgb, selectionDisplayAccent * selectionShade, partSelected);',
        );
      };
      materials.push(m);
      return m;
    };
    const mats = new Map(SYSTEMS.map((s) => [s.id, materialFor(s.id)]));
    let loaded = 0;
    const loadChunk = async (ci: number) => {
      const {source: chunk, partIndices} = chunks[ci];
      const compressed = !!chunk.gzip && typeof DecompressionStream !== 'undefined';
      const response = await fetch(compressed ? chunk.gzip! : chunk.url, {signal: abort.signal});
      const buffer = await decodeModelResponse(response, chunk.bytes, compressed, abort.signal);
      if (disposed || contextUnavailable) return;
      const groups = new Map<SystemId, {geometries: T.BufferGeometry[]; indices: number[]}>();
      for (const i of partIndices) {
        const p = parts[i];
        const g = new T.BufferGeometry();
        geometries.push(g);
        g.setAttribute(
          'position',
          new T.BufferAttribute(new Float32Array(buffer, p.positions, p.vertexCount * 3), 3),
        );
        // GPU normalized signed-short normals keep the complete atlas compact in memory.
        g.setAttribute(
          'normal',
          new T.BufferAttribute(new Int16Array(buffer, p.normals, p.vertexCount * 3), 3, true),
        );
        g.setIndex(new T.BufferAttribute(new Uint32Array(buffer, p.indices, p.indexCount), 1));
        g.boundingBox = bounds[i].clone();
        g.computeBoundingSphere();
        const pick = new T.Mesh(g, pickMaterial);
        pick.matrixAutoUpdate = false;
        pickers[i] = pick;
        g.setAttribute(
          'partIndex',
          new T.BufferAttribute(new Float32Array(p.vertexCount).fill(i), 1),
        );
        const group = groups.get(p.system) ?? {geometries: [], indices: []};
        group.geometries.push(g);
        group.indices.push(i);
        groups.set(p.system, group);
      }
      for (const [system, group] of groups) {
        const merged = mergePickerGeometries(group.geometries);
        geometries.push(merged);
        const mesh = new T.Mesh(merged, mats.get(system));
        mesh.frustumCulled = false;
        mesh.visible = false;
        batches.push({mesh, indices: group.indices});
        scene.add(mesh);
      }
      lastState = null;
      loaded++;
      el.dataset.loadedChunks = String(loaded);
      el.dataset.pickerOwners = String(pickers.filter(Boolean).length);
      el.dataset.renderBatches = String(batches.length);
      progress.current(Math.round((loaded / chunks.length) * 100));
      requestRender();
    };

    const viewDirection = (view: View) =>
      new T.Vector3(...CAMERA_VIEWS[view].direction).normalize();
    const fit = (view: View, extent = 0) => {
      const mobile = el.clientWidth < 768,
        normalDistance = mobile
          ? Math.max(
              4.5,
              (1.8 * el.clientHeight) /
                Math.max(160, el.clientHeight - 350) /
                (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2))),
            )
          : 4;
      const reservedHeight = mobile ? 350 : 270;
      const availableAspect = Math.max(
        0.35,
        (el.clientWidth - (mobile ? 40 : 340)) / Math.max(160, el.clientHeight - reservedHeight),
      );
      const atlasDistance =
        (Math.max(packingHeight, packingWidth / availableAspect) /
          (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)))) *
        (el.clientHeight / Math.max(160, el.clientHeight - reservedHeight)) *
        1.08;
      const distance = T.MathUtils.lerp(normalDistance, Math.max(0.2, atlasDistance), extent);
      if (extent > 0.8) view = 'front';
      const direction = viewDirection(view);
      controls.target.set(
        extent > 0.1 && el.clientWidth > 767 ? -packingWidth * 0.12 : 0,
        extent > 0.1 || mobile ? 0.85 : 0.68,
        0,
      );
      camera.position.copy(controls.target).addScaledVector(direction, distance);
      controls.update();
      dirty = true;
    };
    // ResizeObserver can run after a frame has seen the new dimensions; invalidate the focused fit too.
    const resize = () => {
      if (!el.clientWidth || !el.clientHeight) {
        suspend();
        return;
      }
      layoutKey = '';
      invalidateProjection();
      lastState = null;
      lastIsolate = 'resize';
      renderer.setPixelRatio(
        Math.min(devicePixelRatio, el.clientWidth < 768 || el.clientHeight < 600 ? 1.5 : 2),
      );
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
      fit(latest.current.state.view, amount);
      requestRender();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    const intersection = new IntersectionObserver((entries) => {
      inViewport = entries.some((entry) => entry.isIntersecting);
      visibilityChanged();
    });
    intersection.observe(el);
    document.addEventListener('visibilitychange', visibilityChanged);
    const raycaster = new T.Raycaster(),
      pointer = new T.Vector2(),
      tap = new PointerTap(),
      worldBox = new T.Box3(),
      hitPoint = new T.Vector3();
    let hoverPoint: {clientX: number; clientY: number} | null = null,
      hoverDirty = false,
      labelsDirty = false,
      hasSolid = false;
    const anchors = new Map<number, {x: number; y: number} | null>();
    let labels: ReturnType<typeof createElbowLabels> | undefined;
    let labelConcepts: SceneState['labelConcepts'];
    const clearHover = () => {
      hoverPoint = null;
      hoverDirty = false;
      hover.hidden = true;
      renderer.domElement.style.cursor = 'grab';
    };
    const invalidateProjection = () => {
      anchors.clear();
      labelsDirty = true;
      hoverDirty = !!hoverPoint;
    };
    const cameraChanged = () => {
      invalidateProjection();
      requestRender();
    };
    controls.addEventListener('start', clearHover);
    controls.addEventListener('change', cameraChanged);
    const pickable = (i: number) =>
      data[i * 4 + 3] > 0.5 &&
      latest.current.visibility.includes(parts[i]) &&
      !(hasSolid && parts[i].system === 'integumentary');
    const pickMesh = (x: number, y: number) => {
      pointer.set((x / el.clientWidth) * 2 - 1, 1 - (y / el.clientHeight) * 2);
      raycaster.setFromCamera(pointer, camera);
      let nearest = Infinity,
        found = -1;
      pickers.forEach((mesh, i) => {
        if (!mesh || !pickable(i)) return;
        worldBox.copy(bounds[i]).translate(mesh.position);
        if (!raycaster.ray.intersectBox(worldBox, hitPoint)) return;
        const hits = raycaster.intersectObject(mesh, false);
        if (hits[0] && hits[0].distance < nearest) {
          nearest = hits[0].distance;
          found = i;
        }
      });
      return found;
    };
    // A name can point only to a screen position whose frontmost mesh owns that name.
    // Try the centre first, then a bounded sample of its actual surface for curved or partly covered parts.
    const labelAnchor = (i: number) => {
      if (anchors.has(i)) return anchors.get(i) ?? null;
      const mesh = pickers[i];
      let anchor = null;
      if (mesh && pickable(i)) {
        const vertices = mesh.geometry.getAttribute('position');
        const indices = mesh.geometry.getIndex()!;
        const {start, count} = mesh.geometry.drawRange;
        for (let sample = 0; sample <= 16; sample++) {
          if (!sample) projected.copy(centers[i]);
          else {
            // Picker attributes span a merged batch. Only these indexed triangles belong to this mesh.
            const face = start + 3 * Math.floor(((sample - 0.5) / 16) * (count / 3));
            projected.set(0, 0, 0);
            for (let k = face; k < face + 3; k++)
              projected.add(vertex.fromBufferAttribute(vertices, indices.getX(k)));
            projected.multiplyScalar(1 / 3);
          }
          projected.add(mesh.position).project(camera);
          if (Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1 || Math.abs(projected.z) > 1)
            continue;
          const x = Math.round(((projected.x + 1) * el.clientWidth) / 2);
          const y = Math.round(((1 - projected.y) * el.clientHeight) / 2);
          if (pickMesh(x, y) === i) {
            anchor = {x, y};
            break;
          }
        }
      }
      anchors.set(i, anchor);
      return anchor;
    };
    const pickTarget = (x: number, y: number, radius: number) => {
      const found = pickMesh(x, y);
      return found < 0 && amount > 0.45 ? findTarget(x, y, radius) : found;
    };
    const down = (e: PointerEvent) => {
      clearHover();
      tap.down(e.pointerId, e.clientX, e.clientY, e.pointerType === 'touch' ? 12 : 5);
    };
    const move = (e: PointerEvent) => {
      tap.move(e.pointerId, e.clientX, e.clientY);
      if (!ready || e.buttons || e.pointerType === 'touch' || (!labelConcepts && amount < 0.5)) {
        clearHover();
        return;
      }
      if (hoverPoint?.clientX === e.clientX && hoverPoint.clientY === e.clientY) return;
      hoverPoint = {clientX: e.clientX, clientY: e.clientY};
      hoverDirty = true;
      requestFrame();
    };
    const updateHover = () => {
      if (!hoverPoint || !hoverDirty) return;
      hoverDirty = false;
      const rect = el.getBoundingClientRect();
      const x = hoverPoint.clientX - rect.left,
        y = hoverPoint.clientY - rect.top;
      const index = labelConcepts
        ? pickTarget(x, y, 12)
        : amount > 0.45
          ? findTarget(x, y, 12)
          : -1;
      hover.hidden = index < 0;
      renderer.domElement.style.cursor = index < 0 ? 'grab' : 'pointer';
      if (index >= 0) {
        hover.textContent = parts[index].name;
        hover.style.left = `${Math.max(8, Math.min(x + 14, el.clientWidth - 180))}px`;
        hover.style.top = `${Math.max(8, Math.min(y + 18, el.clientHeight - 55))}px`;
      }
    };
    const cancel = (e: PointerEvent) => {
      tap.cancel(e.pointerId);
      clearHover();
    };
    const chooseMesh = (index: number) => {
      if (ready && index >= 0 && pickable(index)) {
        clearHover();
        select.current(parts[index].id);
      }
    };
    const up = (e: PointerEvent) => {
      if (!tap.up(e.pointerId, e.clientX, e.clientY) || !ready) return;
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left,
        y = e.clientY - rect.top;
      chooseMesh(pickTarget(x, y, e.pointerType === 'touch' ? 24 : 16));
    };
    renderer.domElement.addEventListener('pointerdown', down);
    renderer.domElement.addEventListener('pointermove', move);
    renderer.domElement.addEventListener('pointerup', up);
    renderer.domElement.addEventListener('pointercancel', cancel);
    renderer.domElement.addEventListener('pointerleave', clearHover);
    const requestLabels = () => {
      labelsDirty = true;
      requestFrame();
    };
    let lastExtent = -1;
    function animate(time: number) {
      frame = 0;
      if (!canRender()) {
        frameClock.reset();
        return;
      }
      // Check only for requested work. The final idle frame leaves no polling loop;
      // a later input reuses its completed fence before submitting the latest state.
      if (!gpu.ready()) {
        frame = requestAnimationFrame(animate);
        return;
      }
      inFrame = true;
      const dt = frameClock.tick(time);
      const {state: s, visibility} = latest.current;
      const {hasContext, focusIds, highlighted, includes} = visibility;
      if (s.labelConcepts !== labelConcepts) {
        labels?.dispose();
        labelConcepts = s.labelConcepts;
        labels = labelConcepts
          ? createElbowLabels(el, parts, labelConcepts, chooseMesh, requestLabels)
          : undefined;
        invalidateProjection();
      }
      const isolated = focusIds !== null;
      const changed =
        lastState?.highlight !== s.highlight ||
        lastState?.visible !== s.visible ||
        lastState?.selected !== s.selected ||
        lastState?.isolate !== s.isolate ||
        lastState?.context !== s.context ||
        lastState?.scope !== s.scope;
      const moving = Math.abs(amount - s.explode) > 0.0001;
      if (moving) {
        amount = T.MathUtils.damp(amount, s.explode, 8, dt);
        dirty = true;
      }
      if (changed || moving || lastExtent < 0) {
        const visibleParts = parts.filter(includes);
        const nextLayoutKey =
          visibleParts.map((p) => p.id).join(',') + ':' + camera.aspect.toFixed(3);
        if (nextLayoutKey !== layoutKey) {
          invalidateProjection();
          const layout = createExplosionLayout(visibleParts, camera.aspect);
          packingWidth = layout.width;
          packingHeight = layout.height;
          parts.forEach((p, i) => {
            const cell = layout.cells.get(p.id);
            offsets[i] = cell ? new T.Vector3(cell.x, cell.y + 0.85, 0) : centers[i].clone();
          });
          layoutKey = nextLayoutKey;
          if (amount > 0.05 && !isolated) fit(s.view, Math.max(0, (amount - 0.3) / 0.7));
        }

        let highlightedCount = 0,
          visibleCount = 0;
        parts.forEach((p, i) => {
          const c = centers[i],
            destination = offsets[i];
          let dx = 0,
            dy = 0,
            dz = 0;
          if (amount <= 0.45) {
            const t = amount / 0.45;
            const group = SYSTEMS.findIndex((sys) => sys.id === p.system);
            const angle = (group / SYSTEMS.length) * Math.PI * 2;
            dx = Math.sin(angle) * t * 0.48;
            dy = (c.y - 0.85) * t * 0.28;
            dz = Math.cos(angle) * t * 0.48;
          } else {
            const t = (amount - 0.45) / 0.55,
              group = SYSTEMS.findIndex((sys) => sys.id === p.system),
              angle = (group / SYSTEMS.length) * Math.PI * 2;
            dx = T.MathUtils.lerp(Math.sin(angle) * 0.48, destination.x - c.x, t);
            dy = T.MathUtils.lerp((c.y - 0.85) * 0.28, destination.y - c.y, t);
            dz = T.MathUtils.lerp(Math.cos(angle) * 0.48, -c.z, t);
          }
          const selected = highlighted.has(p.id);
          data.set([dx, dy, dz, includes(p) ? 1 : 0], i * 4);
          selectedData[i * 4] = selected ? 255 : 0;
          if (data[i * 4 + 3] > 0.5) {
            visibleCount++;
            if (selected) highlightedCount++;
          }
          markerPositions.set(
            data[i * 4 + 3] > 0.5 ? [c.x + dx, c.y + dy, c.z + dz] : [10000, 10000, 10000],
            i * 3,
          );
          const mesh = pickers[i];
          if (mesh) {
            mesh.position.set(dx, dy, dz);
            mesh.updateMatrix();
            mesh.updateMatrixWorld(true);
          }
        });
        // Keep the existing per-part shader mask for mixed batches. Entirely hidden
        // batches need no draw call, vertex work or fragment discard.
        batches.forEach(({mesh, indices}) => {
          mesh.visible = indices.some((i) => data[i * 4 + 3] > 0.5);
        });
        selectionAccent.value.set(HIGHLIGHTS[s.highlight ?? 'cyan']);
        selectionDisplayAccent.value.copy(selectionAccent.value).convertLinearToSRGB();
        selectionActive.value = highlightedCount ? 1 : 0;
        hasSolid = visibleParts.some((p) => p.system !== 'integumentary');
        if (moving) invalidateProjection();
        el.dataset.highlightedParts = String(highlightedCount);
        el.dataset.visibleParts = String(visibleCount);
        partTexture.needsUpdate = true;
        selectionTexture.needsUpdate = true;
        markerGeometry.attributes.position.needsUpdate = true;
        lastExtent = amount;
        dirty = true;
      }
      if (s.view !== lastView || s.reset !== lastReset) {
        fit(s.view, amount);
        lastView = s.view;
        lastReset = s.reset;
      }
      if (moving && !isolated)
        fit(amount > 0.5 ? 'front' : s.view, Math.max(0, (amount - 0.3) / 0.7));
      const isolateKey = focusIds
        ? (hasContext ? 'context:' : s.isolate ? 'selection:' : 'region:') +
          focusIds.join(',') +
          ':' +
          s.view +
          ':' +
          s.reset +
          ':' +
          s.inspectorOpen +
          ':' +
          el.clientWidth +
          ':' +
          el.clientHeight
        : '';
      if (isolateKey !== lastIsolate || (isolated && moving)) {
        // View offsets can change without moving the orbit camera.
        invalidateProjection();
        if (focusIds) {
          const box = new T.Box3();
          parts.forEach((p, i) => {
            if (includes(p))
              box.union(
                bounds[i]
                  .clone()
                  .translate(new T.Vector3(data[i * 4], data[i * 4 + 1], data[i * 4 + 2])),
              );
          });
          if (!box.isEmpty()) {
            const center = box.getCenter(new T.Vector3()),
              size = box.getSize(new T.Vector3());
            const w = el.clientWidth,
              h = el.clientHeight,
              mobile = w < 768,
              landscape = w > h && h <= 600;
            const compactStudy =
                (mobile || landscape) &&
                h <= 600 &&
                s.inspectorOpen &&
                !!el.closest('.course-mode'),
              gap = compactStudy ? 8 : 16;
            let left = 20,
              right = w - 20,
              top = mobile ? 175 : 110,
              bottom = h - 170;
            if (s.inspectorOpen) {
              if (landscape) {
                if (compactStudy) {
                  const sheet = document.querySelector('.course-detail')?.getBoundingClientRect(),
                    header = document.querySelector('.identity')?.getBoundingClientRect(),
                    dock = document.querySelector('.course-dock')?.getBoundingClientRect();
                  right = (sheet?.left ?? w - 327) - gap;
                  top = (header?.bottom ?? 92) + gap;
                  bottom = (dock?.top ?? h - 117) - gap;
                } else {
                  right = w - 335;
                  top = 100;
                  bottom = h - 125;
                }
              } else if (mobile) {
                const sheet = document.querySelector('.detail-sheet')?.getBoundingClientRect(),
                  header = document.querySelector('.identity')?.getBoundingClientRect(),
                  cameraBar = document.querySelector('.view-controls')?.getBoundingClientRect();
                top = (header?.bottom ?? 94) + gap;
                bottom = Math.min(sheet?.top ?? h * 0.58 - 139, cameraBar?.top ?? h) - gap;
              } else {
                right = w - 370;
                const coursePanel = document
                  .querySelector('.course-panel')
                  ?.getBoundingClientRect();
                left =
                  w > 1100 ? Math.max(285, coursePanel?.width ? coursePanel.right + 20 : 0) : 25;
              }
            }
            if (mobile || landscape) {
              const modes = document.querySelector('.mode-switch')?.getBoundingClientRect();
              if (modes) top = Math.max(top, modes.bottom + gap);
            }
            const availableWidth = Math.max(150, right - left),
              availableHeight = Math.max(40, bottom - top),
              tangent = Math.tan(T.MathUtils.degToRad(camera.fov / 2)),
              direction = viewDirection(s.view).normalize();
            camera.setViewOffset(
              w,
              h,
              w / 2 - (left + right) / 2,
              h / 2 - (top + bottom) / 2,
              w,
              h,
            );
            let distance = Math.max(
              0.07,
              (Math.max(
                (size.y * h) / availableHeight,
                (size.x * w) / availableWidth / camera.aspect,
                size.z,
              ) /
                (2 * tangent)) *
                1.35,
            );
            if (compactStudy) {
              // Fit every source-bound corner into the compact stage, including depth and oblique views.
              const rightAxis = new T.Vector3().crossVectors(camera.up, direction).normalize(),
                upAxis = new T.Vector3().crossVectors(direction, rightAxis),
                corner = new T.Vector3();
              distance = 0.07;
              for (let i = 0; i < 8; i++) {
                corner.set(
                  ((i & 1 ? 1 : -1) * size.x) / 2,
                  ((i & 2 ? 1 : -1) * size.y) / 2,
                  ((i & 4 ? 1 : -1) * size.z) / 2,
                );
                distance = Math.max(
                  distance,
                  corner.dot(direction) +
                    (Math.max(
                      (Math.abs(corner.dot(rightAxis)) * w) / availableWidth / camera.aspect,
                      (Math.abs(corner.dot(upAxis)) * h) / availableHeight,
                    ) /
                      tangent) *
                      1.1,
                );
              }
            }
            controls.maxDistance = Math.max(40, distance * 2);
            controls.target.copy(center);
            camera.position.copy(center).addScaledVector(direction, distance);
            controls.update();
            dirty = true;
          }
        } else if (lastIsolate) {
          camera.clearViewOffset();
          fit(s.view, amount);
        }
        lastIsolate = isolateKey;
      }
      controls.enableRotate = amount < 0.8;
      controls.mouseButtons.LEFT = amount < 0.8 ? T.MOUSE.ROTATE : T.MOUSE.PAN;
      controls.touches.ONE = amount < 0.8 ? T.TOUCH.ROTATE : T.TOUCH.PAN;
      ground.visible =
        platform.visible =
        ring.visible =
        innerRing.visible =
          amount < 0.5 && !isolated;
      markers.visible = amount > 0.75;
      controls.autoRotate = s.rotate && amount < 0.4;
      controls.autoRotateSpeed = 0.65;
      const cameraMoving = updateVisibleControls(controls, dt);
      if (controls.autoRotate) dirty = true;
      if (dirty) {
        el.dataset.autoRotate = String(controls.autoRotate);
        renderer.render(scene, camera);
        gpu.submitted();
        targets = [];
        if (amount > 0.45) {
          parts.forEach((p, i) => {
            if (data[i * 4 + 3] < 0.5 || (hasSolid && p.system === 'integumentary')) return;
            let left = Infinity,
              right = -Infinity,
              top = Infinity,
              bottom = -Infinity;
            for (let corner = 0; corner < 8; corner++) {
              projected
                .set(
                  p.bounds[corner & 1 ? 1 : 0][0] + data[i * 4],
                  p.bounds[corner & 2 ? 1 : 0][1] + data[i * 4 + 1],
                  p.bounds[corner & 4 ? 1 : 0][2] + data[i * 4 + 2],
                )
                .project(camera);
              const x = ((projected.x + 1) * el.clientWidth) / 2,
                y = ((1 - projected.y) * el.clientHeight) / 2;
              left = Math.min(left, x);
              right = Math.max(right, x);
              top = Math.min(top, y);
              bottom = Math.max(bottom, y);
            }
            projected
              .copy(centers[i])
              .add(new T.Vector3(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]))
              .project(camera);
            if (projected.z < -1 || projected.z > 1) return;
            targets.push({
              index: i,
              x: ((projected.x + 1) * el.clientWidth) / 2,
              y: ((1 - projected.y) * el.clientHeight) / 2,
              left,
              right,
              top,
              bottom,
            });
          });
        }
        dirty = false;
      }

      if (labels && labelsDirty) labels.update(highlighted, labelAnchor);
      labelsDirty = false;
      updateHover();
      lastState = s;
      inFrame = false;
      if (Math.abs(amount - s.explode) > 0.0001 || controls.autoRotate || cameraMoving)
        frame = requestAnimationFrame(animate);
      else frameClock.reset();
    }
    resetHover.current = clearHover;
    invalidate.current = () => {
      labelsDirty = true;
      requestRender();
    };
    requestRender();
    // Failure and unmount share one release path. A failed load must not leave
    // partial batches alive or let another worker resurrect this renderer.
    const release = (status: 'disposed' | 'error' | 'context-lost') => {
      if (disposed) return;
      disposed = true;
      ready = false;
      invalidate.current = () => {};
      resetHover.current = () => {};
      abort.abort();
      suspend();
      gpu.dispose();
      observer.disconnect();
      intersection.disconnect();
      document.removeEventListener('visibilitychange', visibilityChanged);
      controls.removeEventListener('change', cameraChanged);
      controls.removeEventListener('start', clearHover);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', down);
      renderer.domElement.removeEventListener('pointermove', move);
      renderer.domElement.removeEventListener('pointerup', up);
      renderer.domElement.removeEventListener('pointercancel', cancel);
      renderer.domElement.removeEventListener('pointerleave', clearHover);
      renderer.domElement.removeEventListener('webglcontextlost', contextLost);
      const owned = new Set(geometries);
      scene.traverse((o) => {
        if (o instanceof T.Mesh && !owned.has(o.geometry)) {
          geometries.push(o.geometry);
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          materials.push(...ms);
        }
      });
      geometries.push(markerGeometry);
      for (const geometry of new Set(geometries)) {
        geometry.dispose();
        geometry.setIndex(null);
        for (const name of Object.keys(geometry.attributes)) geometry.deleteAttribute(name);
      }
      for (const material of new Set([...materials, markerMaterial])) {
        material.dispose();
        material.onBeforeCompile = () => {};
      }
      scene.environment = null;
      scene.clear();
      env.dispose();
      partTexture.dispose();
      selectionTexture.dispose();
      partTexture.source.data = null;
      selectionTexture.source.data = null;
      geometries.length = 0;
      materials.length = 0;
      pickers.length = 0;
      batches.length = 0;
      mats.clear();
      centers.length = 0;
      bounds.length = 0;
      offsets.length = 0;
      targets = [];
      data = new Float32Array(0);
      selectedData = new Uint8Array(0);
      markerPositions = new Float32Array(0);
      lastState = null;
      clearHover();
      labels?.dispose();
      hover.remove();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      el.dataset.loadState = status;
      el.dataset.loadedChunks = '0';
      el.dataset.pickerOwners = '0';
      el.dataset.renderBatches = '0';
      el.dataset.highlightedParts = '0';
      el.dataset.visibleParts = '0';
      el.dataset.autoRotate = 'false';
    };
    const contextLost = (e: Event) => {
      e.preventDefault();
      contextUnavailable = true;
      release('context-lost');
      error.current('The 3D session was paused by your device. Reload to continue.');
    };
    renderer.domElement.addEventListener('webglcontextlost', contextLost);
    void loadModelChunks(chunks.length, loadChunk, abort)
      .then(() => {
        if (!disposed && !contextUnavailable) {
          ready = true;
          el.dataset.loadState = 'ready';
          requestRender();
        }
      })
      .catch((e) => {
        if (!disposed && !contextUnavailable) {
          release('error');
          error.current(e instanceof Error ? e.message : 'Could not load the anatomy.');
        }
      });
    return () => release('disposed');
  }, [geometry]);
  useEffect(() => {
    resetHover.current();
  }, [state.scope, state.context, state.selected, state.isolate, state.reset]);
  useEffect(() => {
    invalidate.current();
  }, [state]);
  return <div className="scene" ref={host} />;
}
